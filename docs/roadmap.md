# Roadmap: what is left to build

_Written 2026-12-02, after step 02. This plans the work ahead. It does not replace the step files
in `docs/build/`. Each section below becomes its own step file before any code is written._

---

## 1. Where the project stands

**Built and tested (steps 01–02):**

| Area | Status |
|---|---|
| Sign-up as **client** or **lawyer**, email confirmation, sign-in, password reset | Done |
| Roles (`client`, `lawyer`, `firm_admin`, `platform_admin`); users cannot change their own role | Done |
| Jurisdictions (country → region), onboarding, Settings, jurisdiction badge | Done |
| Default-deny route protection (`src/proxy.ts`) | Done |
| Legal library: tables, Python ingestion pipeline, hybrid search (`searchLegal`) | Done |
| Admin pages: `/admin/library`, `/admin/search` | Done |
| `SourceCredit` component | Done |

**Not built yet:** every dashboard card still says "Coming soon" (`src/app/(app)/dashboard/page.tsx`).
That means there is:

- no AI research chat for lawyers and no plain-language Q&A for clients
- **no lawyer profile**: a lawyer's account holds only a name, role and jurisdiction
- **no lawyer verification**
- **no way for a client to find, contact or get matched with a lawyer**
- no consent records, messaging or notifications
- no real law in the database: `data/manifest.yaml` is empty and only the fictional samples have been tested

**Open checks from step 02** (`docs/progress.md` → Known issues): test the two real sign-ups
(client and lawyer) with confirmation emails in a browser, and check that changing the
jurisdiction updates the badge.

---

## 2. How the lawyer–client connection should work

This is the core of the two-sided product. In plain terms:

```
CLIENT                                   PLATFORM                          LAWYER
──────                                   ────────                          ──────
                                                                           Signs up as lawyer
                                                                           Fills in profile + uploads
                                                                           proof (enrolment, NBA)
                                         Admin checks proof ──────────────► Verified ✔ (now visible)

Asks a question (AI, general info)
"Talk to a lawyer" ──────────────────►  Creates a request:
Describes the matter                     jurisdiction + practice area
                                         + short summary
                                         Finds matching verified lawyers
Sees a shortlist of 3–5 ◄───────────────
Picks one or more and gives
explicit consent to share ──────────────► Lawyer sees a summary with no names
                                          or contact details ──────────────► Accepts / declines
                                                                             (or it expires)
Asked to confirm sharing contact details ◄── if accepted
Confirms ───────────────────────────────► Connection opens ───────────────► Sees client details,
                                          (messages, contact)                talks to client
Matter closed → optional review
```

Two rules shape this flow:

1. **No client data reaches a lawyer without explicit consent** (from CLAUDE.md). Consent is
   given **per lawyer**, recorded in the database, and can be withdrawn. Lawyers first see only
   a summary with no names; identifying details are shared only after the lawyer accepts and the
   client confirms.
2. **Only verified lawyers are visible to clients.** An unverified lawyer can use the
   professional tools later but never appears in matching.

---

## 3. Work to do, in suggested build order

Steps 05–08 (the connection features) **do not depend on the AI steps 03–04**. They need only
the "Talk to a lawyer" handoff button. If connecting lawyers and clients is the priority, build
05 → 08 first and add the AI steps afterwards.

### Step 03: Legal research chat (lawyers)
_Already planned in the step 02 docs._
- Chat UI. Answers come only from `searchLegal` passages, sent to Claude on the server.
- Every citation is checked against the retrieved chunks and linked to its source. If nothing
  relevant is found, the chat says so.
- `chats` and `chat_messages` tables (with `jurisdiction_id`, RLS: owner only).
- AI disclaimer, jurisdiction badge and `SourceCredit` on every answer.
- **Before this:** ingest the real starter corpus (statutes and judgments, see step 02 §4).

### Step 04: Plain-language Q&A (clients)
- The same retrieval, with a client-mode prompt: general information, no "you should…".
- A **"Talk to a lawyer"** button on every answer, which starts step 07's request flow.
- The **anonymisation layer** (strip names, phone numbers, emails and addresses before anything
  goes to the LLM) is required here, because clients will type personal details.

### Step 05: Lawyer profiles and verification ⭐ connection
**Database (new migration):**
- `practice_areas`: a reference list (e.g. tenancy, land/property, family, employment,
  corporate, criminal, debt recovery). Read-only for users, like `jurisdictions`.
- `lawyer_profiles`: one row per lawyer (`id` → `profiles.id`), with:
  - `headline`, `bio`, `photo_path`, `year_of_call`, `languages`, `firm_name`, `office_address`
    (public)
  - `phone` and `email` (contact details: private until a connection exists)
  - `enrolment_number` (Supreme Court roll), `nba_branch`, `consultation_fee` (optional),
    `accepting_clients` (boolean)
  - `verification_status`: `draft` → `pending` → `verified` / `rejected` / `suspended`, plus
    `verified_at`, `verified_by` and `rejection_reason`
- `lawyer_jurisdictions`: where the lawyer practises (many-to-many with `jurisdictions`).
- `lawyer_practice_areas`: many-to-many with `practice_areas`.
- `verification_documents`: proof files in a **private** Supabase Storage bucket (call to bar
  certificate, practising fee receipt, ID). Only the lawyer and platform admins can read them.

**Rules (RLS and triggers):**
- A lawyer can edit their own profile but **can never set `verification_status` to `verified`**.
  Use a trigger like `prevent_role_change`. Editing key fields (name, enrolment number) after
  verification sends the profile back to `pending`.
- Clients can read only **verified** profiles, and only the public fields. Use a view or a
  security-definer function so private columns are never exposed.

**App:**
- `/profile` (lawyer): profile form, practice areas, jurisdictions, document upload and a
  status banner ("Pending review", "Verified", "Rejected: reason").
- `/admin/lawyers`: verification queue, document viewer, Approve / Reject (with reason) /
  Suspend. All actions are logged.
- A "Verified" badge component.

### Step 06: Lawyer directory and matching ⭐ connection
- `/lawyers` (signed-in clients): browse and filter verified lawyers by jurisdiction (default:
  the client's own) and practice area. Public profile page at `/lawyers/[id]`.
- **Matching function** (SQL or server query). Input: jurisdiction, practice area, optional
  language and budget. Output: a ranked shortlist.
  - Filter: verified + accepting clients + practises in the jurisdiction (or its parent, using
    `jurisdiction_scope`) + covers the practice area.
  - Ranking for the MVP is simple and explainable: exact region before country, then
    practice-area match, then response rate. Avoid "pay to rank higher" until the professional
    conduct question in §5 is answered.
- Decide whether the directory is **public** (needs `publicRoutes` and an SEO page) or for
  **signed-in users only** (simpler, and the default here).

### Step 07: Requests, consent and connections ⭐ connection
**Database:**
- `matter_requests`: from the client, with `client_id`, `jurisdiction_id`, `practice_area_id`,
  `summary`, `urgency`, optional `budget_range`, `status`, and optionally `source_chat_id` (a
  chat from step 04).
- `request_recipients`: one row per lawyer the request is sent to, with `status`: `sent` →
  `viewed` → `accepted` / `declined` / `expired` / `withdrawn`, plus `responded_at`.
- `consents`: an append-only record of who agreed to share what with whom, and when
  (`client_id`, `lawyer_id`, `scope` such as `summary` or `contact_details` or `chat_history`,
  `granted_at`, `withdrawn_at`). This is the evidence for the consent rule.
- `connections`: created when a lawyer accepts **and** the client confirms. Statuses: `active`
  → `closed`.

**Rules:**
- A lawyer can read a request only if they are a recipient. Before acceptance, they see the
  summary with **no client name or contact details**. Use a view or function that hides those
  columns until a `connections` row exists.
- The client can withdraw a request or a consent at any time. After withdrawal the lawyer loses
  access.
- Requests expire after a set time (e.g. 72 hours) via a scheduled job: a Supabase cron job or
  a Netlify scheduled function.
- Limit how many requests a client can send per day, to stop spam to lawyers.

**App:**
- Client: a "Request a lawyer" form (prefilled from the chat if the client agrees), shortlist,
  a consent step with clear wording, and "My requests" with statuses.
- Lawyer: an inbox of incoming requests with Accept / Decline, and "My clients".
- Both: a connection page showing the other party's contact details once connected.

### Step 08: Messaging and notifications ⭐ connection
- `messages` table on a connection (RLS: only the two parties). Use Supabase Realtime for live
  updates. Attachments go in a private bucket.
- **Email notifications**: new request, accepted or declined, new message, verification result.
  This needs a transactional email provider, which is **not in the current stack, so it is
  your decision** (e.g. Resend or Postmark). Supabase Auth emails cover sign-up only.
- In-app notification list or unread counts on the dashboard.
- Replace the "Coming soon" dashboard cards with real links and counts.

### Later (not in the first connection release)
- **Reviews and ratings**, only after a connection is closed. Needs moderation.
- **Firms**: `firms` and `firm_members` tables for the `firm_admin` role, so a firm manages
  several lawyers.
- **Payments and booking** (Paystack or Flutterwave for Nigeria), paid consultations, and
  calendar booking.
- **Drafting templates** and the **case summariser** (lawyer tools on the dashboard).
- Reporting and blocking users, and admin moderation tools.
- Data export and account deletion (data protection rights).

---

## 4. Rules that apply to every step above

- RLS on every new table, created in the same migration. Run `npm run db:types` after each
  migration.
- Every request, chat and draft stores a `jurisdiction_id` and shows the jurisdiction badge.
- All input is validated with Zod in server actions (`src/server/actions/`).
- Legal text shown anywhere uses `SourceCredit`. AI answers carry the disclaimer.
- New logged-in pages are protected automatically (default-deny). Do not add them to
  `publicRoutes` unless they must be public.
- British English in the UI copy.

---

## 5. Decisions you need to make

Get answers to these before writing the step 05–08 files:

1. **Professional conduct review (important).** In Nigeria, the Rules of Professional Conduct
   for Legal Practitioners limit how lawyers may advertise, solicit clients and share fees with
   non-lawyers. Have a Nigerian lawyer review the matching model, the profile wording and any
   way the platform makes money (subscriptions, per-lead fees, commission) **before launch**.
2. **Data protection.** Plan for the Nigeria Data Protection Act 2023, and GDPR because hosting
   is in the EU. You will need a privacy policy update, consent wording and retention periods.
3. **What counts as "verified".** Which proof is required (enrolment number, current practising
   fee receipt, NBA membership)? Who checks it, and how often must it be renewed (yearly)?
4. **Matching style.** Should the client pick from a shortlist (recommended: clearer consent),
   should the platform send the request to the top N lawyers automatically, or should the first
   to accept win?
5. **Contact model.** In-app messaging only, or share phone and email once connected? In-app
   messaging keeps a record and protects both sides. Sharing contact details is faster to build.
6. **Email provider** for notifications (not in the current stack).
7. **Directory visibility:** public (good for SEO and trust) or signed-in only.
8. **Business model:** free for the MVP, a lawyer subscription, or something else. This affects
   point 1.

---

## 6. Suggested next action

1. Finish the step 02 manual browser checks and ingest the real starter corpus.
2. Answer the decisions in §5 (at least 3, 4, 5 and 6).
3. Write `docs/build/05-lawyer-profiles.md` from §3 (or `03-research-chat.md` if the AI comes
   first), then build it one step at a time as CLAUDE.md describes.
