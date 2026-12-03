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

### Landing page redesign, 2026-12-02

- Brand name set to **Ofin** (Yoruba for "law") in `siteConfig.name`; new mark in
  `src/components/brand/ofin-mark.tsx`, used by `SiteLogo` across the app.
- Brand typeface HAL Matex from `public/fonts` (Book = 400, Regular = 500), loaded with
  `next/font/local` app-wide. Geist Mono stays for small labels. Font extensions added to the
  proxy's static-file exclusions.
- New marketing shell (`src/app/(marketing)/layout.tsx`): fixed navbar with mega menus and a mobile
  menu, a right-hand rail (CTA, explore panel, art marquee that turns into a vertical CTA at the
  footer), and a striped animated wordmark footer.
- Landing sections in `src/components/marketing/`: contour-letter hero with prompt box, interactive
  halftone scales, scroll-filled statement, pinned features, how it works with a product mock,
  horizontal lawyer tools, pricing (no price claims yet), distorted CTA band, toolkit, and live
  coverage from the `jurisdictions` table.
- Lenis smooth scrolling synced to GSAP ScrollTrigger; all motion switches off with
  `prefers-reduced-motion`. Custom icons and SVG illustrations (adire-inspired patterns) live in
  `src/components/marketing/icons.tsx` and `illustrations/`.
- The hero prompt does not send the question anywhere; it takes people to sign-up with their role.

### Brand type, SEO, favicon and auth screens, 2026-12-02

- Fonts: HAL Matex (sans) and Proto Mono (labels, eyebrows, indexes) load through `next/font/local`
  as WOFF2 subsets in `public/fonts/`. The TTFs stay only for the Open Graph image (satori needs TTF).
- SEO: full metadata in `src/app/layout.tsx` (metadataBase, title template, Open Graph, Twitter,
  robots, viewport), per-page titles and canonicals, `noindex` on the app area and password pages,
  `robots.ts`, `sitemap.ts`, `manifest.ts`, Organization and WebSite JSON-LD on the home page, and
  a generated social card at `/opengraph-image`. **Set `NEXT_PUBLIC_SITE_URL` in production**,
  otherwise canonical, sitemap and OG URLs point to localhost.
- Favicon set: `src/app/icon.svg`, `favicon.ico`, `apple-icon.png`, plus 192/512/maskable PNGs in
  `public/`. The proxy matcher skips static assets and the OG image route.
- Auth screens redesigned (`src/components/auth/auth-stage.tsx`): framed white card on a ruled
  paper grid with illustrations; form styling is scoped under `.auth-scope` in `globals.css`.

### Phase A: app design system and shell, 2026-12-02

- Plan: `docs/launch-plan.md` (phases A–J). Dashboard feel follows `ui/sample-2.mov`.
- Motion primitives in `src/components/motion/` (Reveal, LineReveal, CountUp, ClipReveal, RuleDraw,
  SmoothScroll); GSAP setup and `motionOK` in `src/lib/motion/gsap.ts`. Everything respects
  reduced motion.
- shadcn tokens mapped to the brand (square corners, ink buttons, cobalt focus). Shared app
  pieces in `src/components/app/` (PageHeader, Section, TileGrid, StatTile, EmptyState, DataList,
  StatusTag, Notice, ChoiceChips, ErrorStage).
- Shell: collapsible sidebar (icon rail; state in `localStorage` `ofin:sidebar`, restored before
  paint by an inline script), top bar with breadcrumb, jurisdiction badge and cobalt primary
  action, full-screen mobile menu. Nav per role in `src/config/nav.ts`; unreleased features show
  "SOON" through the `features` flags.
- Dashboard home: prompt hero with cycling icon, chips and "More ways" cards. Onboarding moved to
  `(setup)`. New 404, error and loading pages. The proxy answers a wrong-role route with a real
  404 and signed-out `/api/*` calls with 401 JSON.
- Sample account: `isaac@cwt.build` (lawyer, Lagos, onboarded). Change its password before launch.

### Phase B: lawyer profiles and verification, 2026-12-02

- Migration `0003_lawyer_profiles.sql`: practice areas (10 seeded), `lawyer_profiles`,
  jurisdiction and practice-area links, `verification_documents`, `admin_actions` audit log,
  storage buckets `verification-docs` (private) and `lawyer-photos` (public), all with RLS.
- A trigger guards verification: lawyers can only move draft/rejected → pending (and only with no
  gaps, see `lawyer_submission_gaps`) or withdraw pending → draft. Admin fields are locked.
  Changing the enrolment number or name of a verified lawyer sends them back to pending.
- Admins decide through `admin_set_verification` (reason required to reject or suspend; verified
  for 12 months; every decision logged). Clients read verified lawyers only through
  `public_lawyer_profile`, which leaves out private contact details.
- Uploads go from the browser straight to Storage under the user's own folder; a server action
  then checks the path and records it (keeps files out of the server action body limit).
- Pages: `/profile` (lawyer) and `/admin/lawyers` + `/admin/lawyers/[id]` (queue with tabs,
  documents through 60-second signed links, decision dialogs, audit log).
- `notifyVerificationResult` in `src/server/notify.ts` is a stub until Phase E.
- Checks: `scripts/checks/phase-b.mjs` (27 checks, all passing). It creates temporary users with
  the service role and deletes them afterwards.

### Phase C: lawyer directory and matching, 2026-12-02

- Migration `0004_matching.sql`: `match_lawyers(jurisdiction, practice_area?, language?, limit)`,
  security definer, signed-in callers only, public columns only. Filters: verified, not expired,
  accepting clients, practice area (optional). Scope: the jurisdiction and its country; a country
  query also includes every region in it (so "widen to the whole country" finds everyone).
  Ranking: exact place, then country-wide, then other regions; language; response rate (null
  until Phase D); then `md5(id || current_date)` as a daily tie-break. No paid ranking.
- `/lawyers`: filters (where, practice area, language) kept in the URL, keyboard-operable
  selects, tile grid of verified lawyers with a "Nationwide"/region tag when the match isn't the
  exact place, and an empty state that offers to widen to the whole country or clear filters.
  In the directory a language is a filter; for the request shortlist it only ranks.
- `/lawyers/[id]`: public profile (no contact details). The proxy returns a real 404 for unknown
  or unverified ids before streaming; the page checks again. "Request this lawyer" shows for
  clients and stays disabled until Phase D ships.
- Checks: `scripts/checks/phase-c.mjs` (14 checks). Browser checks done by hand: 404 statuses,
  no contact data in the HTML of either page, keyboard filter changes the URL, reload keeps
  filters, empty state widens correctly.
- `npm run check:db` now runs every `scripts/checks/phase-*.mjs`.
- `EmptyState` only uses the two-column layout when it has an illustration. `TileFiller` fills
  the empty end of a 3-column tile grid.

### Phase D: requests, consent and connections, 2026-12-02

- Migration `0005_requests.sql`: `matter_requests`, `request_recipients`, `consents`
  (append-only: a trigger allows only setting `withdrawn_at` once; deletes are refused except
  when an account is deleted), `connections`. Signed-in users only have SELECT through RLS;
  every write goes through security definer functions:
  `create_matter_request` (creates and sends in one call, so nothing is stored before consent;
  clients only; 5 per 24 hours), `send_request` (more lawyers; at most 3 open at once; every
  lawyer must come out of `match_lawyers`), `respond_to_request`, `mark_request_viewed`,
  `confirm_connection` (writes the contact consent, opens the connection, releases the other
  lawyers), `withdraw_consent`, `withdraw_request`, `close_connection`.
- Lawyers never read requests or consents directly. `lawyer_request_inbox()` returns no client
  name, email or phone, and only while the summary consent is active. `connection_contacts()`
  returns contact details only for an active connection with an active contact consent.
  `my_connections()` hides the client's name from the lawyer once consent is withdrawn.
- Expiry: `expire_requests()` runs hourly via pg_cron (job `expire-matter-requests`, minute 7).
  `match_lawyers` now ranks by `lawyer_response_rate` (90 days, null below 3 requests).
- Database errors use custom SQLSTATEs (OF403/404/409/422/429) with messages written for people;
  `rpcErrorMessage` shows those and hides anything else.
- Consent wording and versions live in `src/lib/consent.ts`. Change the version whenever the
  text changes.
- Pages: `/requests/new` (describe → choose up to three → consent; preselects a lawyer from
  `?lawyer=`), `/requests`, `/requests/[id]` (per-lawyer status, connect with consent dialog,
  stop sharing, send to more, withdraw, timeline), `/inbox` (tabs) and `/inbox/[id]` (opening
  marks it viewed; accept or decline with an optional reason), `/connections` and
  `/connections/[id]` (contact card, close matter, withdraw consent; messages arrive in Phase E).
- Sidebar card is live: clients see lawyers waiting for confirmation; verified lawyers see new
  requests.
- Checks: `scripts/checks/phase-d.mjs` (44 checks), including every table and function a lawyer
  can reach before connecting. End-to-end run with two browser sessions (client and lawyer):
  request → accept → confirm → both see contacts → client withdraws → lawyer loses name and
  email on reload.
- Notification hooks (`notifyRequestSent`, `notifyRequestAnswered`,
  `notifyConnectionConfirmed`) are stubs until Phase E.

### Phase E (part 1): messaging, notifications and email, 2026-12-02

- Migration `0006_messaging.sql`: `messages` (parties only; lawyers lose read access when the
  client withdraws contact consent; sending needs an active connection), private
  `message-attachments` bucket under `{connection_id}/`, `notifications` written only by
  triggers (new request, accepted/declined, expired, connection confirmed, new message collapsed
  per connection, verification decisions), `notification_preferences`, server-only `email_log`.
  `messages` and `notifications` are in the realtime publication.
- Email: `src/lib/email/send.ts` (Resend HTTP API, never throws), brand templates in
  `src/lib/email/templates/`, `src/server/email.ts` (preferences, send-once, hourly throttle for
  messages, logging). Emails run after the response via `after()`. Without `RESEND_API_KEY` and
  `EMAIL_FROM` they are logged as "skipped".
- `/api/cron/daily` (needs `CRON_SECRET`): expiry emails and 30-day verification warnings. To be
  scheduled in Phase J.
- `/connections/[id]` now has a live chat thread (Realtime, optimistic send, read receipts,
  attachments through 60-second signed links).
- Checks: `scripts/checks/phase-e.mjs` (29 checks).

### Phase E (part 2): bell, dashboards, preferences, 2026-12-02

- Notification bell (`notification-bell.tsx`): server-rendered feed, live updates over Realtime,
  opening it marks the shown items read (`mark_notifications_read`). Copy and links per type in
  `src/lib/notifications.ts`.
- Realtime fix: `subscribeAsUser()` (`src/lib/supabase/realtime.ts`) loads the session and calls
  `realtime.setAuth()` before subscribing. Subscribing straight away joined as anon and the
  server rejected the `notifications` filter ("invalid column for filter"). The message thread
  uses the same helper.
- Dashboards under the prompt (`dashboard-panels.tsx`, `getDashboard()`): client stats and recent
  requests; lawyer verification card (unverified) or stats and inbox preview; admin pending
  verifications, library size, ingestion runs and admin actions.
- Settings → [03] Notifications: square toggles per email type, saved on change
  (`updateEmailPreference`, upsert under RLS). Verification emails only shown to lawyers.
- Acceptance: two-browser Playwright run (scratch script) passed: bell count rises live,
  the list shows the message, opening marks read, a message arrives live in the other browser,
  no page errors. Non-party read access is covered by `scripts/checks/phase-e.mjs`.

### Development tunnel and auth form fix, 2026-12-02

- Added `NEXT_DEV_ALLOWED_ORIGINS` (comma-separated hostnames) to configure Next.js's
  development asset/HMR allowlist. Set the current tunnel in the ignored `.env.local`.
  Restart `npm run dev` after changing tunnel hosts.
- Auth forms explicitly use POST so native submission before hydration cannot put
  passwords or email addresses in the query string. JavaScript is still required for login.
- Validation: lint, typecheck and production build passed; the installed Next.js origin
  guard accepts the configured tunnel and localhost. Live tunnel/browser verification remains.

### Phase F: legal research chat, 2026-12-02

- Implemented in `d84ae5e`: role-scoped chats, server-written messages, usage logging,
  retrieval/relevance gate, streamed answers, checked citations and the library viewer.
  Every answer carries the AI disclaimer; source passages carry source and licence credits.
- Configuration uses Opus 5.5, medium effort; daily limits are 60 research / 25 client Q&A,
  as recorded in the handoff. No relevant source means no Claude call.
- Citation checks pass, including rejection of a fabricated [9]. Lint, typecheck and build pass.
- Outstanding acceptance: ten cited answers against the real corpus. The library currently has
  fictional fixtures only, and Anthropic credit is exhausted. No live quality claim is made.

### Phase G: client Q&A and explicit chat sharing, 2026-12-02

- `/ask`, saved conversations, landing prompt handoff, anonymised storage and lawyer handoff
  are wired up. Request defaults validate practice area, active jurisdiction and chat ownership.
- Separate, initially unticked chat consent controls access. Migration 0010 was already applied;
  it was reviewed without alteration. Withdrawing summary consent also revokes chat access.
- `scripts/checks/phase-g-e2e.mjs` preserves the browser/database checks, including the complete
  wizard opt-in flow. Temporary accounts are deleted afterwards; the owner's account is untouched.
- AI scripts pass: citations, 31 personal-detail examples plus unchanged legal text, advice
  checks and practice-area guesses. Lint, typecheck and production build pass.
- Known limits: uncued names such as “Adebayo the caretaker” and “I paid Bisi” are missed by
  regex anonymisation. Ten live answers without advice phrasing remain blocked by Anthropic
  credit and the real corpus. Error answers are excluded from the lawyer's shared conversation.

### Phase H: lawyer tools, 2026-12-02

- Applied migration 0011; regenerated database types. Templates are lawyer-readable and
  admin-managed; drafts are owner-only; only the server writes checked case summaries.
- Templates support jurisdiction/area filters, typed fields, live preview, saved drafts,
  authenticated Word export and printing. Admins can create/edit/publish templates.
- Three Lagos sample worksheets are explicitly unreviewed: tenancy agreement, notice to quit,
  demand letter. They make no invented statutory or notice-period claims.
- Summaries accept a library judgment or text PDF (10 MB / 150 pages / 120,000 characters).
  Uploads remain in memory; anonymisation happens before Claude; only original numbered
  paragraphs can be cited. Unverifiable claims/references are dropped. Saving is opt-in.
- Checks: Phase H RLS 13/13; browser template → save → Word export and upload validation pass;
  DOCX XML content and paragraph-reference checks pass. Lint, typecheck and build pass.
- Live summary quality remains unverified until Anthropic credit is added. Unnumbered/scanned
  judgments are rejected rather than assigned invented paragraph references.

### Phase I: data rights, reports and retention, 2026-12-03

- Applied 0012 and follow-up 0013 (concurrent upload/deletion guards); regenerated types.
- Settings exports paginated account records and one-hour links to owned files. Email-confirmed
  deletion removes storage before Auth deletion, closes conversations and removes their messages.
  Remaining parties see “Deleted user”; consent evidence retains scope/version/dates without IDs.
- Reports on profiles/messages reach the admin queue. Only admins moderate; blocked accounts
  cannot message, upload or enter new connections, and blocked lawyers are removed from matching.
- Privacy/terms are product-specific drafts, explicitly awaiting owner/legal approval. They
  describe providers, regex limits, sharing, rights and retention without claiming EU-only AI processing.
- `/api/cron/retention` checks CRON_SECRET and removes expired/withdrawn requests older than
  twelve months; scheduled invocation is configured in Phase J. Summariser uploads are never stored.
- Checks: 18/18 database cases; browser export excludes an unrelated user, and full email-confirmed
  deletion removes the temporary Auth account and attachment and leaves the correct marker.
  Lint, typecheck and production build pass. No owner account was changed.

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
- Social sign-in buttons (Google etc.) on the auth screens once OAuth is set up in Supabase.
- Prefill the email on `/forgot-password` when it is opened from Settings.
- Landing: replace the pricing copy once the business model is decided; check the font licence covers web embedding.

## Known issues

- Still to check by hand in the browser: the two real sign-ups (client and lawyer) with
  confirmation emails, the onboarding UI, and changing the jurisdiction in Settings to Germany
  to see the header badge update. These need real inboxes. The database and route checks above
  passed.
- A 404 on a protected path shows only after sign-in (signed-out users are sent to `/sign-in`
  first). This is expected with default-deny.
- Turbopack can serve a stale `globals.css` after edits. Restart the dev server or delete `.next`.


## Final launch-plan handover: Phase J

Implementation is complete locally through Phase J; **public launch is not complete**.
Nothing has been pushed or deployed. See [launch-readiness.md](launch-readiness.md) for the
reproducible checks, deployment procedure, owner tasks and explicit unverified acceptance items.

- Applied migrations 0014–0015 and regenerated types: shared atomic rate limits, AI quota
  reservations, expiry cleanup/indexes, and private implementations behind invoker RPC wrappers.
  All SQL security/performance advisor warnings resolved. Auth leaked-password protection
  remains disabled and requires an owner setting/qualifying plan.
- Enforced CSP, framing/content-type/referrer/permissions headers and production HSTS. Browser
  Zod validation uses interpreter mode without eval. No configured server secrets in client JS.
- Auth limits: application sign-in 10/15 minutes, sign-up 5/hour, reset 3/hour; protected APIs
  60/minute per user. Remote Auth inspection: sign-in/sign-up and token verification 30/5 minutes
  per IP, refresh 150/5 minutes, resend interval 60 seconds; aggregate email-send quota unverified.
  Remote password minimum remains 6 (app requires 8); owner must align it and enable leaked checks.
- Removed both fictional sample law documents. The real corpus is still empty; owner account
  untouched. Added Netlify Node 22 configuration and daily/monthly secret-authenticated jobs.
- Improved landing/directory/research contrast, mobile reflow and motion preferences. Heavy motion
  runs only on larger screens with no reduced-motion preference; mobile content remains visible.
- Checks: 161/161 DB cases after the final migration; lint, typecheck, production build, AI
  guardrails, DOCX and paragraph-reference checks pass. Launch smoke passes public metadata,
  access controls, keyboard interactions, mobile/reduced-motion layout, zoom-reflow approximation
  and enforced CSP with zero observed violations. Dependency audit: zero high/critical, two
  moderate transitive standardwebhooks/ed25519 findings remain after available audit fixes.
- All planned nav features are enabled; nothing remains behind SOON. They are available locally,
  not on a newly deployed public site. Privacy/terms and the three sample templates need legal review.
- Still open: Nigerian professional-conduct/business-model review; NDPA/GDPR policy review;
  approved real corpus and Anthropic credit/live quality checks; Resend/domain/SMTP and actual
  confirmation/reset emails; font licences; first chosen platform admin; domain/DNS/Netlify
  environment and production smoke; full keyboard/VoiceOver and actual 200% browser zoom pass.
- Known limits: regex misses uncued names (Adebayo/Bisi), no real corpus coverage, unreviewed
  sample worksheets, and summaries require text with original numbered paragraphs.

- Final mobile Lighthouse (performance/accessibility/best practices/public SEO): `/` 90/96/100/100,
  `/sign-in` 100/100/100/100, `/dashboard` 99/100/100, `/lawyers` 100/98/100,
  `/research` 100/100/100. All required targets pass; protected-page SEO is intentionally noindex.
- Final real-endpoint check: empty corpus returns `no_sources`, with one usage reservation and
  no Claude call. Export/deletion browser checks pass again after export error handling was tightened.

### Research chat deletion and no-sources copy, 2026-12-03

- Added a visible Delete chat button to the active research thread on desktop and mobile,
  with confirmation, pending/error feedback and a fresh empty workspace after deletion.
- The action validates the ID, checks the session, explicitly scopes deletion to its owner
  and reports missing/inaccessible chats. Existing RLS and message cascades remain in force.
- Research and Ask now describe no-source results without implying a generated legal answer
  or suggesting that rephrasing will fill an empty corpus. Existing saved no-source replies
  display the same corrected wording. Only cited answers show the source-based AI disclaimer.
- Lint, typecheck and production build pass. Temporary-account browser test passes ownership
  protection, mobile layout, cancellation, keyboard confirmation, message cascade deletion,
  refreshed history and corrected no-sources copy. No real account chats were deleted.
- The library still needs the approved real corpus; no law has been invented to fill that gap.

### Research history delete icons, 2026-12-03

- Added always-visible, labelled trash buttons beside every research history row and a trash
  icon to the thread's Delete chat button. Row controls are separate from navigation links.
- Deleting an inactive chat removes that row without closing the current thread; deleting
  the active chat returns to new research. Both paths retain confirmation and ownership checks.
- Lint, typecheck and production build pass. Browser checks confirm visible icons, inactive
  deletion preserving the open chat, cancellation, active deletion and message cleanup.

### In-app chat deletion confirmation, 2026-12-03

- Replaced the browser prompt with a styled Radix alert dialog for history-row and header
  deletion. It names the chat, explains permanent deletion, and offers Cancel/Delete chat.
- Cancel receives initial focus; focus stays inside the modal and returns on cancellation.
  Escape cancels before deletion. Pending deletion disables dismissal and duplicate submission;
  errors remain in the modal for retry.
- Lint, typecheck and production build pass. Browser tests pass Cancel, Escape, focus
  restoration, keyboard confirmation, active/inactive deletion and cascade cleanup.
