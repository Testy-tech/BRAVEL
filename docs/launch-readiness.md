# Launch handover

The launch-plan implementation is available on local `main`. **Nothing has been pushed or
deployed. Public launch remains blocked by the owner tasks and unverified production checks below.**
Migrations 0011–0015 were applied to the linked Supabase project; this was not a local-only DB change.
The owner's account was not modified. Port 3000 remains the owner's development server.

## Available features

All navigation flags are enabled: profiles and verification, lawyer directory, consent-based
requests and connections, messaging, research, client Ask, templates, case summaries and reports.
Settings includes export and deletion. Admins have verification, library/search, templates and
moderation. Privacy and terms are explicitly drafts. No planned feature remains behind `SOON`.

Research and Ask intentionally return no sources where the library has no relevant verified
material. The two fictional sample statutes/judgments have been removed. No real legal corpus
has been ingested. Anthropic credit is still required for live answers and summaries.

## Verification

- Production build, TypeScript, ESLint, AI guardrail checks and DOCX/paragraph-reference checks pass.
- Complete DB suite after migration 0015: **161 passed, 0 failed** (B 27, C 14, D 44, E 29,
  F/G 10, H 13, I 18, J 6). Includes concurrent rate-limit and AI quota races.
- Browser checks cover Ask → consent wizard → lawyer access → withdrawal; template editing,
  saving and Word export; and actual account export/deletion with storage cleanup.
- Final local launch smoke passes public routes and metadata, headers, signed-out redirects,
  API/cron authentication, role guards, keyboard sign-up role selection and login, mobile-menu
  focus trapping/Escape/focus restoration, reduced motion and mobile layout.
- A 640 CSS-pixel viewport checks the reflow equivalent of 200% zoom at 1280px. This is an
  approximation, **not** a completed browser-zoom or VoiceOver acceptance pass.
- CSP was exercised in report-only mode and then enforced. The final browser smoke observed
  zero CSP violations. Zod uses its interpreter in the browser; production does not allow eval.
  Static CSP allows inline scripts/styles for Next's cached streaming HTML and existing styles;
  it is not a nonce-based strict CSP. Supabase HTTPS/WSS is the only extra network origin.
- Live local chat endpoint with the empty corpus returns `no_sources`, reserves exactly one
  usage turn and records `called_llm: false`; no Anthropic call is needed for this safe fallback.
- Exact configured server secret values are absent from built client JavaScript/source maps.
- Dependency audit: **0 high, 0 critical**. Two moderate findings remain in `standardwebhooks`
  and its `@stablelib/ed25519` dependency after `npm audit fix`; review upstream updates.
- Supabase security/performance advisors: all SQL warnings resolved. One Auth warning remains:
  leaked-password protection disabled. Enable it in Auth settings on a qualifying plan.

Final local Lighthouse mobile scores (production build, authenticated pages use a temporary lawyer):

| Route | Performance | Accessibility | Best practices | SEO |
|---|---:|---:|---:|---:|
| `/` | 90 | 96 | 100 | 100 |
| `/sign-in` | 100 | 100 | 100 | 100 |
| `/dashboard` | 99 | 100 | 100 | Not applicable |
| `/lawyers` | 100 | 98 | 100 | Not applicable |
| `/research` | 100 | 100 | 100 | Not applicable |

All requested thresholds pass. Authenticated pages intentionally use noindex; their raw SEO
score of 63 is outside the public-page SEO acceptance requirement. A concurrent browser-test run
produced a lower home performance score; the final run was isolated from other browser suites.

Reproduce with Node 22 and `npm install --include=dev` (the owner's shell sets NODE_ENV=production):

```sh
npm run lint
npm run typecheck
npm run check:ai
npm run check:tools
python3 scripts/checks/run_all.py
npm run build
npm start -- -p 3100
# In another terminal, run browser suites sequentially:
node scripts/checks/launch-e2e.mjs
node scripts/checks/lighthouse.mjs
```

The database/browser suites create and delete their own temporary accounts in the linked DB.
Lighthouse writes its JSON reports and summary to `/private/tmp/bravel-lighthouse-*.json`.
Never kill the owner's port 3000 server to run these checks.

## Rate limits and Auth settings

Application limits use an atomic database bucket shared across serverless instances; identifiers
are HMAC hashes, not stored email addresses. Limits fail closed if the store is unavailable:

| Operation | Limit |
|---|---|
| Sign-in | 10 attempts / 15 minutes / normalised email |
| Sign-up | 5 attempts / hour / normalised email |
| Password reset | 3 attempts / hour / normalised email |
| Authenticated protected APIs | 60 requests / minute / user |
| AI research / client Q&A / summaries | 60 / 25 / 10 reservations per user per UTC day |

Provider errors also consume a reserved turn; concurrent requests cannot exceed the quota.
Unauthenticated protected APIs reject with 401; scheduled APIs require the cron secret.

Read-only Supabase config inspection found sign-in/sign-up and token verification limits of
30 per 5 minutes/IP, refresh 150 per 5 minutes/IP, and an email resend interval of 60 seconds.
The aggregate email-send quota was unmanaged/not returned and is **not verified**. Remote Auth
minimum password length is 6; application forms enforce 8. Align remote Auth to at least 8 and
enable leaked-password protection before launch. No broad config push was used to overwrite
unrelated remote settings. [Supabase password security](https://supabase.com/docs/guides/auth/password-security)
documents the plan requirements.

## Owner tasks before public launch

1. Obtain Nigerian lawyer approval of matching, profile wording and the business model under
   the Rules of Professional Conduct, plus final privacy/terms review for NDPA 2023 and GDPR.
2. Put licensed, verified starter law into `data/raw/`, update `data/manifest.yaml`, and ingest:
   `scripts/.venv/bin/python scripts/ingest/ingest.py`. Use the Python 3.14 venv.
3. Add Anthropic credit. Then validate cited research, at least ten client answers without
   individual advice, and summary quality against real numbered judgments.
4. Create/configure Resend, verify the sending domain, configure Supabase Auth SMTP and verify
   email quotas. Set the Auth password settings above. Review/paste branded Auth templates:
   `node scripts/email/render-auth-templates.mjs` writes confirmation/reset HTML to
   `/private/tmp/bravel-auth-emails/`. It sends nothing and changes no dashboard settings.
   Templates use the supported token-hash callback, including recovery → `/update-password`.
5. Confirm the HAL Matex and Proto Mono licences permit web embedding.
6. Assign the first `platform_admin` using `scripts/admin/set_role.py` after choosing the account.
7. Complete a real keyboard-only and VoiceOver pass through sign-up/onboarding, client
   Ask → request → connect → message, and lawyer profile → verification → accept → message.
   Test actual 200% browser zoom. Automated checks above do not replace this pass.
8. Choose/purchase the domain, configure Netlify and DNS, and complete the production checks below.

## Deployment preparation

`netlify.toml` sets `.next`, `npm run build`, Node 22 and dev dependency installation.
Netlify's current Next.js adapter is automatically installed; no legacy runtime plugin is pinned.
See [Netlify Next.js support](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/).

Set these in the production environment and appropriately isolated deploy previews:

| Variable | Purpose |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY | Browser Supabase connection |
| NEXT_PUBLIC_SITE_URL | Correct HTTPS origin for canonicals, sitemap, Auth and email links |
| SUPABASE_SERVICE_ROLE_KEY | Server only |
| ANTHROPIC_API_KEY, VOYAGE_API_KEY | Server only |
| RESEND_API_KEY, EMAIL_FROM | Server only; verified sender |
| CRON_SECRET | Server only; random secret of at least 16 characters |
| CSP_REPORT_ONLY | Leave unset or 0 for enforcement |

Do not copy local `NODE_TLS_REJECT_UNAUTHORIZED=0` to Netlify. Do not set tunnel development
origins in production. Use a separate Supabase project for previews that must not modify live data.
Apply migrations and load the approved corpus before opening registration.

Supabase Auth Site URL must match the production origin. Allow its `/auth/callback` plus the
intended Netlify preview callback pattern; verify confirmation/reset in a real inbox and across
browsers. The generated email templates use SiteURL, so preview emails land on that configured
origin; use an isolated preview Auth project if testing preview-domain emails.

Scheduled Netlify functions call secret-protected routes: daily at **04:15 UTC**, retention on
**day 1 of each month at 04:30 UTC**. They fail on missing config, non-2xx responses or a 25-second
timeout. Verify execution/logs in production; monitor duration as the dataset grows.
[Netlify scheduled functions](https://docs.netlify.com/build/functions/scheduled-functions/)
run on published production deploys, not deploy previews.

After the owner deploys, record actual results in `docs/progress.md`:

- Every public page returns 200; robots, sitemap and Open Graph image work on the final domain.
- Signed-out dashboard redirects; protected APIs reject; HTTPS headers and CSP remain correct.
- Confirmation and password-reset links work with real email delivery.
- One complete client ↔ verified lawyer request, consent, accept, message and withdrawal flow works.
- Scheduled jobs run successfully; approved source links and real AI answers are checked.
- Repeat Lighthouse on the deployed site; local scores are not production measurements.

## Known limits

Regex anonymisation misses uncued names, including “Adebayo the caretaker” and “I paid Bisi”.
It is best effort, not guaranteed de-identification. Corpus coverage is currently empty.
The three Lagos drafting samples are unreviewed worksheets, not approved legal forms or validated
notice-period guidance. Summaries require original numbered paragraphs; scanned/unnumbered PDFs
are rejected. No live model-quality, real-email, VoiceOver or deployed-site result is claimed.
