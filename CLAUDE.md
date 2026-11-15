# CLAUDE.md — Project rules

Read this file at the start of every session. It describes the product, the stack and the rules every change must follow. Build steps live in `docs/build/` and are done one at a time.

## Product in one paragraph

A two-sided legal platform. **Lawyers** get an AI legal research chatbot that answers only from a verified database of statutes and judgments (with citations), jurisdiction-specific drafting templates, and practice tools. **Clients** (members of the public) get plain-language legal information and are matched with verified lawyers. Every feature runs on the **jurisdiction** the user selects (country → state/region). First jurisdiction: **Nigeria · Lagos State**. Working name is undecided: the display name lives in ONE constant (`src/config/site.ts` → `siteConfig.name`), never hard-coded elsewhere.

## Stack (do not swap without asking)

| Area | Choice |
|---|---|
| Framework | Next.js (latest stable, App Router), TypeScript strict mode |
| Package manager | npm |
| Styling / UI | Tailwind CSS + shadcn/ui |
| Database, auth, storage | Supabase (Postgres + pgvector), EU region |
| Supabase in Next.js | `@supabase/ssr` (cookie-based sessions), `@supabase/supabase-js` |
| DB changes | SQL migrations in `supabase/migrations/` via the Supabase CLI |
| Validation / forms | Zod, React Hook Form |
| AI | Anthropic Claude API (server side only) |
| Embeddings | Voyage AI (server side / Python scripts only) |
| Data scripts | Python 3 in `scripts/` |
| Hosting | Netlify |

## Folder structure

```
src/
  app/
    (marketing)/        public pages (landing)
    (auth)/             sign-in, sign-up, password reset
    (app)/              logged-in area (dashboard, settings, features)
    auth/callback/      Supabase email confirmation / OAuth callback
  components/
    ui/                 shadcn/ui components (generated, don't hand-edit heavily)
    <feature>/          feature components, e.g. jurisdiction/, layout/
  lib/
    supabase/           client.ts (browser), server.ts (server), admin.ts (service role, server only)
    validation/         Zod schemas
    utils.ts
  server/
    actions/            server actions, one file per feature
    queries/            read functions used by server components
  config/
    site.ts             app name, URLs, constants
  types/
    database.ts         generated Supabase types (npm run db:types)
supabase/
  migrations/           numbered SQL migrations
  seed.sql              seed data (jurisdictions, etc.)
scripts/                Python data pipeline
docs/
  build/                step-by-step build files (01-foundation.md, ...)
  progress.md           log of completed steps (update after each step)
```

## Coding rules

1. **Server first.** Use Server Components by default; add `"use client"` only where interaction needs it. Mutations go through Server Actions in `src/server/actions/`.
2. **Validate every input** with Zod on the server, even if the form also validates on the client.
3. **Secrets never reach the browser.** Only `NEXT_PUBLIC_*` variables may be used in client code. The service-role key, Claude key and Voyage key are server-only. `src/lib/supabase/admin.ts` must import `server-only`.
4. **Row Level Security on every table.** Every new table gets RLS enabled in the same migration, with explicit policies. Never disable RLS to "make it work".
5. **Database changes only through migrations.** Never edit tables in the Supabase dashboard. New migration file per change; after migrating, regenerate types (`npm run db:types`).
6. **Roles** are `client`, `lawyer`, `firm_admin`, `platform_admin`. Users can choose only `client` or `lawyer` at sign-up. Admin roles are set manually in the database, never by the app's public code. Users can never change their own role.
7. **Jurisdiction is always explicit.** Anything legal (chats, drafts, templates, answers) stores a `jurisdiction_id`. Show the jurisdiction badge wherever legal content appears.
8. Keep components small and typed. No `any`. Prefer named exports.
9. Accessible UI: labels on inputs, keyboard navigation, visible focus, sufficient contrast.
10. British/international English in UI copy (e.g. "organisation"), plain and professional tone.

## Legal & safety guardrails (product rules, not optional)

- **Never fabricate law.** The research chatbot answers only from passages retrieved from our database. Every case or statute cited must exist in the database and link to its source. If nothing relevant is found, say so.
- **Client mode gives general information, not legal advice.** No "you should…" on an individual's case; always offer the handoff to a lawyer.
- **AI disclaimer** is visible on every AI answer and draft.
- Every displayed legal passage shows its source and licence via `SourceCredit` (`src/components/legal/source-credit.tsx`).
- **Anonymise before sending to the LLM** (names, phone numbers, emails, addresses) once the anonymisation layer exists.
- **No client data goes to a lawyer without the client's explicit consent.**
- Personal data stays minimal; EU hosting; nothing is used to train models.

## Commands

```
npm run dev          # local dev server
npm run build        # production build (must pass before a step is "done")
npm run lint
npm run typecheck    # tsc --noEmit
npm run db:types     # regenerate src/types/database.ts from Supabase
npx supabase db push # apply migrations to the linked Supabase project
```

## How to work on a build step

1. Read the step file in `docs/build/` fully before writing code.
2. Do only what that step asks. Note ideas for later in `docs/progress.md` under "Later", don't build them.
3. If something in the step is unclear or conflicts with this file, ask before guessing.
4. Never ask for, print or commit real secret values. Use `.env.local` (git-ignored) and keep `.env.example` up to date with placeholder values.
5. Finish by running `npm run lint`, `npm run typecheck` and `npm run build`, fixing all errors, then go through the step's acceptance checklist and update `docs/progress.md`.
6. Make small, clear git commits as you go.
