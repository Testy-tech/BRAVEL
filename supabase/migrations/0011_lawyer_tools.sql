-- Phase H: jurisdiction-specific templates, private drafts and checked case summaries.
create table public.templates (
 id uuid primary key default gen_random_uuid(),
 jurisdiction_id uuid not null references public.jurisdictions(id),
 practice_area_id uuid not null references public.practice_areas(id),
 title text not null check (length(title) between 1 and 200),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 description text not null default '', body text not null check (length(body) between 1 and 30000),
 fields jsonb not null default '[]' check (jsonb_typeof(fields) = 'array'),
 source_note text not null, is_active boolean not null default true,
 created_at timestamptz not null default now()
);
create index templates_jurisdiction_idx on public.templates(jurisdiction_id);
create index templates_area_idx on public.templates(practice_area_id);
alter table public.templates enable row level security;
create policy "Lawyers read active templates" on public.templates for select to authenticated
 using ((is_active and public.is_lawyer_role((select auth.uid()))) or (select public.is_platform_admin()));
create policy "Admins manage templates" on public.templates for all to authenticated
 using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
revoke all on public.templates from anon;

create table public.drafts (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 template_id uuid not null references public.templates(id),
 jurisdiction_id uuid not null references public.jurisdictions(id),
 values jsonb not null check (jsonb_typeof(values) = 'object'),
 content text not null check (length(content) between 1 and 60000),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index drafts_user_idx on public.drafts(user_id);
create index drafts_template_idx on public.drafts(template_id);
create index drafts_jurisdiction_idx on public.drafts(jurisdiction_id);
alter table public.drafts enable row level security;
create policy "Owners read drafts" on public.drafts for select to authenticated using (user_id = (select auth.uid()));
create policy "Lawyers create own drafts" on public.drafts for insert to authenticated with check (
 user_id = (select auth.uid()) and (public.is_lawyer_role((select auth.uid())) or (select public.is_platform_admin()))
 and exists (select 1 from public.templates t where t.id = template_id and t.jurisdiction_id = drafts.jurisdiction_id and t.is_active));
create policy "Owners delete drafts" on public.drafts for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.drafts from anon;
revoke update on public.drafts from authenticated;

create table public.case_summaries (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 jurisdiction_id uuid not null references public.jurisdictions(id),
 document_id uuid references public.legal_documents(id) on delete set null,
 title text not null check (length(title) between 1 and 200),
 summary jsonb not null check (jsonb_typeof(summary) = 'object'),
 source_note text not null,
 created_at timestamptz not null default now()
);
create index case_summaries_user_idx on public.case_summaries(user_id);
create index case_summaries_jurisdiction_idx on public.case_summaries(jurisdiction_id);
create index case_summaries_document_idx on public.case_summaries(document_id);
alter table public.case_summaries enable row level security;
create policy "Owners read summaries" on public.case_summaries for select to authenticated using (user_id = (select auth.uid()));
create policy "Owners delete summaries" on public.case_summaries for delete to authenticated using (user_id = (select auth.uid()));
-- Only the server may persist a checked model result; callers cannot forge a verified summary.
revoke all on public.case_summaries from anon;
revoke insert, update on public.case_summaries from authenticated;

insert into public.templates (jurisdiction_id, practice_area_id, title, slug, description, body, fields, source_note)
select j.id, a.id, v.title, v.slug, 'An illustrative drafting worksheet, not a legally reviewed instrument.', v.body,
 '[{"key":"date","label":"Date","type":"date","required":true},{"key":"party","label":"First party / sender","type":"text","required":true},{"key":"recipient","label":"Second party / recipient","type":"text","required":true},{"key":"details","label":"Terms and facts checked by the lawyer","type":"textarea","required":true}]'::jsonb,
 'Original illustrative worksheet. Sample: have a lawyer review before use. No statute or judgment is asserted.'
from public.jurisdictions j cross join public.practice_areas a cross join (values
 ('Sample tenancy agreement','sample-tenancy-agreement', E'# Sample tenancy agreement\nSample: have a lawyer review before use.\nDate: {{date}}\nParties: {{party}} and {{recipient}}\n\n## Terms for review\n{{details}}\n\nThe reviewing lawyer must complete the property, term, rent, obligations, applicable law and execution requirements before use.'),
 ('Sample notice to quit','sample-notice-to-quit', E'# Sample notice to quit\nSample: have a lawyer review before use.\nDate: {{date}}\nFrom: {{party}}\nTo: {{recipient}}\n\n## Facts and proposed notice\n{{details}}\n\nThe reviewing lawyer must determine the applicable notice period, expiry date, prescribed form and service requirements. This worksheet specifies none.'),
 ('Sample demand letter','sample-demand-letter', E'# Sample demand letter\nSample: have a lawyer review before use.\nDate: {{date}}\nFrom: {{party}}\nTo: {{recipient}}\n\n## Matter and proposed demand\n{{details}}\n\nThe reviewing lawyer must verify the basis, amount, supporting documents, response deadline and wording before sending.')
) as v(title,slug,body)
where j.code = 'NG-LA' and a.slug = case when v.slug = 'sample-demand-letter' then 'debt-recovery' else 'tenancy' end;
