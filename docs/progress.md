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
  - Onboarding redirects apply to the logged-in app routes (`/dashboard`, `/settings`). Public
    pages (`/`, `/terms`, `/privacy`) stay reachable before onboarding is finished.
  - Extra safeguards on top of the step spec: a DB check that `onboarding_completed` needs a
    jurisdiction, server-side checks that a saved jurisdiction is active and selectable, and
    `next` redirect sanitising.

## Later

- Switch to Supabase's newer key names (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` /
  `SUPABASE_SECRET_KEY`) if we decide to. The anon/service-role names still work.
- Branded email templates. Consider the `token_hash` email-link format so confirmation links
  also work when opened in a different browser (the callback already supports it).
- Cache `getActiveJurisdictions()` with `"use cache"` and a cache tag once jurisdictions change
  through an admin flow.
- Prefill the email on `/forgot-password` when it is opened from Settings.

## Known issues

- None so far. The end-to-end acceptance checks (sign-up emails, RLS behaviour) need the linked
  Supabase project and have not been run yet.
