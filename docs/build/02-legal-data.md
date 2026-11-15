# Step 02 — Legal data: library tables, ingestion pipeline, hybrid search

**Goal:** a searchable legal library in Supabase. The user drops statutes and judgments (PDF/HTML/DOCX/TXT) into a folder, describes them in a manifest, and a Python script extracts, cleans, chunks, embeds (Voyage AI) and stores them. A hybrid search function (full-text + semantic) returns the most relevant passages for a question, filtered by jurisdiction. Platform admins can browse the library and test search in the app.

No AI answers in this step. That's step 03, which sits on top of this.

Follow `CLAUDE.md`. Do only what is in this file.

---

## 0. Key design decisions (read first)

1. **Jurisdiction scope inherits upwards.** A question asked under *Nigeria · Lagos State* must search Lagos State law **and** federal Nigerian law (Constitution, federal Acts, Supreme Court and Court of Appeal decisions). Documents are stored against the most specific jurisdiction they belong to:
   - Federal statutes, Supreme Court, Court of Appeal → `NG`
   - Lagos State laws, Lagos State High Court / Magistrates' decisions → `NG-LA`
   - Search takes a jurisdiction id and searches it **plus all its ancestors**.
2. **Citation precision matters more than chunk size.** Statutes are chunked **per section** so answers can cite "Section 13". Judgments are chunked by numbered paragraphs (or paragraph groups) so passages can be cited and linked.
3. **Every document records its source and licence.** Some sources are non-commercial (NigeriaLII is CC BY-NC 4.0). The `licence` and `source_name` fields are mandatory, and the UI must credit the source wherever text from it is shown.
4. **No scraping in this step.** Files are downloaded manually by the user. Automated fetching may come later, only where a source's terms allow it.
5. **Embedding model is a config value.** Model: `voyage-4`, 1024 dimensions. Store the model name on every chunk so the library can be re-embedded later without guessing.

## 1. Migration `0002_legal_library.sql`

### 1.1 Extension and types
```sql
create extension if not exists vector with schema extensions;

create type public.legal_doc_type as enum ('constitution', 'statute', 'regulation', 'case');
create type public.legal_doc_status as enum ('in_force', 'amended', 'repealed', 'overruled', 'unknown');
create type public.legal_chunk_kind as enum ('header', 'section', 'paragraphs', 'schedule', 'other');
```

### 1.2 `legal_documents`
| column | type | notes |
|---|---|---|
| id | uuid pk default gen_random_uuid() | |
| slug | text unique not null | stable id from the manifest, e.g. `ng-la-tenancy-law-2011` |
| jurisdiction_id | uuid not null references jurisdictions(id) | most specific jurisdiction |
| doc_type | legal_doc_type not null | |
| title | text not null | full title / case name |
| short_title | text | e.g. "Tenancy Law 2011" |
| citation | text | neutral or report citation if known |
| court | text | cases only |
| decision_date | date | cases only |
| year | int | statutes: year enacted; cases: year decided |
| suit_number | text | cases only |
| judges | text[] | cases only |
| status | legal_doc_status not null default 'unknown' | |
| source_name | text not null | e.g. "NigeriaLII", "Lagos State Ministry of Justice" |
| source_url | text | |
| licence | text not null | e.g. "CC BY-NC 4.0", "Government publication" |
| full_text | text not null | cleaned text |
| checksum | text not null | sha256 of the cleaned text (skip re-embedding if unchanged) |
| metadata | jsonb not null default '{}' | anything else from the manifest |
| created_at / updated_at | timestamptz not null default now() | |

### 1.3 `legal_chunks`
| column | type | notes |
|---|---|---|
| id | uuid pk default gen_random_uuid() | |
| document_id | uuid not null references legal_documents(id) on delete cascade | |
| jurisdiction_id | uuid not null references jurisdictions(id) | copied from the document for fast filtering |
| doc_type | legal_doc_type not null | copied from the document |
| chunk_index | int not null | order within the document |
| kind | legal_chunk_kind not null | |
| label | text | "Section 13", "Paras 12–15", "Part III" |
| context | text not null | short header, e.g. "Tenancy Law of Lagos State 2011 · Part III · Section 13" |
| content | text not null | the passage text |
| token_count | int | |
| embedding | extensions.vector(1024) | |
| embedding_model | text | e.g. `voyage-4` |
| fts | tsvector generated always as (to_tsvector('english', coalesce(context,'') || ' ' || coalesce(label,'') || ' ' || content)) stored | |
| created_at | timestamptz not null default now() | |

Unique `(document_id, chunk_index)`.

Indexes: HNSW on `embedding` with `vector_cosine_ops`; GIN on `fts`; btree on `jurisdiction_id`, `document_id`, `doc_type`.

### 1.4 `ingestion_runs`
id, started_at, finished_at, status (`running` / `succeeded` / `failed`), documents_processed, chunks_written, tokens_embedded, errors (jsonb), notes.

### 1.5 Helper functions
- `public.is_platform_admin()`: `security definer`, `set search_path = ''`, returns true if the current user's profile role is `platform_admin`.
- `public.jurisdiction_scope(jid uuid) returns uuid[]`: the jurisdiction plus all its ancestors (recursive CTE on `parent_id`). Example: `NG-LA` → `{NG-LA id, NG id}`.

### 1.6 Hybrid search function
`public.search_legal_chunks(query_text text, query_embedding extensions.vector(1024), jurisdiction_id uuid, match_count int default 12, doc_types legal_doc_type[] default null, rrf_k int default 50)`

- Filters chunks to `jurisdiction_scope(jurisdiction_id)` and, if given, `doc_types`.
- Runs **two ranked lists** (each limited to `match_count * 3`):
  - full-text: `fts @@ websearch_to_tsquery('english', query_text)` ranked by `ts_rank_cd`
  - semantic: cosine distance `embedding <=> query_embedding`
- Merges them with **Reciprocal Rank Fusion** (score = Σ 1 / (rrf_k + rank)).
- Returns: chunk id, document id, document slug, title, short_title, doc_type, citation, court, decision_date, year, status, source_name, source_url, licence, jurisdiction label (e.g. "Nigeria · Lagos State"), chunk label, context, content, full-text rank, semantic similarity (1 − distance), fused score. Ordered by fused score, limited to `match_count`.
- `security invoker`, `set search_path = ''` (schema-qualify everything, including `extensions.vector`).
- Exact matches matter: a query like "section 13 tenancy law" or a case name must surface through the full-text side even if semantic similarity is weak.

### 1.7 RLS
- `legal_documents`, `legal_chunks`: RLS on. `select` for the `authenticated` role (clients and lawyers both search the library). No insert/update/delete policies: writes only via the service role (Python pipeline).
- `ingestion_runs`: RLS on. `select` only where `is_platform_admin()`. No write policies.
- Grant `execute` on `search_legal_chunks` and `jurisdiction_scope` to `authenticated`.

Apply with `npx supabase db push --linked` (or the remote flag the installed CLI needs), then regenerate types.

## 2. Python ingestion pipeline (`scripts/ingest/`)

### 2.1 Setup
- `scripts/requirements.txt`: `voyageai`, `supabase`, `python-dotenv`, `pyyaml`, `pypdf` (or `pdfplumber`), `beautifulsoup4`, `lxml`, `python-docx`, `tenacity`.
- Use a virtual environment at `scripts/.venv` (git-ignored). Add setup commands to the README (Windows and macOS/Linux variants).
- Read env from the repo's `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VOYAGE_API_KEY`. Fail with a clear message if any is missing.
- `scripts/ingest/config.py`: `EMBEDDING_MODEL = "voyage-4"`, `EMBEDDING_DIM = 1024`, batch size, chunk size targets.

### 2.2 Data folder
```
data/
  manifest.yaml        # committed
  raw/                 # source files (git-ignored)
  preview/             # dry-run output (git-ignored)
```

Manifest format (one entry per document):
```yaml
- slug: ng-la-tenancy-law-2011
  file: raw/lagos-tenancy-law-2011.pdf
  doc_type: statute
  jurisdiction: NG-LA            # jurisdiction code from the jurisdictions table
  title: Tenancy Law of Lagos State 2011
  short_title: Tenancy Law 2011
  year: 2011
  status: in_force
  source_name: Lagos State Ministry of Justice
  source_url: https://example.org/...
  licence: Government publication

- slug: ng-sc-example-v-example-2015
  file: raw/example-v-example.html
  doc_type: case
  jurisdiction: NG               # Supreme Court / Court of Appeal = NG
  title: Example v Example
  court: Supreme Court of Nigeria
  decision_date: 2015-06-12
  suit_number: SC.123/2010
  citation: ""
  judges: ["Justice A", "Justice B"]
  status: unknown
  source_name: NigeriaLII
  source_url: https://nigerialii.org/...
  licence: CC BY-NC 4.0
```
Create `data/manifest.example.yaml` with these two examples and an empty `data/manifest.yaml` (`[]`). Validate each entry (required fields, known jurisdiction code, file exists, valid enum values) and report all problems at once before doing any work.

### 2.3 Extraction and cleaning
- PDF → text (`pypdf`/`pdfplumber`); HTML → main content only (strip nav, headers, footers, scripts); DOCX → paragraphs; TXT as is.
- If a PDF yields almost no text, it's probably scanned: skip it with a clear warning ("needs OCR"). No OCR in this step.
- Clean: normalise whitespace and quotes, re-join words hyphenated across lines, remove repeated page headers/footers and bare page numbers. Keep section numbers, paragraph numbers and headings intact.

### 2.4 Chunking
- **Statutes / constitution / regulations:** detect Parts, sections and schedules. One chunk per section (`kind = section`, `label = "Section N"`, `context = "<title> · Part X · Section N"`). Split very long sections at subsection boundaries (keep the section label, e.g. "Section 13(1)–(4)"). Schedules → `kind = schedule`.
- **Cases:** chunk 0 = `header` (case name, court, date, suit number, judges, citation). Then group numbered paragraphs (or plain paragraphs if unnumbered) into chunks of about 400–800 tokens with one paragraph of overlap. `label = "Paras 12–15"` when numbered.
- If structure can't be detected, fall back to ~600-token chunks on paragraph boundaries (`kind = other`) and log a warning.
- Embedding input = `context + "\n\n" + content`.

### 2.5 Embedding and storage
- Voyage `embed(texts, model=EMBEDDING_MODEL, input_type="document", output_dimension=1024)` in batches; retry with exponential backoff on rate-limit/5xx errors (`tenacity`).
- Upsert `legal_documents` by `slug`. If the checksum is unchanged and `--force` isn't set, skip the document. If changed, delete its chunks and insert the new ones.
- Record each run in `ingestion_runs` (counts, tokens embedded, errors).

### 2.6 Commands
```
python scripts/ingest/ingest.py --dry-run            # extract + chunk only, no API calls, no DB writes
python scripts/ingest/ingest.py                      # full run
python scripts/ingest/ingest.py --only <slug>        # one document
python scripts/ingest/ingest.py --force              # re-embed even if unchanged
python scripts/ingest/search.py "notice to quit" --jurisdiction NG-LA   # CLI test of hybrid search
```
- `--dry-run` writes one readable file per document to `data/preview/<slug>.md` listing every chunk (label, context, token count, first 300 characters), so the user can check chunking before spending tokens. It also prints a summary: documents, chunks, estimated tokens.
- `search.py` embeds the query with `input_type="query"`, calls `search_legal_chunks` and prints the top results with labels, scores and source.

### 2.7 Admin role helper
`scripts/admin/set_role.py <email> <role>`: uses the service role key to find the user by email and update `profiles.role`. Needed so the user can make their own account `platform_admin`. Check this works with the `prevent_role_change` trigger from step 01.

## 3. App side (Next.js)

### 3.1 Server utilities
- `src/lib/voyage.ts` (`import "server-only"`): `embedQuery(text)` calling the Voyage REST API with `fetch` (`model` from a shared config constant, `input_type: "query"`, `output_dimension: 1024`). Clear error if `VOYAGE_API_KEY` is missing.
- `src/server/queries/legal-search.ts`: `searchLegal({ query, jurisdictionId, docTypes?, limit? })` → embeds the query, calls the `search_legal_chunks` RPC, returns typed results. Step 03 will reuse this unchanged.

### 3.2 Admin area (`/admin`, platform_admin only)
- Server-side guard in the admin layout: non-admins get a 404 (don't reveal the page exists).
- Add "Admin" to the user menu only for platform admins.
- **`/admin/library`:** table of documents (title, type, jurisdiction, year/date, status, source, licence, chunk count, last updated), filters by jurisdiction and type, plus totals (documents, chunks) and the last 5 ingestion runs.
- **`/admin/library/[slug]`:** document metadata and its chunks in order (label, context, token count, collapsible content), with a link to the source URL.
- **`/admin/search`:** test page. Inputs: query, jurisdiction (reuse the jurisdiction picker), optional doc type filter. Shows results with title, label, jurisdiction label, fused score, full-text rank and semantic similarity, the passage, and a source credit line ("Source: NigeriaLII · CC BY-NC 4.0" linking to `source_url`). No AI generation.

### 3.3 Source credit component
`src/components/legal/source-credit.tsx`: renders "Source: <source_name> · <licence>" with a link. Use it everywhere legal text is shown, in this step and all later steps. Add this rule to the guardrails section of `CLAUDE.md`: *"Every displayed legal passage shows its source and licence via `SourceCredit`."*

## 4. Starter corpus (the user provides these)

The user will download a small first set by hand. Make the pipeline work well on:
- 3–6 statutes, including at least one federal Act (`NG`) and one Lagos State law (`NG-LA`), e.g. the Constitution, the Land Use Act and the Tenancy Law of Lagos State 2011
- 15–30 judgments on tenancy, recovery of premises and land, from a mix of the Supreme Court, the Court of Appeal and the Lagos State High Court

Until real files are added, test with 2 short sample documents you write yourself under `data/raw/_samples/` (clearly fictional, `licence: "Sample, not real law"`), and delete them from the database after testing.

---

## Acceptance checklist

- [ ] Migration applied; types regenerated; `vector` extension enabled.
- [ ] `jurisdiction_scope(NG-LA)` returns both the Lagos and Nigeria ids.
- [ ] `--dry-run` produces readable previews; statutes chunk per section, cases per paragraph group with a header chunk.
- [ ] A full run on the sample documents writes documents, chunks, embeddings and an `ingestion_runs` row; running it again without changes skips everything.
- [ ] `search.py` returns sensible results; an exact query like "Section 13" or a case name ranks the right chunk at the top.
- [ ] Searching under `Nigeria · Lagos State` returns both Lagos and federal documents; searching under `Germany` returns none of them.
- [ ] `set_role.py` makes the user a `platform_admin`; `/admin/library`, `/admin/library/[slug]` and `/admin/search` work; a normal user gets a 404 on `/admin`.
- [ ] Logged-in clients/lawyers can read the library through RLS; anonymous users can't; nobody can write except the service role.
- [ ] Source credit shows on every passage in the admin pages; the rule is added to `CLAUDE.md`.
- [ ] No secrets committed; `data/raw/` and `scripts/.venv` are git-ignored.
- [ ] `npm run lint`, `npm run typecheck`, `npm run build` pass; `docs/progress.md` updated.

## Out of scope for this step

AI answers and citation checking (step 03), reranking, OCR of scanned PDFs, automated downloading/scraping, case-to-statute linking, overruled-status tracking, client-facing search UI.
