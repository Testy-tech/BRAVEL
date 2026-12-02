# Launch plan: everything left before Ofin goes live

_Written 2026-12-02 as a handoff to a coding agent (Codex). It covers every remaining task, in
order, with acceptance checks. It turns `docs/roadmap.md` into buildable phases and replaces it as
the working plan. Keep the roadmap for background._

---

## 0. How to work

1. **Read `CLAUDE.md` first.** Its stack, folder structure, coding rules and legal guardrails apply
   to you exactly as written. This file adds detail; it never overrides `CLAUDE.md`.
2. Work **one phase at a time, in the order below**. Each phase ends with:
   - `npm run lint`, `npm run typecheck` and `npm run build` all pass
   - every item on the phase's acceptance checklist is checked
   - an entry in `docs/progress.md` (what was built, notes, decisions), in the same style as the
     existing entries
   - small git commits with clear messages
3. **Database:** one new numbered migration per phase (`supabase/migrations/0003_…sql` and up).
   - RLS is enabled with explicit policies in the same migration.
   - Never edit a migration that has been applied.
   - Apply with `npx supabase db push --remote`, then run `npm run db:types`.
4. **Verify RLS with real checks, not assumptions.** Follow the pattern used in steps 01–02:
   - Create temporary users with the service role.
   - Run each allowed and denied case.
   - Delete the users afterwards.
   - Put the check scripts in `scripts/checks/` (Python, using the existing `scripts/common/env.py`).
   - Record the pass count in `docs/progress.md`.
5. **Secrets:**
   - Never print, commit or ask for real secret values.
   - Add every new variable to `.env.example` with a placeholder and a comment, and list it in
     §11 (deploy).
6. **Don't guess:** if something here conflicts with `CLAUDE.md` or the code, stop and write the
   question in `docs/progress.md` → "Known issues".
7. **Keep it as it is:**
   - Route protection is **default-deny** (`src/proxy.ts`, `publicRoutes` in `src/config/site.ts`).
     New logged-in pages are protected automatically, so don't add them to `publicRoutes`.
   - Next.js 16 with **Cache Components** is on. Anything that reads the session goes inside
     `<Suspense>`. Don't call `new Date()` or `Math.random()` while prerendering: read them at
     request time, or use `"use cache"`.

### Phase order

| Phase | What | Depends on |
|---|---|---|
| A | App design system: restyle the app shell, dashboard, settings, onboarding and admin in the landing-page style | — |
| B | Lawyer profiles and verification | A |
| C | Lawyer directory and matching | B |
| D | Requests, consent and connections | C |
| E | Messaging and notifications; real dashboard | D |
| F | Legal research chat (lawyers) | A (real corpus from the owner for the final checks) |
| G | Plain-language Q&A (clients) and the anonymisation layer | F, D |
| H | Lawyer tools: drafting templates and case summariser | F |
| I | Data rights, legal pages and admin moderation | E |
| J | Launch hardening and deploy to Netlify | all |

---

## 1. Product decisions used in this plan

The owner has not answered `docs/roadmap.md` §5 yet. **Build with these defaults.** Each sits
behind a constant or setting so it is easy to change. List any default you rely on in
`docs/progress.md`.

| Question | Default used |
|---|---|
| What counts as "verified" | Supreme Court enrolment number, plus an upload of the call-to-bar certificate and the current year's practising fee receipt. A platform admin checks them by hand. Verification expires 12 months after approval, and the lawyer re-uploads the receipt. |
| Matching style | The client picks from a **shortlist** (up to 5) and sends to at most 3 lawyers at a time. |
| Contact model | In-app messaging. The lawyer's phone and email are shown to the client only after a connection exists. The client's contact details are shown to the lawyer only after the client confirms the connection. |
| Email provider | **Resend** (`RESEND_API_KEY`, `EMAIL_FROM`). Put all sending behind `src/lib/email/send.ts` so the provider can be swapped. |
| Directory visibility | **Signed-in users only.** No public lawyer pages and no SEO for them. |
| Business model | Free during early access. Build no payment code. |
| Request expiry | 72 hours (`REQUEST_EXPIRY_HOURS` constant) |
| Request limit | 5 new requests per client per 24 hours, enforced in the database |
| AI chat limit | 50 messages per user per 24 hours, enforced in the database (`CHAT_DAILY_LIMIT`) |
| Claude model | A single constant in `src/config/ai.ts`. Default `claude-sonnet-5-5`; use `claude-opus-5-5` if quality needs it. |

### Owner-only tasks (Codex cannot do these: list them in the final hand-over)

- [ ] Nigerian lawyer review of matching, profile wording and the business model (Rules of
      Professional Conduct). Required before public launch.
- [ ] Download the starter corpus (step 02 §4) into `data/raw/` and run the ingestion.
- [ ] Final privacy policy and terms text, reviewed for the Nigeria Data Protection Act 2023 and
      GDPR.
- [ ] Create the Resend account, verify the sending domain, and set Supabase Auth SMTP to Resend.
- [ ] Buy the domain, set the Netlify env vars and point DNS.
- [ ] Confirm that the HAL Matex and Proto Mono licences cover web embedding.
- [ ] Make the first `platform_admin` with `scripts/admin/set_role.py`.

---

## 2. The Ofin UI system (applies to every page)

The landing page (`src/app/(marketing)`, `src/components/marketing/*`) and the auth screens
(`src/components/auth/auth-stage.tsx`) set the look. **Every logged-in page must feel like the
same product.** Study those files before Phase A.

### 2.1 Visual language

- **Colour:** brand tokens live in `src/app/globals.css` → `@theme inline`.

  | Token | Hex | Use |
  |---|---|---|
  | `paper` | `#f6f5f1` | Page background |
  | `paper-deep` | `#ecebe5` | Alternate background |
  | `ink` | `#151515` | Text, primary buttons, rules |
  | `cobalt` / `cobalt-deep` | `#2a35ff` / `#1a22c9` | Hover and focus, links, "active" |
  | `lime` | `#d4f25a` | Selected and featured state |
  | `coral` | `#ff5b3a` | Accents and illustration only. Never use it for small text: contrast fails. Use `#b42318` for error text. |
  | `lilac`, `court`, `sun`, `indigo-dye`, `blush` | — | Illustration and category tints |

  - White (`#fff`) is for raised surfaces: cards, inputs, the chat panel.
- **Shape:** square corners everywhere.
  - Only avatars, status dots and radio and switch thumbs are round.
- **Rules (lines):**
  - Hairlines are `border-ink/10`, and `border-ink/15` on white.
  - Grids of tiles use the "1px gap" pattern: `grid gap-px bg-ink/10` with `bg-paper` children
    (see `plans.tsx`).
- **Type:**
  - HAL Matex (`font-sans`) for everything readable.
  - Proto Mono (`font-mono`) only for small labels: eyebrows, numbers, status tags, metadata,
    field labels. Use 0.625–0.6875rem, `tracking-[0.1em]`, uppercase via `.eyebrow`.
  - Headings: `leading-none tracking-[-0.04em]`, weight 400–500, never bold.
  - Page titles: `text-[clamp(2rem,4vw,3.5rem)]`.
- **Numbered sections:** each page section starts with a mono eyebrow `[01] Overview`,
  `[02] Requests`, …, with a top hairline. This mirrors the landing page.
- **Buttons** (one shared look):
  - Primary: `h-10`/`h-11`, `bg-ink text-paper`, hover and focus `bg-cobalt`.
  - Secondary: `border border-ink bg-transparent`, hover `bg-ink text-paper`.
  - Text links use `.link-underline`.
- **States:**
  - Selected or featured: `bg-lime`.
  - Hover on a tile: `bg-white`.
  - Focus: a visible 2px cobalt outline.
  - Disabled: 40% opacity.
- **Status tags:** square mono chips, e.g. `PENDING` on `sun`, `VERIFIED` on `lime`,
  `REJECTED` on `blush`, `EXPIRED` on `paper-deep`. Use one `StatusTag` component.
- **Illustration:**
  - Reuse the scenes in `src/components/marketing/illustrations/` and the icons in
    `src/components/marketing/icons.tsx`.
  - New icons follow the same style: 24px grid, 1.5px ink stroke, square caps, one colour fill
    block.
  - Empty states get a small illustration, a one-line explanation and one action.
- **Copy:** British English, plain and calm. Use mono for "system" text (counts, IDs, dates,
  jurisdiction).

### 2.2 Motion (GSAP + Lenis)

- Use the existing setup in `src/lib/marketing/gsap.ts`: registered plugins, the `motionOK`
  media query and `useGSAP`.
  - Move it to `src/lib/motion/gsap.ts` and update the imports.
  - Never import `gsap` directly in components.
- **All motion runs inside `gsap.matchMedia().add(motionOK, …)`.** With reduced motion, content
  is simply visible: never hidden behind an animation.
- Build these shared primitives in `src/components/motion/` and use them instead of one-off
  tweens:

  | Component | Behaviour |
  |---|---|
  | `Reveal` | Move it from `marketing/reveal.tsx`. Children fade up (`y: 24–36`, `opacity 0 → 1`, `duration 0.9–1`, `ease: "expo.out"`, `stagger 0.06–0.08`). In app pages it fires on mount; in long pages it fires on scroll (`start: "top 82%"`). |
  | `LineReveal` | Splits a heading into lines with SplitText (mask) and slides them up (`yPercent: 100 → 0`, `expo.out`). Use it for page titles. |
  | `CountUp` | Numbers count from 0 for dashboard stats (`duration 1.2`, `power3.out`). It renders the final number in the HTML for no-JS and screen readers (`aria-live` off). |
  | `ClipReveal` | Illustration panels open with `clip-path: inset(0 100% 0 0) → inset(0)`, as on the auth screen. |
  | `RuleDraw` | Hairlines scale in from 0 (`scaleX` / `scaleY`, `transform-origin` at the start), as on the auth screen. |

- **Page entry:** shared layout chrome stays still. The page's title (`LineReveal`) and content
  (`Reveal`) animate once per navigation, within about 600ms.
- **Lists and new items:** new rows (incoming request, new message) slide in from `y: 12`. Rows
  that change status flash `bg-lime` briefly, then fade back.
- **Lenis:**
  - Wrap the `(app)` layout in the same `SmoothScroll` provider; move it to
    `src/components/motion/smooth-scroll.tsx`.
  - Every inner scroll area (chat thread, message list, dropdowns, dialogs) gets
    `data-lenis-prevent`.
  - Stop Lenis while a modal is open.
- **Avoid:**
  - Tailwind `translate-*` utilities on elements GSAP moves: the CSS `translate` property fights
    GSAP transforms.
  - `immediateRender` surprises: prefer `gsap.from` inside `matchMedia`.
  - Animating layout properties (`width`, `top`). Use `transform` and `opacity`.
- **Performance:** keep the JS for motion on client islands. Pages stay Server Components and
  wrap content in small `"use client"` motion components.

### 2.3 Base theme for shadcn/ui

In `globals.css` `:root`, map the shadcn variables to the brand:

| Variable | Value |
|---|---|
| `--background` | paper |
| `--foreground` | ink |
| `--card`, `--popover` | white |
| `--primary` | ink |
| `--primary-foreground` | paper |
| `--accent` | lime |
| `--ring` | cobalt |
| `--border`, `--input` | ink at 15% |
| `--destructive` | `#b42318` |
| `--radius` | `0rem` |

- Avatars stay `rounded-full`.
- After this change, most of the `.auth-scope` overrides in `globals.css` repeat the base theme.
  Remove the duplicates, but **check the sign-in and sign-up screens visually**: keep the mono
  labels, the lime role card and the 2.875rem inputs.
- Remove the unused `.dark` block. The product is light only (`colorScheme: "light"` in the root
  layout).

---

## Phase A: app design system and shell

**Goal:** every existing logged-in page looks and moves like the landing page. No new features.

### A.1 Shared building blocks

1. Apply the theme from §2.3.
2. Add the motion primitives from §2.2. Move `reveal`, `smooth-scroll` and `gsap` and update the
   imports.
3. Add `src/components/app/`:
   - `PageHeader`: eyebrow, `LineReveal` title, optional description, actions on the right, a
     bottom hairline.
   - `Section`: `[0n] Label` eyebrow and top hairline.
   - `StatTile`: mono label, big `CountUp` number, optional link.
   - `TileGrid`: the 1px-gap grid.
   - `StatusTag`.
   - `EmptyState`: illustration, line, action.
   - `DataList`: rows with hairlines, keyboard focusable, used for requests and lawyers.
4. Restyle `JurisdictionBadge` as a square mono chip with a small map-pin glyph. Keep its API.

### A.2 App shell (`src/app/(app)/layout.tsx`)

- **Desktop:**
  - A paper background with the framed column the landing page uses (`lg:mx-6 lg:border-x
    border-ink/10`).
  - A fixed **left sidebar**, `w-60`:
    - `SiteLogo` at the top.
    - Numbered nav items in mono: `01 Overview`, `02 …`. The items depend on the role (see
      Phase E).
    - The active item is a lime block; hover is white.
    - The jurisdiction chip and user menu sit at the bottom.
  - A 3.25rem top bar holds the breadcrumbs in mono and page actions.
- **Mobile:** a top bar with the logo, the jurisdiction chip and a menu button. The menu opens a
  full-screen paper sheet with the nav animated in from a stagger, like the marketing mobile
  menu in `site-nav.tsx`.
- Add a skip link to `#main`, as in the marketing layout.
- Keep `AppHeader`'s data loading inside `<Suspense>`, with a skeleton in the new style: square
  `paper-deep` blocks with a soft pulse.
- Admin pages use the same shell, with an `ADMIN` mono tag beside the logo and the admin nav
  items.

### A.3 Restyle the existing pages

- **`/dashboard`:**
  - A `PageHeader` with "Good morning, {first name}". Compute the greeting on the client from
    the local time: never on the server.
  - Then a `TileGrid` of feature tiles, each with an icon, a mono index and its description.
  - Tiles that are not built yet show a `SOON` status tag, are not links and have
    `aria-disabled`.
  - Phase E replaces this with real data.
- **`/onboarding`:** a full-screen, auth-style stage: reuse the `AuthStage` frame, or build an
  `OnboardingStage` from it with the jurisdiction picker in the white card.
- **`/settings`:** split into `Section`s ([01] Profile, [02] Jurisdiction, [03] Account), using
  the restyled forms.
- **`/admin/library`, `/admin/library/[slug]`, `/admin/search`:** `PageHeader`, `DataList`
  tables, mono metadata, and `SourceCredit` still on every passage.
- **`/terms`, `/privacy`:** keep the marketing layout. Add a sticky table of contents on large
  screens, mono section numbers and the `Reveal` effect on headings.
- Delete `coming-soon-page.tsx` if nothing uses it any more.

### A.4 Error and loading pages

- `src/app/not-found.tsx`, `src/app/error.tsx` and `src/app/global-error.tsx`:
  - The auth-style ruled stage with a big mono `404` / `ERROR`, one line of copy, and buttons
    to go home or try again.
  - `error.tsx` must not show stack traces.
- `loading.tsx` for `(app)` uses the new skeleton.

### Acceptance

- [ ] Every page in `(app)` and `(auth)` uses the brand theme: square corners, paper and ink,
      mono labels, numbered sections.
- [ ] Desktop and mobile shells work with the keyboard only. Focus is visible and the mobile menu
      traps focus and closes on Escape.
- [ ] Turning on "reduce motion" in the OS shows all content with no animation and no Lenis.
- [ ] Nothing GSAP moves uses Tailwind `translate-*`. There are no layout shifts on load.
- [ ] Lighthouse accessibility is ≥ 95 on `/dashboard`, `/settings` and `/sign-in`.
- [ ] Sign-in and sign-up still look as they do now. Compare against screenshots taken before
      the change.

---

## Phase B: lawyer profiles and verification

_From `docs/roadmap.md` step 05, with the defaults in §1._

### B.1 Migration `0003_lawyer_profiles.sql`

- `practice_areas` (`id`, `slug`, `name`, `sort_order`, `is_active`):
  - Seed: tenancy and recovery of premises, land and property, family and divorce, employment,
    corporate and commercial, criminal defence, debt recovery, wills and probate, immigration,
    intellectual property.
  - Readable by everyone; no user writes. Same pattern as `jurisdictions`.
- `lawyer_profiles` (PK `id` → `profiles.id`, `on delete cascade`):
  - Public: `headline`, `bio`, `photo_path`, `year_of_call`, `languages text[]`, `firm_name`,
    `office_city`, `consultation_note`, `accepting_clients bool`.
  - Private: `phone`, `contact_email`, `enrolment_number` (unique), `nba_branch`.
  - Verification: `verification_status` enum (`draft`, `pending`, `verified`, `rejected`,
    `suspended`), `submitted_at`, `verified_at`, `verified_by`, `verification_expires_at`,
    `rejection_reason`.
  - `created_at` and `updated_at` (reuse `set_updated_at`).
- `lawyer_jurisdictions (lawyer_id, jurisdiction_id)` and
  `lawyer_practice_areas (lawyer_id, practice_area_id)`, each with a composite PK.
- `verification_documents`: `id`, `lawyer_id`, `kind` enum (`call_certificate`,
  `practising_fee_receipt`, `id_document`), `storage_path`, `uploaded_at`.
- `admin_actions` (an append-only audit log): `id`, `admin_id`, `action`, `target_table`,
  `target_id`, `reason`, `created_at`.
- **Storage:**
  - A private bucket `verification-docs`. Objects go under `{lawyer_id}/…`; the owner can upload
    and read their own folder, platform admins can read all.
  - A public bucket `lawyer-photos`. Objects go under `{lawyer_id}/…`; only the owner can write.
  - Create the buckets and `storage.objects` policies in the migration.

**Rules:**

- Only users with `role = 'lawyer'` can insert or update their own `lawyer_profiles` row.
- A trigger `guard_lawyer_verification`:
  - Non-admins can only move `verification_status` from `draft` or `rejected` to `pending`.
  - Only platform admins can set `verified`, `rejected` or `suspended`, through the security
    definer function `admin_set_verification(lawyer_id, status, reason)`, which writes
    `admin_actions`.
  - Changing `enrolment_number` or `full_name` on a verified profile sets it back to `pending`.
- **Public read model:**
  - A security definer function `public_lawyer_profiles(...)`, or a `security_invoker = off`
    view, that returns only public columns for `verified` profiles that have not expired.
  - Clients can never select from `lawyer_profiles` directly. RLS lets only the owner and
    platform admins read the table.

### B.2 App

- `/profile` (lawyers only; other roles get a 404 from the proxy, the same pattern as admin):
  - **Status banner:**
    - Draft: "Complete your profile to submit for review".
    - Pending.
    - Verified: shows the expiry date.
    - Rejected: shows the reason and "Fix and resubmit".
    - Suspended.
  - **Form sections:** [01] About you (photo upload with a crop to square, headline, bio,
    languages), [02] Practice (practice areas as a lime-select tile grid, jurisdictions, year of
    call, firm, city), [03] Contact (private; labelled "Only shared with clients you connect
    with"), [04] Verification (enrolment number, NBA branch, three upload slots with file
    name, date and a remove action).
  - Uploads are PDF, JPG or PNG, at most 10 MB. Validate on the server.
  - "Submit for review" is enabled only when the required fields and documents are present.
- `/admin/lawyers`:
  - A queue with filter tabs (Pending first, then Verified, Rejected, Suspended, Expiring soon).
  - The detail page shows the profile and the documents through short-lived signed URLs (60
    seconds).
  - Actions: Approve, Reject (reason required) and Suspend (reason required). Each asks for
    confirmation.
- `VerifiedBadge`: a lime square chip with a check glyph and the mono text `VERIFIED`.
- Server actions in `src/server/actions/lawyer-profile.ts` and `admin-lawyers.ts`; Zod schemas in
  `src/lib/validation/lawyer.ts`.

### Acceptance

- [ ] A lawyer can fill in, upload and submit, and the status becomes pending.
- [ ] A lawyer cannot set themselves to `verified`, through the app or a direct API call (RLS
      check script).
- [ ] An admin can approve, reject or suspend; each action is logged in `admin_actions`.
- [ ] Editing the enrolment number after approval sets the profile back to pending.
- [ ] A client reading `lawyer_profiles` directly gets nothing. The public function returns only
      public columns of verified profiles.
- [ ] Verification documents can be read only by their owner and admins. Signed URLs expire.
- [ ] The UI follows §2, and the empty, loading and error states are designed.

---

## Phase C: lawyer directory and matching

### C.1 Database (`0004_matching.sql`)

- `match_lawyers(p_jurisdiction_id, p_practice_area_id, p_language text default null,
  p_limit int default 5)`:
  - A security definer function that returns public profile columns plus the reason each lawyer
    matched.
  - **Filter:** verified, not expired, `accepting_clients`, practises in a jurisdiction inside
    `jurisdiction_scope(p_jurisdiction_id)`, and covers the practice area.
  - **Ranking, simple and explainable:**
    1. Exact region before the parent country.
    2. Then the language match.
    3. Then response rate in the last 90 days. Leave this null until Phase D creates the data,
       and sort nulls last.
    4. Then a stable random tie-break per day, so nobody always ranks first: use
       `md5(lawyer_id || current_date)`.
  - No paid ranking.

### C.2 App

- `/lawyers` (all signed-in users):
  - **Filters:** jurisdiction (defaults to the user's own), practice area and language. Keep them
    in the URL search params.
  - **Results:** a `TileGrid` of lawyer cards with photo, name, `VerifiedBadge`, headline, mono
    practice areas, city and year of call.
  - The empty state explains that the region is still growing and offers to widen to the whole
    country.
- `/lawyers/[id]`:
  - The public profile: no contact details until connected.
  - "Request this lawyer" starts Phase D with that lawyer selected.
  - Unverified or unknown IDs get `notFound()`. Return a real 404 status: check this, because
    streamed layouts can give a "soft 404" (see the step 02 notes).
- Add the `/lawyers` nav item for clients.

### Acceptance

- [ ] Only verified, accepting and in-scope lawyers appear. Seed test lawyers in a check script
      to prove it.
- [ ] A Lagos lawyer ranks above a lawyer listed only for Nigeria for a Lagos query.
- [ ] Filters work, are shareable through the URL and work with the keyboard.
- [ ] There are no contact fields anywhere in the HTML of directory pages (check the response
      body).

---

## Phase D: requests, consent and connections

### D.1 Migration `0005_requests.sql`

- `matter_requests`: `id`, `client_id`, `jurisdiction_id`, `practice_area_id`, `summary` (max
  1,500 characters), `urgency` enum (`low`, `normal`, `urgent`), `budget_range` (optional
  text), `status` enum (`open`, `matched`, `closed`, `withdrawn`, `expired`), `source_chat_id`
  (nullable; foreign key added in Phase G), `created_at`, `expires_at`.
- `request_recipients`: `id`, `request_id`, `lawyer_id`, `status` enum (`sent`, `viewed`,
  `accepted`, `declined`, `expired`, `withdrawn`), `responded_at`, `decline_reason` (optional).
  Unique on `(request_id, lawyer_id)`.
- `consents`: an **append-only** consent record.
  - Columns: `id`, `client_id`, `lawyer_id`, `request_id`, `scope` enum (`summary`,
    `contact_details`, `chat_history`), `granted_at`, `withdrawn_at`, `wording_version`.
  - Nobody can update or delete except to set `withdrawn_at`, once, through a function.
- `connections`: `id`, `request_id`, `client_id`, `lawyer_id`, `status` (`active`, `closed`),
  `created_at`, `closed_at`, `closed_by`.

**Rules and functions:**

- `send_request(request_id, lawyer_ids uuid[])`:
  - The client only. Allows 1–3 lawyers, each of whom must come out of `match_lawyers` for that
    request.
  - Writes `request_recipients` and a `summary` consent per lawyer.
  - Enforces 5 requests per 24 hours and 3 open recipients per request.
- **Lawyer read model:** `lawyer_request_inbox()` returns, for recipients only, the
  jurisdiction, practice area, urgency, summary and dates. It never returns the client's name,
  email or phone.
- `respond_to_request(recipient_id, accept bool, reason)`: the lawyer only, and only while the
  status is `sent` or `viewed` and the request has not expired.
- `confirm_connection(recipient_id)`:
  - The client only, after the lawyer has accepted.
  - Writes a `contact_details` consent and creates the `connections` row.
  - Closes the request's other open recipients (status `withdrawn`).
- `withdraw_consent(consent_id)` / `withdraw_request(request_id)`: after withdrawal the lawyer
  loses access at once. RLS checks for an active consent.
- **Contact details:** `connection_contacts(connection_id)` returns the other party's name, email
  and phone, only for an `active` connection the caller belongs to.
- **Expiry:** enable `pg_cron` in the migration and schedule an hourly job that marks requests
  and recipients past `expires_at` as `expired`.
- **Response rate:** a view or function that `match_lawyers` now uses.

### D.2 App

- **Client flow** (`/requests/new`, also reached from a lawyer's profile or a Q&A answer):
  1. Describe the matter: practice area, jurisdiction, urgency, summary. Show a live character
     count and a warning: "Don't include names, phone numbers or addresses yet."
  2. Shortlist: `match_lawyers` results as selectable tiles that turn lime when selected; pick up
     to 3.
  3. **Consent screen:**
     - Plain wording: "We will share this summary, without your name or contact details, with
       the lawyers you picked. You can withdraw at any time."
     - An unticked checkbox the client must tick.
     - Store `wording_version`.
  4. Done: a timeline view.
- `/requests`: the client's requests, with per-lawyer status tags, actions to withdraw, confirm a
  connection or send to more lawyers, and an expiry countdown in mono.
- **Lawyer inbox** (`/inbox`):
  - New, viewed, accepted and declined tabs.
  - The request detail, an Accept button, and Decline with an optional reason.
  - Opening a request marks it `viewed`.
- `/connections` and `/connections/[id]`: the other party's contact card and status, close the
  matter, and a link to messages (Phase E).
- Nav: clients get `Requests`; lawyers get `Inbox` and `Clients`.

### Acceptance

- [ ] Before acceptance and confirmation, a lawyer can see no client-identifying field. Prove it
      with an RLS check script that tries every table and function.
- [ ] Withdrawing consent removes the lawyer's access immediately.
- [ ] The rate limits work. Expiry works: run the cron function by hand in the check.
- [ ] Every consent has a row with its wording version; consents are never deleted.
- [ ] The whole flow works end to end with two real browser sessions (client and lawyer).

---

## Phase E: messaging, notifications and the real dashboard

### E.1 Migration `0006_messaging.sql`

- `messages`: `id`, `connection_id`, `sender_id`, `body` (max 4,000 characters), `attachment_path`
  (nullable), `created_at`, `read_at`.
  - RLS: only the two parties, and only while the connection is `active`. Closed connections are
    read-only.
  - Add the table to the `supabase_realtime` publication.
- A private storage bucket `message-attachments`, with objects under `{connection_id}/…`; parties
  only.
- `notifications`: `id`, `user_id`, `type`, `payload jsonb`, `read_at`, `created_at`. The owner
  can read and mark as read; the database inserts through triggers or functions.
- `notification_preferences`: per-user email toggles. Default: everything on except the "new
  message" digest.

### E.2 Email

- `src/lib/email/send.ts`, server-only, wraps Resend. Templates live in `src/lib/email/templates/`
  as plain, accessible HTML with a text fallback, in the brand style (paper background, ink
  text, mono labels).
- **Emails:**
  - lawyer: new request, request expired, verification approved, rejected or expiring in 30 days
  - client: lawyer accepted, lawyer declined, connection confirmed
  - both: new message (at most one email per connection per hour)
- Send on the server after the relevant action commits. Log failures and never block the user's
  action. Respect `notification_preferences`.

### E.3 App

- `/connections/[id]` messaging:
  - A chat thread with `data-lenis-prevent`, Supabase Realtime subscription, optimistic send,
    and the read state.
  - New messages slide in. Attachments go up and come down through signed URLs.
- A notification bell in the shell with an unread count; the dropdown list marks items as read.
- **Dashboard, by role:**
  - **Client:** [01] stats ("Open requests", "Active connections", "Unread messages" as
    `CountUp`); [02] "Ask a question" prompt (Phase G; a `SOON` tag until then); [03] recent
    requests (`DataList`); [04] "Find a lawyer".
  - **Lawyer:** a verification status card first if not verified; [01] stats ("New requests",
    "Active clients", "Unread"); [02] inbox preview; [03] research (Phase F); [04] tools (Phase
    H).
  - **Admin:** pending verifications, ingestion runs, recent admin actions.
- The empty states use the illustrations.

### Acceptance

- [ ] Messages arrive live in a second browser. A non-party cannot read them (RLS check).
- [ ] Each email type sends once, with the right links; preferences are respected.
- [ ] No "Coming soon" text remains except tiles for Phases F–H that aren't built yet.

---

## Phase F: legal research chat (lawyers)

_Uses `searchLegal` from step 02 unchanged. Rules from `CLAUDE.md`: never fabricate law; cite only
retrieved passages; add a disclaimer and `SourceCredit`._

### F.1 Migration `0007_chats.sql`

- `chats`: `id`, `user_id`, `jurisdiction_id`, `mode` enum (`research`, `client_qa`), `title`,
  `created_at`, `updated_at`.
- `chat_messages`: `id`, `chat_id`, `role` (`user`, `assistant`), `content`, `citations jsonb` (a
  list of `{chunk_id, document_slug, label, source_name, licence}`), `status` (`ok`,
  `no_sources`, `error`), `created_at`.
- RLS: owner only. Run the daily limit through `chat_usage_today()` and check it before calling
  the LLM.

### F.2 Server

- Install `@anthropic-ai/sdk`. Put the client in `src/lib/ai/anthropic.ts` (import
  `server-only`); the model constant goes in `src/config/ai.ts`.
- Stream from a route handler `src/app/api/chat/route.ts`, POST:
  1. Check the session (return 401 JSON, not a redirect; make sure the proxy lets `/api/*`
     return 401 instead of redirecting).
  2. Check the role and the daily limit.
  3. Validate the body with Zod.
- **Pipeline:**
  1. Load the chat and its jurisdiction.
  2. Call `searchLegal({ query, jurisdictionId, limit: 8 })`.
  3. **If no passage passes a relevance threshold, do not call Claude.** Save and return the
     fixed reply: "I couldn't find anything in the library for this jurisdiction that answers
     this. Try rephrasing, or check the sources directly." Use status `no_sources`.
  4. Otherwise send Claude:
     - a system prompt (research mode) with the rules: answer only from the numbered passages,
       cite as `[n]` after each claim, say clearly when the passages don't cover something,
       never invent case names or section numbers, write in British English
     - the passages, numbered, each with its label and document
     - the last few turns
  5. Use prompt caching on the system prompt.
  6. **Citation check after generation:**
     - Parse every `[n]`, then drop or flag any `n` that doesn't map to a retrieved passage.
     - Map each valid `n` to its chunk and store it in `citations`.
     - If the answer has no valid citation at all, replace it with the `no_sources` reply.
  7. Stream tokens to the client. Send the verified citations as a final event.

### F.3 App

- `/research` (lawyers):
  - A chat list on the left; the thread in the middle on white, with the jurisdiction badge in
    the thread header.
  - A sources panel on the right lists each cited passage, with its label, an expandable
    excerpt, `SourceCredit` and a link to `/library/[slug]#chunk-id`.
- A read-only library viewer for signed-in users: `/library/[slug]`. It reuses the admin
  passage component and shows `SourceCredit`.
- Show `[n]` markers as cobalt superscripts that focus and highlight the source on click or
  keyboard. Every assistant message ends with the AI disclaimer in mono: "AI-generated from the
  sources shown. Check them before relying on this. Not legal advice."
- **Motion:**
  - Answers stream in.
  - The sources panel entries `Reveal` as the citations arrive.
  - The input bar matches the landing hero prompt.

### Acceptance

- [ ] With the real corpus: 10 test questions (write them in `docs/progress.md`) produce cited
      answers whose every citation opens the right passage.
- [ ] A question outside the library (e.g. German tax law under Lagos) returns the "nothing found"
      reply without calling Claude (check the logs).
- [ ] A faked `[9]` in a stubbed model reply is removed by the citation check. Add a unit-style
      script for this.
- [ ] Chats are visible only to their owner. Every answer shows the disclaimer, the jurisdiction
      badge and `SourceCredit`.
- [ ] The Claude key never reaches the browser (search the client bundle).

---

## Phase G: plain-language Q&A (clients) and anonymisation

### G.1 Anonymisation layer (required before any client text goes to Claude)

- `src/lib/ai/anonymise.ts`, server-only:
  - Replace emails, Nigerian and international phone numbers (`+234…`, `0[789]0…`, spaced or
    dashed), street addresses (number + street words + "Street/St/Road/Rd/Avenue/Close/
    Crescent/Way/Estate"), the user's own full name and parts of it, and names after titles or
    cues ("Mr", "Mrs", "Ms", "Chief", "Dr", "Barr", "my landlord", "my name is") with
    placeholders like `[NAME_1]`, `[PHONE_1]`.
  - Keep a per-message map on the server so the reply shown to the user can put the originals
    back. Never send the map to Claude and never store it in the database.
  - Store the **anonymised** text in `chat_messages.content`, and show the user a note: "We
    removed personal details before sending this to the AI."
- Write a test script with at least 30 example inputs. Record the misses as known limits in
  `docs/progress.md`. Regex will not catch every name, so say so honestly in the privacy policy.

### G.2 Client mode

- Same pipeline as Phase F, with `mode = client_qa` and a client system prompt:
  - general information in plain language
  - never "you should…" about the person's own case
  - no strategy
  - always end by offering to talk to a lawyer
- Run a post-check for advice phrasing ("you should", "I advise", "your best option") that
  rewrites or flags the answer. Log hits.
- `/ask` (clients): a simpler single-thread UI with large type, the sources shown as "Where this
  comes from" cards with `SourceCredit`, the disclaimer, and after every answer a **"Talk to a
  lawyer"** button.
  - The button opens `/requests/new`, prefilled with the practice area guessed from the
    retrieved documents.
  - Offer the chat as context only if the client ticks "Share this conversation's summary" (a
    `chat_history` consent; set `source_chat_id`).
- Wire up the dashboard "Ask a question" tile and the landing hero prompt. When signed in, the
  hero prompt sends the question to `/ask?q=…`.

### Acceptance

- [ ] An email, phone number or address typed into `/ask` never appears in the request sent to
      Claude. Log the outgoing payload in a dev-only check.
- [ ] 10 test questions give general-information answers with no "you should".
- [ ] "Talk to a lawyer" carries the practice area and jurisdiction into the request form.
      Sharing the conversation needs its own tick box.

---

## Phase H: lawyer tools

### H.1 Drafting templates

- `templates` table: `id`, `jurisdiction_id`, `practice_area_id`, `title`, `slug`,
  `description`, `body` (Markdown with `{{field}}` placeholders), `fields jsonb` (each with
  label, type and required), `source_note`, `is_active`. Readable by lawyers; written by admins
  only (`/admin/templates`, a simple form).
- `drafts` table: `id`, `user_id`, `template_id`, `jurisdiction_id`, `values jsonb`, `content`,
  `created_at`, `updated_at`. Owner only.
- `/templates` (lawyers):
  - Filter the grid by jurisdiction and practice area.
  - The template page has a form generated from `fields` and a live preview.
  - Save as a draft; export as `.docx` (server-side; add the `docx` package) and print.
  - Every draft shows the jurisdiction badge and the AI disclaimer if AI helped.
- Seed 3 clearly labelled **sample** templates for Lagos: tenancy agreement, notice to quit,
  demand letter. Mark them "Sample: have a lawyer review before use" until the owner supplies
  checked ones.

### H.2 Case summariser

- `/tools/summarise`:
  - Pick a judgment from the library, or upload a PDF (text extraction on the server; no OCR).
  - Claude produces a structured summary: parties, court, date, issues, holding, ratio, key
    paragraphs with para references, and statutes cited.
  - **Every paragraph reference is checked against the source text.** Unknown references are
    removed.
- Uploaded files are processed in memory and not stored, unless the lawyer saves the summary.
  Anonymise uploads as in Phase G.
- Saved summaries go in `case_summaries` (owner only, with `jurisdiction_id`).

### Acceptance

- [ ] A filled template produces a correct `.docx`.
- [ ] Summaries contain only paragraph references that exist in the source.
- [ ] RLS checks pass for `templates`, `drafts` and `case_summaries`.

---

## Phase I: data rights, legal pages and moderation

- **Account and data:**
  - **Settings → [04] Your data:**
    - "Download my data" builds a JSON export of the user's profile, requests, consents,
      messages, chats and drafts.
    - "Delete my account" asks for confirmation by typing the account email.
  - On deletion:
    - Personal data is removed or anonymised through a security definer function.
    - Consent records are kept, anonymised, as evidence.
    - The other party in a connection sees "Deleted user".
    - Storage files are removed.
- **Reporting:**
  - A `reports` table (reporter, target user or message, reason, status).
  - "Report" actions on lawyer profiles and messages.
  - A `/admin/reports` queue. A blocked user can no longer message or be matched.
- **Legal pages:**
  - Update `/privacy` and `/terms` with what the product now does: AI processing and
    anonymisation, consent and sharing, the email provider, EU hosting, retention, data rights,
    and lawyer verification.
  - Mark both pages clearly as **drafts for the owner's lawyer to review**. Don't present them as
    final.
- **Retention:** a monthly cron job deletes expired or withdrawn requests older than 12 months,
  and unsaved summarise uploads (none should exist). Record the periods in the privacy page.

### Acceptance

- [ ] The export contains all of the user's data and nothing about other people beyond what was
      shared with them.
- [ ] Deletion works end to end and leaves no orphaned storage objects.
- [ ] Reports reach the admin queue; blocking works.

---

## Phase J: launch hardening and deploy

### J.1 Security and reliability

- Security headers in `next.config.ts`:
  - `Content-Security-Policy`: start report-only, then enforce. Allow `'self'` and the Supabase
    project domain (REST, Realtime websocket, Storage). Resend and Anthropic are called only from
    the server, so they need no browser allowance.
  - `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
    `Permissions-Policy` and `Strict-Transport-Security`.
- **Audit:**
  - Every server action and route handler validates with Zod and checks the session and role.
  - Search the repo for `service_role` / `admin.ts` imports and confirm they are server-only.
- **Rate-limit** sign-in and sign-up attempts. Supabase Auth has its own limits; check them in
  the dashboard and record the settings in `docs/progress.md`. Also limit `/api/*`.
- Re-run the RLS check scripts from every phase in one go: `scripts/checks/run_all.py`.
- Check the Supabase advisors (security and performance) and fix every warning.
- `npm audit` shows no high or critical issues.

### J.2 Quality

- Lighthouse on `/`, `/sign-in`, `/dashboard`, `/lawyers`, `/research` (mobile): Performance
  ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95 (public pages).
- A keyboard-only and screen-reader pass (VoiceOver) through:
  - sign-up
  - onboarding
  - client: ask → request → connect → message
  - lawyer: profile → verification → accept → message
- Test reduced motion and a 200% browser zoom.
- Check the auth email templates in the Supabase dashboard (brand them to match §2.1; the
  owner pastes them in), and test the confirmation and reset links on the production domain.
- `sitemap.ts`: public pages only (unchanged unless new public pages exist).

### J.3 Netlify

- `netlify.toml`: `[build] command = "npm run build"`, `publish = ".next"`, the Node version that
  matches `package.json` `engines` (add `engines` if missing), and the Next.js runtime plugin if
  the current Netlify docs still require it.
- **Environment variables** to set in Netlify (production and deploy previews):

  | Variable | Notes |
  |---|---|
  | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | |
  | `SUPABASE_SERVICE_ROLE_KEY` | Server only |
  | `NEXT_PUBLIC_SITE_URL` | The production domain. Required for canonicals, the sitemap, OG and email links. |
  | `ANTHROPIC_API_KEY`, `VOYAGE_API_KEY` | Server only |
  | `RESEND_API_KEY`, `EMAIL_FROM` | Server only |

- Supabase Auth → URL configuration: the site URL is the production domain. The redirect URLs
  include `https://<domain>/auth/callback` and the Netlify preview pattern.
- Run a production smoke test after the first deploy, and write the results in
  `docs/progress.md`:
  - every public page returns 200
  - `/robots.txt`, `/sitemap.xml` and `/opengraph-image` work
  - `/dashboard` redirects when signed out
  - one full client ↔ lawyer flow works with real emails

### Final hand-over (the last entry in `docs/progress.md`)

- What is live and what is still behind `SOON`.
- The owner-only tasks from §1 that are still open.
- Known limits: anonymisation misses, corpus coverage, and the sample templates.

---

## Appendix: route map when done

| Route | Who | Phase |
|---|---|---|
| `/`, `/terms`, `/privacy` | public | done / I |
| `/sign-in`, `/sign-up`, `/forgot-password`, `/update-password`, `/auth/callback` | public | done |
| `/onboarding` | signed in, not onboarded | done (A restyle) |
| `/dashboard`, `/settings` | all signed in | A, E, I |
| `/profile` | lawyer | B |
| `/lawyers`, `/lawyers/[id]` | signed in | C |
| `/requests`, `/requests/new` | client | D |
| `/inbox` | lawyer | D |
| `/connections`, `/connections/[id]` | parties | D, E |
| `/research`, `/library/[slug]` | lawyer / signed in | F |
| `/ask` | client | G |
| `/templates`, `/tools/summarise` | lawyer | H |
| `/admin/library`, `/admin/search`, `/admin/lawyers`, `/admin/templates`, `/admin/reports` | platform admin | done / B / H / I |
| `/api/chat` | signed in (401 JSON otherwise) | F |

Role-only routes (`/profile`, `/inbox`, `/research`, `/templates`, `/tools/*` for lawyers;
`/requests`, `/ask` for clients) are enforced in the proxy with a real 404 for other roles, the
same way `/admin` is. Put the route lists in `src/config/site.ts` next to `adminRoutes`.
