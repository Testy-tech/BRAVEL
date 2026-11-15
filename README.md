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
"Confirm email"). Admin roles (`firm_admin`, `platform_admin`) are set manually with SQL, never
by the app.
