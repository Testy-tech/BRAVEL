# BRAVEL

A two-sided legal platform: an AI legal research assistant for lawyers (answers only from a
verified database, with citations) and plain-language legal information plus lawyer matching for
clients. Every feature runs on the jurisdiction the user selects. First jurisdiction: Nigeria ·
Lagos State. The display name lives in `src/config/site.ts`.

See `CLAUDE.md` for the stack and project rules, and `docs/build/` for the step-by-step build plan.
Progress is logged in `docs/progress.md`.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env.local   # then fill in the values (see below)
npm run dev                  # http://localhost:3000
```

Other commands:

```bash
npm run lint
npm run typecheck
npm run build
npm run db:types   # regenerate src/types/database.ts from the linked Supabase project
```

## Environment variables

Put these in `.env.local` (git-ignored). `.env.example` lists them with placeholder values.

| Variable | Where to find it | Used by |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL (`https://<ref>.supabase.co`, not the `/rest/v1/` endpoint) | browser + server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → API keys → `anon` / publishable key | browser + server |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → API keys → `service_role` / secret key | **server only** |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally; the live URL in production | email links |
| `ANTHROPIC_API_KEY` | Anthropic Console (from step 03) | server only |
| `VOYAGE_API_KEY` | Voyage AI dashboard (from step 02) | server only |

On Netlify, add the same variables under Site configuration → Environment variables.

## Database (Supabase)

Schema changes live in `supabase/migrations/` and are applied with the Supabase CLI
(installed as a dev dependency, run through `npx`).

One-time setup:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
```

Apply migrations to the linked project, then regenerate the TypeScript types. Supabase CLI v3
targets the local stack by default, so pass `--remote` for the hosted project:

```bash
npx supabase db push --remote
npm run db:types
```

`supabase/seed.sql` seeds jurisdictions for a local database (`npx supabase db reset`); the same
rows are inserted by the first migration so they also reach the hosted project.

### Supabase Auth settings (dashboard)

Under Authentication → URL Configuration:

- **Site URL:** `http://localhost:3000` (change to the live URL when deployed)
- **Redirect URLs:** add `http://localhost:3000/auth/callback` (and the live
  `https://<your-domain>/auth/callback` later)

Email confirmation should be enabled (Authentication → Sign In / Providers → Email →
"Confirm email"). Admin roles (`firm_admin`, `platform_admin`) are set by an operator with
`scripts/admin/set_role.py` (see below) or SQL, never by the app.

## Python scripts (legal data pipeline)

The scripts in `scripts/` read `.env.local` from the repo root (`NEXT_PUBLIC_SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY`, `VOYAGE_API_KEY`). They need Python 3.10 or newer and use a virtual
environment at `scripts/.venv` (git-ignored).

### Set up the environment (once)

Windows (PowerShell):

```powershell
py -3 -m venv scripts\.venv
scripts\.venv\Scripts\python -m pip install --upgrade pip
scripts\.venv\Scripts\python -m pip install -r scripts\requirements.txt
```

macOS / Linux:

```bash
python3 -m venv scripts/.venv
scripts/.venv/bin/python -m pip install --upgrade pip
scripts/.venv/bin/python -m pip install -r scripts/requirements.txt
```

The commands below use `python`; either activate the environment first
(`scripts\.venv\Scripts\Activate.ps1` on Windows, `source scripts/.venv/bin/activate` on
macOS/Linux) or call the venv's Python directly as above.

### Make your account a platform admin

Sign up in the app first, then:

```bash
python scripts/admin/set_role.py you@example.com platform_admin
```

Sign out and in again (or refresh) to see **Admin** in the user menu (`/admin/library`,
`/admin/search`).

### Add documents to the library

1. Download the files by hand (no scraping) into `data/raw/` (git-ignored). Supported: PDF
   with a text layer (scanned PDFs are skipped with a "needs OCR" warning), HTML, DOCX, TXT.
2. Describe each file in `data/manifest.yaml` (format and examples in
   `data/manifest.example.yaml`). `source_name` and `licence` are required. Store each
   document against its most specific jurisdiction: federal Acts, the Supreme Court and the Court
   of Appeal → `NG`; Lagos State laws and Lagos courts → `NG-LA`.
3. Check the chunking before spending tokens, then run the pipeline:

```bash
python scripts/ingest/ingest.py --dry-run     # previews in data/preview/<slug>.md, no API calls, no writes
python scripts/ingest/ingest.py               # embed and store new or changed documents
python scripts/ingest/ingest.py --only <slug> # one document
python scripts/ingest/ingest.py --force       # re-embed even if unchanged
python scripts/ingest/search.py "notice to quit" --jurisdiction NG-LA   # test hybrid search
python scripts/ingest/remove.py <slug> --yes  # delete a document and its passages
```

Fictional test documents live in `data/raw/_samples/` with their own manifest:
`python scripts/ingest/ingest.py --manifest data/manifest.samples.yaml --dry-run`.
