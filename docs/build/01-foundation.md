# Step 01 — Foundation: project, auth, roles, jurisdictions

**Goal:** a running Next.js app connected to Supabase where a user can sign up as a client or a lawyer, confirm their email, pick their jurisdiction (country → state/region), land on a role-specific dashboard, and change their jurisdiction later in Settings.

Follow `CLAUDE.md` for all stack choices and rules. Do only what is in this file.

---

## 0. Before you start (for Claude Code)

- The repo already exists and is connected to GitHub. Scaffold into the repo root (don't create a nested folder).
- `.env.local` will be filled in by the user. Create `.env.example` with placeholder values and tell the user which values to paste where. Never ask the user to paste secrets into the chat.
- If the installed Next.js version names the session/request interception file differently (`middleware.ts` vs `proxy.ts`), use the convention for the installed version and follow the current `@supabase/ssr` docs.

## 1. Scaffold

1. Create a Next.js app: TypeScript, App Router, Tailwind CSS, ESLint, `src/` directory, import alias `@/*`. Use npm.
2. Add scripts to `package.json`:
   - `"typecheck": "tsc --noEmit"`
   - `"db:types": "supabase gen types typescript --linked > src/types/database.ts"`
3. Install: `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `react-hook-form`, `@hookform/resolvers`, `server-only`. Dev: `supabase` (CLI).
4. Initialise shadcn/ui and add: `button`, `input`, `label`, `card`, `select`, `form`, `dropdown-menu`, `badge`, `avatar`, `separator`, `sonner` (toasts), `radio-group`, `skeleton`.
5. Create `src/config/site.ts`:
   ```ts
   export const siteConfig = {
     name: "LegalAI (working name)",
     description: "AI legal research, drafting and lawyer matching.",
   };
   ```
6. Create `docs/progress.md` with headings: `Completed steps`, `Later`, `Known issues`.

## 2. Environment variables

`.env.example`:
```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-or-secret-key   # server only
NEXT_PUBLIC_SITE_URL=http://localhost:3000
ANTHROPIC_API_KEY=                                          # used from step 03
VOYAGE_API_KEY=                                             # used from step 02
```
Make sure `.env.local` is in `.gitignore`.

## 3. Supabase setup

1. `npx supabase init`, then link to the user's project (`npx supabase link --project-ref <ref>`; the user will run the login/link commands if interactive input is needed: tell them exactly what to run).
2. Create migration `supabase/migrations/0001_foundation.sql` containing everything below.

### 3.1 Types
```sql
create type public.user_role as enum ('client', 'lawyer', 'firm_admin', 'platform_admin');
create type public.coverage_level as enum ('full', 'partial', 'coming_soon');
```

### 3.2 `jurisdictions`
Hierarchical: countries have `parent_id = null`; states/regions point to their country.

| column | type | notes |
|---|---|---|
| id | uuid pk default gen_random_uuid() | |
| parent_id | uuid null references jurisdictions(id) | null = country |
| code | text unique not null | e.g. `NG`, `NG-LA`, `GB`, `GB-EAW`, `DE` |
| name | text not null | e.g. `Nigeria`, `Lagos State` |
| level | text not null check (level in ('country','region')) | |
| has_regions | boolean not null default false | country needs a region chosen |
| coverage | coverage_level not null default 'coming_soon' | |
| is_active | boolean not null default true | |
| sort_order | int not null default 0 | |
| created_at | timestamptz not null default now() | |

RLS: enabled; **anyone (including anonymous) can select active rows**; no insert/update/delete policies (admin-only via SQL).

### 3.3 `profiles`
| column | type | notes |
|---|---|---|
| id | uuid pk references auth.users(id) on delete cascade | |
| role | user_role not null default 'client' | |
| full_name | text | |
| default_jurisdiction_id | uuid null references jurisdictions(id) | |
| onboarding_completed | boolean not null default false | |
| created_at / updated_at | timestamptz not null default now() | |

- Trigger function `handle_new_user()` (security definer, `set search_path = ''`) on `auth.users` insert: creates the profile, takes `full_name` from `raw_user_meta_data`, and sets `role` from `raw_user_meta_data->>'role'` **only if it is `client` or `lawyer`**, otherwise `client`.
- Trigger keeping `updated_at` current.
- Trigger `prevent_role_change()`: blocks any change to `role` unless the request uses the service role (check `auth.role() = 'service_role'` or equivalent). Users must never be able to promote themselves.
- RLS: enabled. A user can `select` and `update` only their own row (`auth.uid() = id`). No insert policy (the trigger creates rows). No delete policy.

### 3.4 Seed data (`supabase/seed.sql`, also inserted by the migration or a separate seed migration so it reaches the hosted project)
- Nigeria `NG` (country, has_regions = true, coverage `partial`), with regions:
  - Lagos State `NG-LA`: coverage `partial` (our first jurisdiction), sort_order 1
  - Federal Capital Territory `NG-FC`, Ogun State `NG-OG`, Oyo State `NG-OY`, Rivers State `NG-RI`: `coming_soon`
- United Kingdom `GB` (has_regions = true, `coming_soon`) with England & Wales `GB-EAW`, Scotland `GB-SCT`, Northern Ireland `GB-NIR` (all `coming_soon`)
- Germany `DE` (has_regions = false, `coming_soon`)

Use `on conflict (code) do nothing` so the seed can run twice safely.

3. Apply with `npx supabase db push`, then run `npm run db:types`.

## 4. Supabase clients

- `src/lib/supabase/client.ts`: browser client (`createBrowserClient`).
- `src/lib/supabase/server.ts`: server client using Next.js `cookies()` (`createServerClient`).
- `src/lib/supabase/admin.ts`: service-role client, `import "server-only"`. Not used yet, but create it.
- Session refresh in middleware/proxy (per current `@supabase/ssr` docs), plus route protection:
  - Not logged in → any `(app)` route redirects to `/sign-in?next=<path>`.
  - Logged in but `onboarding_completed = false` → redirect to `/onboarding` (except `/onboarding` itself, auth routes and sign-out).
  - Logged in → visiting `/sign-in` or `/sign-up` redirects to `/dashboard`.
- Use `supabase.auth.getUser()` (not `getSession()`) for server-side checks.

## 5. Auth pages (`src/app/(auth)/`)

1. **`/sign-up`**
   - Step A: role choice as two large cards (radio group): **"I need legal help"** (client) and **"I'm a lawyer"** (lawyer).
   - Step B: full name, email, password (min 8 chars), confirm password, checkbox "I agree to the Terms and Privacy Policy" (links can point to `/terms` and `/privacy` placeholder pages).
   - Calls `supabase.auth.signUp` with `options.data = { full_name, role }` and `emailRedirectTo = ${NEXT_PUBLIC_SITE_URL}/auth/callback`.
   - After submit: "Check your email to confirm your account" screen.
2. **`/sign-in`**: email + password; honours `?next=`; friendly error messages.
3. **`/forgot-password`** → sends reset email; **`/update-password`** → set new password after following the link.
4. **`/auth/callback`** route handler: exchanges the code for a session, then redirects to `/onboarding` (or `next`).
5. **Sign out**: server action, then redirect to `/`.
6. Placeholder pages: `/terms`, `/privacy` ("Coming soon").

## 6. Jurisdiction picker (reusable)

`src/components/jurisdiction/jurisdiction-picker.tsx` (client component):
- Props: list of jurisdictions (passed from a server component), current value, `onChange`.
- Two selects: **Country**, then **State/Region** (only shown when the country `has_regions`).
- Each option shows a coverage badge: `Full`, `Partial`, `Coming soon`.
- `coming_soon` jurisdictions **can** be selected, but show a short note: "Coverage for this jurisdiction is coming soon. You can still explore the app."
- The saved value is the most specific jurisdiction id (the region if one is required, otherwise the country). A country with regions cannot be saved without a region.

Helpers in `src/server/queries/jurisdictions.ts`:
- `getActiveJurisdictions()`
- `getJurisdictionLabel(id)` → `"Nigeria · Lagos State"` or `"Germany"`

`src/components/jurisdiction/jurisdiction-badge.tsx`: small badge showing the label; clicking it goes to `/settings`.

## 7. Onboarding (`/onboarding`)

- Heading: "Which law should we apply?" with one line explaining it can be changed later in Settings.
- Jurisdiction picker (preselect Nigeria if nothing chosen).
- Submit → server action `completeOnboarding` (Zod-validated): saves `default_jurisdiction_id`, sets `onboarding_completed = true`, redirects to `/dashboard`.

## 8. App shell and dashboard (`src/app/(app)/`)

- Layout with header: app name (from `siteConfig`), **jurisdiction badge**, user menu (name, role label, Settings, Sign out). Responsive (mobile menu).
- **`/dashboard`** shows different placeholder cards by role:
  - Lawyer: "Legal research", "Drafting templates", "Case summarizer", "My profile" (each labelled "Coming soon").
  - Client: "Ask a legal question", "Find a lawyer" (each "Coming soon").
  - Greeting with the user's first name and their current jurisdiction.

## 9. Settings (`/settings`)

- **Profile:** full name (editable), email (read-only), role (read-only label).
- **Jurisdiction:** the same picker; saving updates `default_jurisdiction_id` via server action `updateDefaultJurisdiction`. Toast on success. Header badge updates after save.
- **Account:** link to change password (uses the reset flow).

## 10. Public landing page (`/`)

Simple placeholder: app name, one-sentence description, two buttons ("I need legal help" → `/sign-up?role=client`, "I'm a lawyer" → `/sign-up?role=lawyer`), and "Sign in". The `role` query param preselects the role on sign-up.

## 11. Netlify readiness (no deploy yet)

- Make sure `npm run build` passes with no errors or type errors.
- Add a short section to `README.md`: how to run locally, required env vars, how to apply migrations.

---

## Acceptance checklist

- [ ] `npm run dev` starts; landing page loads.
- [ ] Sign up as **client** → confirmation email → link → `/onboarding`.
- [ ] Onboarding requires a region for Nigeria; saving goes to `/dashboard` showing client cards and "Nigeria · Lagos State".
- [ ] Sign up as **lawyer** (second email) → lawyer dashboard cards.
- [ ] Settings: changing jurisdiction to Germany updates the header badge.
- [ ] Logged-out user visiting `/dashboard` is sent to `/sign-in`, then back to `/dashboard` after login.
- [ ] A user cannot change their own `role` (try an update through the browser client: it must fail).
- [ ] Each user can read only their own profile row.
- [ ] `jurisdictions` readable when logged out.
- [ ] `npm run lint`, `npm run typecheck`, `npm run build` all pass.
- [ ] `docs/progress.md` updated; `.env.example` complete; no secrets committed.

## Out of scope for this step

Lawyer profiles and verification, chat, legal data, templates, payments, email styling, deployment. These come in later steps.
