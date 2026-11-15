-- 0002_legal_library.sql
-- Legal library: documents, chunks (pgvector + full-text), ingestion runs,
-- jurisdiction scope helper and hybrid search (full-text + semantic, RRF).

-- ---------------------------------------------------------------------------
-- 1. Extension and types
-- ---------------------------------------------------------------------------

create extension if not exists vector with schema extensions;

create type public.legal_doc_type as enum ('constitution', 'statute', 'regulation', 'case');
create type public.legal_doc_status as enum ('in_force', 'amended', 'repealed', 'overruled', 'unknown');
create type public.legal_chunk_kind as enum ('header', 'section', 'paragraphs', 'schedule', 'other');

-- ---------------------------------------------------------------------------
-- 2. legal_documents
-- ---------------------------------------------------------------------------

create table public.legal_documents (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  jurisdiction_id uuid not null references public.jurisdictions (id),
  doc_type        public.legal_doc_type not null,
  title           text not null,
  short_title     text,
  citation        text,
  court           text,
  decision_date   date,
  year            int check (year is null or year between 1800 and 2200),
  suit_number     text,
  judges          text[],
  status          public.legal_doc_status not null default 'unknown',
  source_name     text not null check (btrim(source_name) <> ''),
  source_url      text,
  licence         text not null check (btrim(licence) <> ''),
  full_text       text not null,
  checksum        text not null,
  metadata        jsonb not null default '{}'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

comment on table public.legal_documents is
  'Statutes and judgments in the legal library. Written only by the ingestion pipeline (service role).';
comment on column public.legal_documents.checksum is
  'sha256 of the cleaned full_text. Unchanged checksum = skip re-embedding.';

create index legal_documents_jurisdiction_id_idx on public.legal_documents (jurisdiction_id);
create index legal_documents_doc_type_idx on public.legal_documents (doc_type);

create trigger legal_documents_set_updated_at
  before update on public.legal_documents
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 3. legal_chunks
-- ---------------------------------------------------------------------------

create table public.legal_chunks (
  id              uuid primary key default gen_random_uuid(),
  document_id     uuid not null references public.legal_documents (id) on delete cascade,
  jurisdiction_id uuid not null references public.jurisdictions (id),
  doc_type        public.legal_doc_type not null,
  chunk_index     int not null check (chunk_index >= 0),
  kind            public.legal_chunk_kind not null,
  label           text,
  context         text not null,
  content         text not null,
  token_count     int,
  embedding       extensions.vector(1024),
  embedding_model text,
  fts             tsvector generated always as (
                    to_tsvector(
                      'english',
                      coalesce(context, '') || ' ' || coalesce(label, '') || ' ' || content
                    )
                  ) stored,
  created_at      timestamptz not null default now(),
  constraint legal_chunks_document_chunk_key unique (document_id, chunk_index)
);

comment on table public.legal_chunks is
  'Citable passages (statute sections, judgment paragraph groups) with embeddings and full-text vectors.';

create index legal_chunks_embedding_idx on public.legal_chunks
  using hnsw (embedding extensions.vector_cosine_ops);
create index legal_chunks_fts_idx on public.legal_chunks using gin (fts);
create index legal_chunks_jurisdiction_id_idx on public.legal_chunks (jurisdiction_id);
create index legal_chunks_document_id_idx on public.legal_chunks (document_id);
create index legal_chunks_doc_type_idx on public.legal_chunks (doc_type);

-- ---------------------------------------------------------------------------
-- 4. ingestion_runs
-- ---------------------------------------------------------------------------

create table public.ingestion_runs (
  id                  uuid primary key default gen_random_uuid(),
  started_at          timestamptz not null default now(),
  finished_at         timestamptz,
  status              text not null default 'running'
                        check (status in ('running', 'succeeded', 'failed')),
  documents_processed int not null default 0,
  documents_skipped   int not null default 0,
  chunks_written      int not null default 0,
  tokens_embedded     int not null default 0,
  errors              jsonb not null default '[]'::jsonb,
  notes               text
);

comment on table public.ingestion_runs is 'One row per run of scripts/ingest/ingest.py.';

-- ---------------------------------------------------------------------------
-- 5. Helper functions
-- ---------------------------------------------------------------------------

-- True if the current user's profile role is platform_admin.
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'platform_admin'
  );
$$;

-- The jurisdiction plus all its ancestors, most specific first.
-- Example: NG-LA -> {NG-LA id, NG id}.
create or replace function public.jurisdiction_scope(jid uuid)
returns uuid[]
language sql
stable
security invoker
set search_path = ''
as $$
  with recursive scope (id, parent_id, depth) as (
    select j.id, j.parent_id, 0
    from public.jurisdictions j
    where j.id = jid
    union all
    select p.id, p.parent_id, s.depth + 1
    from public.jurisdictions p
    join scope s on p.id = s.parent_id
    where s.depth < 10
  )
  select coalesce(array_agg(scope.id order by scope.depth), '{}'::uuid[])
  from scope;
$$;

-- ---------------------------------------------------------------------------
-- 6. Hybrid search (full-text + semantic, merged with Reciprocal Rank Fusion)
-- ---------------------------------------------------------------------------
-- Full-text list: chunks matching ALL query terms (websearch_to_tsquery) rank first, so
-- exact queries like "section 13 tenancy law" or a case name surface at the top; chunks
-- matching only SOME terms follow, so natural-language questions still get full-text recall.
-- Semantic list: cosine distance. Skipped when query_embedding is null.
-- Parameters are referenced as search_legal_chunks.<name> because jurisdiction_id is also
-- a column name.

create or replace function public.search_legal_chunks(
  query_text      text,
  query_embedding extensions.vector(1024),
  jurisdiction_id uuid,
  match_count     int default 12,
  doc_types       public.legal_doc_type[] default null,
  rrf_k           int default 50
)
returns table (
  chunk_id            uuid,
  document_id         uuid,
  document_slug       text,
  title               text,
  short_title         text,
  doc_type            public.legal_doc_type,
  citation            text,
  court               text,
  decision_date       date,
  year                int,
  status              public.legal_doc_status,
  source_name         text,
  source_url          text,
  licence             text,
  jurisdiction_label  text,
  chunk_label         text,
  context             text,
  content             text,
  fts_rank            real,
  semantic_similarity double precision,
  score               double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  with params as (
    select
      public.jurisdiction_scope(search_legal_chunks.jurisdiction_id) as scope,
      greatest(1, least(coalesce(search_legal_chunks.match_count, 12), 100)) as n,
      greatest(1, coalesce(search_legal_chunks.rrf_k, 50)) as k,
      websearch_to_tsquery('english', coalesce(search_legal_chunks.query_text, '')) as strict_q,
      (
        select string_agg(quote_literal(lexeme), ' | ')
        from unnest(
          tsvector_to_array(to_tsvector('english', coalesce(search_legal_chunks.query_text, '')))
        ) as lexeme
      )::tsquery as loose_q
  ),
  full_text as (
    select
      c.id,
      ts_rank_cd(c.fts, coalesce(p.loose_q, p.strict_q)) as rank_value,
      row_number() over (
        order by
          (c.fts @@ p.strict_q) desc,
          ts_rank_cd(c.fts, coalesce(p.loose_q, p.strict_q)) desc,
          c.id
      ) as rank_ix
    from public.legal_chunks c
    cross join params p
    where c.jurisdiction_id = any (p.scope)
      and (search_legal_chunks.doc_types is null or c.doc_type = any (search_legal_chunks.doc_types))
      and (c.fts @@ p.strict_q or c.fts @@ p.loose_q)
    order by rank_ix
    limit (select n * 3 from params)
  ),
  semantic as (
    select
      c.id,
      row_number() over (
        order by c.embedding operator(extensions.<=>) search_legal_chunks.query_embedding, c.id
      ) as rank_ix
    from public.legal_chunks c
    cross join params p
    where search_legal_chunks.query_embedding is not null
      and c.embedding is not null
      and c.jurisdiction_id = any (p.scope)
      and (search_legal_chunks.doc_types is null or c.doc_type = any (search_legal_chunks.doc_types))
    order by c.embedding operator(extensions.<=>) search_legal_chunks.query_embedding
    limit (select n * 3 from params)
  ),
  fused as (
    select
      coalesce(f.id, s.id) as id,
      f.rank_value as fts_rank,
      coalesce(1.0 / ((select k from params) + f.rank_ix), 0.0)
        + coalesce(1.0 / ((select k from params) + s.rank_ix), 0.0) as score
    from full_text f
    full outer join semantic s on s.id = f.id
  )
  select
    c.id,
    d.id,
    d.slug,
    d.title,
    d.short_title,
    d.doc_type,
    d.citation,
    d.court,
    d.decision_date,
    d.year,
    d.status,
    d.source_name,
    d.source_url,
    d.licence,
    case when pj.id is null then j.name else pj.name || ' · ' || j.name end,
    c.label,
    c.context,
    c.content,
    fu.fts_rank::real,
    case
      when search_legal_chunks.query_embedding is null or c.embedding is null then null
      else 1 - (c.embedding operator(extensions.<=>) search_legal_chunks.query_embedding)
    end::double precision,
    fu.score::double precision
  from fused fu
  join public.legal_chunks c on c.id = fu.id
  join public.legal_documents d on d.id = c.document_id
  join public.jurisdictions j on j.id = c.jurisdiction_id
  left join public.jurisdictions pj on pj.id = j.parent_id
  order by fu.score desc, fu.fts_rank desc nulls last, c.id
  limit (select n from params);
$$;

-- ---------------------------------------------------------------------------
-- 7. Row Level Security and grants
-- ---------------------------------------------------------------------------

alter table public.legal_documents enable row level security;
alter table public.legal_chunks enable row level security;
alter table public.ingestion_runs enable row level security;

-- Signed-in users (clients and lawyers) can read the library.
create policy "Signed-in users can read legal documents"
  on public.legal_documents
  for select
  to authenticated
  using (true);

create policy "Signed-in users can read legal chunks"
  on public.legal_chunks
  for select
  to authenticated
  using (true);

-- Only platform admins can read ingestion runs.
create policy "Platform admins can read ingestion runs"
  on public.ingestion_runs
  for select
  to authenticated
  using ((select public.is_platform_admin()));

-- No insert/update/delete policies: writes only via the service role (Python pipeline).
revoke all on public.legal_documents from anon;
revoke all on public.legal_chunks from anon;
revoke all on public.ingestion_runs from anon;
revoke insert, update, delete, truncate on public.legal_documents from authenticated;
revoke insert, update, delete, truncate on public.legal_chunks from authenticated;
revoke insert, update, delete, truncate on public.ingestion_runs from authenticated;

-- Functions are executable by PUBLIC by default: restrict them explicitly.
revoke execute on function public.is_platform_admin() from public, anon;
revoke execute on function public.jurisdiction_scope(uuid) from public, anon;
revoke execute on function public.search_legal_chunks(
  text, extensions.vector, uuid, int, public.legal_doc_type[], int
) from public, anon;

grant execute on function public.is_platform_admin() to authenticated, service_role;
grant execute on function public.jurisdiction_scope(uuid) to authenticated, service_role;
grant execute on function public.search_legal_chunks(
  text, extensions.vector, uuid, int, public.legal_doc_type[], int
) to authenticated, service_role;
