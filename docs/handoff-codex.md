# Hand-over to Codex: finish the launch plan

> **Continuation status:** G, H and I are implemented and locally committed. Phase J hardening,
> deployment configuration and automated verification are implemented. No push or deployment
> has occurred. The original handoff below is retained as history, not the current task list.
> Read [launch-readiness.md](launch-readiness.md) and the final entry in
> [progress.md](progress.md) for remaining owner tasks, acceptance gaps and launch instructions.

Read this file first, then `CLAUDE.md`, then `docs/launch-plan.md`. Those two files are the rules
and the spec. This file tells you where the work stopped and what to watch out for.

Date of hand-over: 2 December 2026.

---

## 1. Where things stand

| Phase | State |
|---|---|
| A–E | Done and committed (see `docs/progress.md`). |
| F: research chat | Done and committed (`d84ae5e`). Its `docs/progress.md` entry is **not written yet**. |
| G: client Q&A + anonymisation | **Built but not committed.** Its e2e test mostly passes (see §3). |
| H, I, J | Not started. |

### Git rules

- Work on local `main`. **Do not push.** `origin/main` is deliberately behind (at `5e29106`). The
  owner will decide when to push.
- **No `Co-Authored-By` lines** (or any other AI attribution trailer) in commit messages.
- Do not commit anything in `ui/` (the reference videos) or any `.env*` file other than
  `.env.example`.

### Uncommitted Phase G files (review, verify, then commit as one Phase G commit)

- `supabase/migrations/0010_shared_chat_access.sql`. **Already applied to the remote database.**
  Don't edit it; add a new migration if something has to change.
  - `can_read_shared_chat` now needs both an active `summary` and an active `chat_history`
    consent.
  - `shared_chat_for_recipient(p_recipient_id)` lets the lawyer read the shared chat. It leaves
    out messages with status `error`.
  - Withdrawing a `summary` consent also withdraws the matching `chat_history` consent (trigger).
- `src/types/database.ts`: regenerated after 0010.
- `src/lib/consent.ts`: the `chatHistory` wording (version `chat-2026-12-v1`).
- `src/server/actions/requests.ts`: `shareChatWithRequest(requestId, chatId)`. It calls the
  `attach_chat_to_request` RPC.
- `src/components/requests/request-wizard.tsx`:
  - New `sourceChatId` prop.
  - A separate opt-in box `#consent-chat` on the last step.
  - A note on step 1: "You came here from Ask…".
- `src/app/(app)/(page)/requests/new/page.tsx`:
  - `?area=` accepts an id or a slug.
  - `?jurisdiction=` must be an active jurisdiction.
  - `?chat=` is used only if it is the user's own `client_qa` chat.
- `src/app/(app)/(page)/inbox/[id]/page.tsx`: section "The client's questions in Ask". It shows
  only when the conversation was shared.
- `src/components/ask/*` and `src/app/(app)/(page)/ask/*`: the `/ask` UI. It uses the shared
  hook `src/components/research/use-chat-stream.ts`.
- `src/config/nav.ts`: the `ask` flag is now `true`.
- `src/app/start/route.ts` and `src/components/marketing/hero.tsx`:
  - The landing prompt now goes to `/start?role=&q=`.
  - Signed in: clients go to `/ask?q=…` and lawyers go to `/research?q=…`.
  - Signed out: people go to `/sign-up?role=…`.
  - `/start` is listed in `publicRoutes` (`src/config/site.ts`) because the route decides for
    itself.
- `src/lib/ai/anonymise.ts`: the address regex no longer eats the full stop after "Street".

### First thing to do

1. `npm install --include=dev`. The owner's shell has `NODE_ENV=production`, which skips
   devDependencies.
2. Run `npm run lint`, `npm run typecheck`, `npm run check:ai` and `npm run build`. The last
   build was interrupted, so rebuild before testing.
3. Re-run the Phase G checks (§3). Then commit Phase G and write the `docs/progress.md` entries
   for **both F and G**, in the style of the existing entries.

---

## 2. How the AI parts work (so you don't break them)

- **Model and configuration:** `src/config/ai.ts`.
  - Model `claude-opus-5-5`, effort `medium`.
  - Daily limits: research 60, client_qa 25.
  - Relevance gate: similarity ≥ 0.4 or full-text rank ≥ 0.3.
- **SDK:** `@anthropic-ai/sdk`. The client is in `src/lib/ai/anthropic.ts` (server-only).
- **Pipeline:** `src/server/ai/chat-pipeline.ts`, function `runChatTurn`. It runs in this order:
  1. Retrieve with `searchLegal`.
  2. Apply the relevance gate. It judges the question alone, not the previous question as well.
  3. If nothing is relevant, return the "nothing found" reply **without calling Claude**. Usage is
     logged with `called_llm: false`.
  4. Otherwise stream from Claude.
  5. Apply the optional `postCheck`, then `checkCitations`. Invalid `[n]` markers are removed. An
     answer with no valid citation becomes the "nothing found" reply.
  6. Save with the service-role client and log the row in `ai_usage`.
- **Route:** `src/app/api/chat/route.ts`. It streams NDJSON and picks the mode from the role:
  lawyers and admins get `research`, clients get `client_qa`. In client mode:
  - The question is anonymised before it is stored or sent.
  - The placeholder map lives only for the length of the request.
  - Deltas are deanonymised for display.
  - `checkAdvice` runs as the post-check.
  - `guessPracticeArea` picks the area for the "Talk to a lawyer" link.
- **Who writes chat messages:** users can never write `chat_messages` directly (RLS). Only the
  server writes them, using the service role.
- **Checks:** `npm run check:ai` runs citations, anonymisation (31 cases) and client mode. All
  pass. There are 2 known anonymisation misses, recorded in the script.

### Known blockers (owner tasks, not bugs)

- **The Anthropic account has no credit.** Every call to Claude fails with "Your credit balance is
  too low". The app handles this: it saves an `error` message and shows "Something went wrong".
  So the live answer quality and the "10 test questions with no 'you should'" acceptance item
  cannot be checked until the owner adds credit. Record this in `progress.md`. Don't work around
  it.
- **The library has no real law yet.** The owner must load the corpus:
  `scripts/.venv/bin/python scripts/ingest/ingest.py`, using `data/raw/` and
  `data/manifest.yaml`. The venv uses Python 3.14 (3.15 is too new for `voyageai`).
- **Two fictional sample documents are in the production database for testing.** Remove them
  before launch (Phase J):
  `scripts/.venv/bin/python scripts/ingest/remove.py sample-ng-la-tenancy-law-2099 sample-ng-sc-tenant-v-demonstration-2098 --yes`
- **The sample account** `isaac@cwt.build` (a lawyer) has **England & Wales** as its default
  jurisdiction. Research there correctly says nothing was found. For tests, use a temporary Lagos
  lawyer made with `seedLawyer()` from `scripts/checks/lib.mjs`. Do not change or delete data
  belonging to the isaac account.

---

## 3. Testing

- **Helpers:** `scripts/checks/lib.mjs`.
  - `admin` is the service-role client.
  - `makeUser(role, name)`
  - `seedLawyer({...})`
  - `connectPair`
  - `jurisdictionId(code)`, `practiceAreaId(slug)`
  - `cleanup()` deletes the temporary users.
  - Run scripts from the repo root so `.env.local` / `.env` load.
- **Browser tests:** Playwright (`playwright-core`) driving the installed Brave at
  `/Applications/Brave Browser.app/Contents/MacOS/Brave Browser`, against a production server on
  port **3100** (`npm run build && npm start -- -p 3100`).
- **Port 3000** is the owner's dev server. Never kill it.

### Phase G e2e cases

Last run results, before the two fixes in §1:

- PASS: signed-in landing prompt → `/ask?q=…` → answer.
- PASS: an Ask chat gets its own URL `/ask/<uuid>`.
- PASS: the stored question contains `[NAME_n]`, `[ADDRESS_1]`, `[EMAIL_1]`, `[PHONE_1]` and none
  of the originals.
- PASS: the client still sees their own words, plus the "We removed personal details…" note.
- PASS: the chat is `client_qa` in NG-LA.
- PASS: the answer shows the disclaimer.
- PASS: "Talk to a lawyer" links to
  `/requests/new?area=tenancy&jurisdiction=<id>&chat=<id>`.
- FIXED, needs re-run: the request form shows the "You came here from Ask" note. An unknown chat
  id is ignored.
- PASS: the lawyer sees nothing without the chat consent.
- PASS: after `attach_chat_to_request` the lawyer sees the conversation, and the inbox page shows
  the section.
- PASS: another client cannot attach the chat.
- PASS: withdrawing the summary consent hides the conversation and withdraws the chat consent.
- PASS: lawyers cannot create `client_qa` chats.
- EXPECTED until credit is added: only the user's question is shared. The assistant reply has
  status `error`, so it is excluded.

Also click through the full wizard once by hand: tick "Share your conversation" on the last step,
send, and check that the lawyer's inbox shows it.

---

## 4. What's left (follow `docs/launch-plan.md` exactly)

1. **Phase G wrap-up:** §1 "First thing to do".
2. **Phase H, lawyer tools** (plan §H):
   - Drafting templates with jurisdiction, `.docx` export, the admin templates page and the
     disclaimer.
   - Case summariser at `/tools/summarise`. It must run text through `anonymise` before Claude
     sees it.
   - Turn on the `templates` and `summarise` flags in `src/config/nav.ts` only when they work.
3. **Phase I** (plan §I): data export and deletion, legal pages (privacy and terms, marked as
   drafts for lawyer review), admin moderation and reports, and the retention job under
   `/api/cron`. The job checks `CRON_SECRET`.
4. **Phase J** (plan §J):
   - Security headers and CSP. Remember Supabase realtime (wss) and fonts.
   - Rate limits.
   - Audit.
   - `netlify.toml`.
   - Lighthouse.
   - Remove the sample docs.
   - The final hand-over entry in `progress.md`, listing the owner-only tasks (plan §"Owner-only
     tasks") plus Anthropic credit.

One new numbered migration per phase. The next one is `0011_…`. Apply it with
`npx supabase db push --remote --yes`, then run `npm run db:types`.

---

## 5. Things that bit us before

- **Next.js 16, Cache Components:**
  - Anything that reads the session must be inside `<Suspense>`.
  - Don't call `new Date()` during prerender.
  - `notFound()` inside Suspense returns HTTP 200 with the not-found UI.
- **Supabase realtime:** you must call `supabase.realtime.setAuth(token)` before subscribing. Use
  `subscribeAsUser()` in `src/lib/supabase/realtime.ts`.
- **RLS policies:** a policy that calls a function the `authenticated` role can't execute breaks
  every read on that table. Use `security definer` helpers with `set search_path = ''`. See
  migration 0009.
- **PostgREST multi-row inserts** send `null` for missing columns instead of their defaults. Give
  every column explicitly.
- **Hydration:** don't render floats that differ between server and client. Use `.toFixed()`.
- **UI style:**
  - Square corners, mono eyebrows, 1px tile grids.
  - Colours: paper `#f6f5f1`, cobalt `#2a35ff`, lime, coral, lilac.
  - British English.
  - The app name only through `siteConfig.name`.
- **Owner's shell environment:** it has `NODE_TLS_REJECT_UNAUTHORIZED=0` set. Node prints a
  warning about it; ignore it, but don't copy it into config.
