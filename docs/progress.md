# Progress

## Completed steps

### Step 01: Foundation (project, auth, roles, jurisdictions), 2026-11-15

- Next.js 16.4 (App Router, TypeScript strict, Turbopack), Tailwind CSS v4, ESLint, `src/` and the `@/*` alias.
- shadcn/ui (Radix base, "nova" preset) with button, input, label, card, select, dropdown-menu,
  badge, avatar, separator, sonner, radio-group, skeleton, checkbox and field.
- Supabase: `supabase/migrations/0001_foundation.sql` sets up the enums, `jurisdictions`,
  `profiles`, the `handle_new_user`, `set_updated_at` and `prevent_role_change` triggers, RLS
  policies and the jurisdiction seed. `supabase/seed.sql` holds the same seed.
- Supabase clients: browser, server and admin (`server-only`). Session refresh and route
  protection live in `src/proxy.ts` (Next 16 renamed `middleware.ts` to `proxy.ts`).
- Auth: sign-up (role cards, then details), sign-in (honours `?next=`), forgot/update password,
  `/auth/callback` (handles both PKCE `code` and `token_hash` links), and sign-out.
- Jurisdiction picker, coverage badge and jurisdiction badge, onboarding, the role-specific
  dashboard, settings (profile, jurisdiction and account) and the landing, terms and privacy pages.
- Notes:
  - **Cache Components** is on (the Next 16.4 scaffold default). Any component that reads the
    session sits inside `<Suspense>`, otherwise the build fails. Pages render a static shell and
    stream the user's data into it.
  - shadcn's `form` registry item is now an empty stub, so forms use shadcn's `field`
    components with React Hook Form's `Controller` (the current shadcn pattern for RHF + Zod).
  - `src/types/database.ts` was written by hand to match the migration. Run `npm run db:types`
    after linking to replace it with the generated version.
  - Extra safeguards on top of the step spec: a DB check that `onboarding_completed` needs a
    jurisdiction, server-side checks that a saved jurisdiction is active and selectable, and
    `next` redirect sanitising.
- Migration `0001_foundation.sql` was applied to the hosted project with
  `npx supabase db push --remote`, and `src/types/database.ts` is now generated.
- Database acceptance checks were run against the hosted project with temporary users, which
  were deleted afterwards. All 18 passed:
  - jurisdictions are readable when logged out
  - profiles are not readable when logged out
  - a user can read and update only their own row
  - a user cannot change their own role (42501)
  - a requested `platform_admin` role falls back to `client`
  - users cannot insert or delete profiles or change jurisdictions
  - onboarding cannot be completed without a jurisdiction
  - the service role can change roles
- Route protection was checked end to end on the dev server with a real session (29 checks
  passed).

### Rule: route protection is default-deny

- **Every route needs a signed-in user who has finished onboarding, unless it is in
  `publicRoutes`** (`src/config/site.ts`). Any new page in the `(app)` group, or anywhere
  else, is protected automatically. You do not need to register it.
- `publicRoutes` is `/`, `/terms`, `/privacy`, `/sign-in`, `/sign-up`, `/forgot-password`,
  `/update-password` and `/auth/*`. These pages stay open before onboarding. Add a route
  there only if it must be public (e.g. future marketing pages or webhooks), and say why in
  the commit.
- Signed out on a protected route → `/sign-in?next=<path>`. Signed in but onboarding not
  finished → `/onboarding` (the only protected route allowed before onboarding). Signed in on
  `/sign-in` or `/sign-up` → `/dashboard`.
- This is enforced in `src/proxy.ts` (`src/lib/supabase/proxy.ts`). Server Components still
  call `requireProfile()` as a second check.

### Other conventions from step 01

- **Supabase CLI v3 targets the local stack by default.** Pass `--remote` for the hosted
  project: `npx supabase db push --remote`, `npx supabase migration list --remote`.
  `npm run db:types` already uses `--remote`.
- **Never edit a migration once it has been applied.** Add a new numbered migration instead.
- `NEXT_PUBLIC_SUPABASE_URL` must be the bare project URL (`https://<ref>.supabase.co`), not the
  `/rest/v1/` endpoint. `getSupabaseUrl()` now throws a clear error if it has a path.
- The server Supabase client calls `await connection()` first. supabase-js reads the clock
  (token expiry), which Cache Components does not allow while prerendering, so this keeps all
  Supabase reads at request time.

### Step 02: Legal data (library tables, ingestion pipeline, hybrid search), 2026-11-15

- Migration `0002_legal_library.sql` (applied with `db push --remote`; types regenerated):
  - the `vector` extension and three new enums
  - the `legal_documents`, `legal_chunks` (HNSW + GIN indexes, generated `fts`) and
    `ingestion_runs` tables
  - the `is_platform_admin()` and `jurisdiction_scope()` functions
  - `search_legal_chunks()`: hybrid full-text + semantic search merged with Reciprocal Rank Fusion
  - RLS and grants
- Python pipeline in `scripts/ingest/`:
  - the `ingest.py` (`--dry-run`, `--only`, `--force`, `--manifest`), `search.py` and
    `remove.py` commands
  - modules for extraction, cleaning, chunking, embedding, storage and manifest validation
  - `scripts/admin/set_role.py` sets user roles
  - shared env loading lives in `scripts/common/env.py`
- App:
  - `src/lib/voyage.ts` embeds queries; `src/server/queries/legal-search.ts` (`searchLegal`)
    is for step 03 to reuse
  - library queries
  - `/admin/library`, `/admin/library/[slug]` and `/admin/search`
  - an Admin link in the user menu, shown to platform admins only
  - `SourceCredit` (rule added to CLAUDE.md)
- Tests, all run on the live project:
  - Fictional samples in `data/raw/_samples/` (a statute as TXT, a judgment as HTML). PDF and
    DOCX copies of the statute (scratchpad only, not committed) chunk identically. Page
    headers and footers are removed from PDFs.
  - A full run wrote 23 chunks and 4,554 tokens; a re-run skipped both documents.
  - Search: "Section 13", the case name and "notice to quit" each rank the right passage
    first. Lagos State results include federal documents; Germany returns none.
  - 29 checks on `set_role.py`, `jurisdiction_scope`, RLS and the admin pages all passed.
    Non-admins get a real 404 on `/admin`.
  - The step 01 route checks still pass.
  - The samples were deleted from the database afterwards. The two `ingestion_runs` rows from
    the sample runs remain as history.
- Notes and decisions:
  - **Full-text side of search:** chunks matching *all* query terms (`websearch_to_tsquery`)
    rank first, then chunks matching *some* terms. The spec's strict query alone ANDs every
    word, so natural-language questions got no full-text matches. Exact queries still rank first.
  - **Non-admin 404 comes from the proxy:** a `notFound()` inside a streamed layout returns
    HTTP 200 (a "soft 404"). The admin layout still checks as well. The proxy also redirects
    `/admin` to `/admin/library`.
  - **Judgment labels:** only the court's own numbering is used ("Paras 12–15"). Unnumbered
    passages are labelled "Passage N" so our counting can never be mistaken for the court's
    in a citation. Paragraph numbering stops at a new opinion ("X, JSC:").
  - **Statute sections:** sections longer than ~1,000 estimated tokens are split at subsection
    boundaries ("Section 9(1)–(8)"). The table of contents is excluded from chunks.
  - **Token counts:** estimated at 4 characters per token; Voyage reported ~10% fewer.
  - **Skip check:** a document is skipped only if both the text checksum and a fingerprint
    (pipeline version, model and chunk inputs) are unchanged. If only manifest metadata
    changes, the row is updated without re-embedding. A failed write leaves a `pending:`
    checksum, so the document is redone on the next run.
  - **Shared config:** the embedding model is set in `scripts/ingest/config.py` and
    `src/config/embeddings.ts`; keep the two in sync.
  - **Extra test helpers:** the `--manifest` flag and `remove.py` were added so the samples
    could be tested and then deleted.

### Rule: legal sources

- Every displayed legal passage shows `SourceCredit` (source and licence, linked).
- Downloads are manual; no scraping. Respect each source's licence (NigeriaLII is
  CC BY-NC 4.0).

## Later

- Reranking (out of scope for step 02). Consider `hnsw.iterative_scan` once the library is large
  and jurisdiction filters leave too few semantic candidates.
- OCR for scanned PDFs.
- DOCX files with automatic Word list numbering: the section numbers are not in the text, so
  such files fall back to passages. Convert them to PDF first.
- Switch to Supabase's newer key names (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` /
  `SUPABASE_SECRET_KEY`) if we decide to. The anon/service-role names still work.
- Branded email templates. Consider the `token_hash` email-link format so confirmation links
  also work when opened in a different browser (the callback already supports it).
- Cache `getActiveJurisdictions()` with `"use cache"` and a cache tag once jurisdictions change
  through an admin flow.
- Prefill the email on `/forgot-password` when it is opened from Settings.

## Known issues

- Still to check by hand in the browser: the two real sign-ups (client and lawyer) with
  confirmation emails, the onboarding UI, and changing the jurisdiction in Settings to Germany
  to see the header badge update. These need real inboxes. The database and route checks above
  passed.
- A 404 on a protected path shows only after sign-in (signed-out users are sent to `/sign-in`
  first). This is expected with default-deny.
