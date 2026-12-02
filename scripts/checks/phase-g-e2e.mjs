// Phase G: Ask (client mode), anonymisation, hand-off, sharing the conversation with consent.
import { chromium } from "playwright-core";
import { admin, makeUser, seedLawyer, cleanup, jurisdictionId, practiceAreaId } from "./lib.mjs";
const BASE = "http://localhost:3100";
const out = (n) => `/private/tmp/${n}.png`;
const results = []; const ok = (name, pass, extra = "") => { results.push(pass); console.log(pass ? "PASS" : "FAIL", name, extra); };
const lagos = await jurisdictionId("NG-LA");
const client = await makeUser("client", "Folake Adeyemi");
await admin.auth.admin.updateUserById(client.id, { password: "E2e-pass-12345" });
await admin.from("profiles").update({ default_jurisdiction_id: lagos, onboarding_completed: true }).eq("id", client.id);
const lawyer = await seedLawyer({ name: "Shared Chat Lawyer" });
const b = await chromium.launch({ executablePath: "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" });
try {
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const errs = []; p.on("pageerror", (e) => errs.push(String(e)));
  await p.goto(`${BASE}/sign-in`, { waitUntil: "networkidle" });
  await p.fill("#email", client.email); await p.fill("#password", "E2e-pass-12345"); await p.click("button[type=submit]");
  await p.waitForURL(/dashboard|onboarding/);
  console.log("  after sign-in:", p.url());

  // Landing prompt hand-off goes to Ask with the question.
  await p.goto(`${BASE}/start?role=client&q=${encodeURIComponent("Can my landlord evict me without notice?")}`, { waitUntil: "networkidle" });
  ok("signed-in landing prompt opens Ask with the question", /\/ask/.test(p.url()), p.url());
  await p.waitForSelector("article[aria-label=Answer]", { timeout: 120000 }).catch(() => {});

  // A question with personal details.
  await p.goto(`${BASE}/ask`, { waitUntil: "networkidle" });
  const question = "My name is Folake Adeyemi, I live at 12 Adeola Odeku Street. My landlord Mr Okonkwo (okonkwo@example.com, 0803 123 4567) wants me out of my flat. How much notice must he give a yearly tenant?";
  await p.fill("#ask-input", question);
  await p.keyboard.press("Enter");
  await p.waitForSelector("article[aria-label=Answer]", { timeout: 120000 });
  await p.waitForTimeout(800);
  ok("Ask chat gets its own URL", /\/ask\/[0-9a-f-]{36}$/.test(p.url()), p.url());
  const chatId = p.url().split("/").pop();
  const { data: stored } = await admin.from("chat_messages").select("role, content").eq("chat_id", chatId).eq("role", "user");
  const text = stored.map((m) => m.content).join("\n");
  ok("stored question has no email, phone, address or names", !/okonkwo@|0803|Adeola Odeku|Folake|Adeyemi|Okonkwo/i.test(text) && /\[EMAIL_1\]/.test(text) && /\[PHONE_1\]/.test(text), JSON.stringify(text.slice(0, 160)));
  const shown = await p.locator("body").innerText();
  ok("the client still sees their own words", shown.includes("Folake Adeyemi") && shown.includes("okonkwo@example.com"));
  ok("question shows the anonymisation note", /We removed personal details/i.test(shown));
  const { data: chat } = await admin.from("chats").select("mode, jurisdiction_id").eq("id", chatId).single();
  ok("client chat is client_qa in Lagos", chat.mode === "client_qa" && chat.jurisdiction_id === lagos);
  ok("answer shows the AI disclaimer", /Not legal advice/i.test(await p.locator("article[aria-label=Answer]").last().innerText()));
  const href = await p.locator("article[aria-label=Answer] a", { hasText: "Talk to a lawyer" }).last().getAttribute("href");
  ok("Talk to a lawyer carries area, jurisdiction and chat", /area=tenancy/.test(href) && href.includes(`jurisdiction=${lagos}`) && href.includes(`chat=${chatId}`), href);
  await p.screenshot({ path: out("g-ask"), fullPage: true });

  await p.goto(`${BASE}${href}`, { waitUntil: "networkidle" });
  ok("request form says the conversation can be shared at the last step", /You came here from Ask/i.test(await p.locator("body").innerText()));
  await p.screenshot({ path: out("g-request-new"), fullPage: true });
  await p.goto(`${BASE}${href}&lawyer=${lawyer.id}`, { waitUntil: "networkidle" });
  await p.fill("#summary", "My landlord has asked me to leave my yearly tenancy at short notice. I would like help understanding the notice and the available process.");
  await p.getByRole("button", { name: "Find lawyers", exact: true }).click();
  await p.getByRole("button", { name: "Continue", exact: true }).click();
  ok("chat sharing starts unticked", await p.locator("#consent-chat").getAttribute("aria-checked") === "false");
  await p.locator("#consent-summary").click();
  await p.locator("#consent-chat").click();
  await p.getByRole("button", { name: /Send to .*lawyer/ }).click();
  await p.waitForURL(/\/requests\/[0-9a-f-]{36}$/);
  const wizardRequest = p.url().split("/").pop();
  const wizardInbox = await lawyer.client.rpc("lawyer_request_inbox");
  const wizardRecipient = wizardInbox.data.find(r => r.request_id === wizardRequest);
  const wizardChat = await lawyer.client.rpc("shared_chat_for_recipient", { p_recipient_id: wizardRecipient.recipient_id });
  ok("full wizard shares conversation only after opt-in", wizardChat.data?.some(m => m.role === "user"));
  // End this independent grant before testing withdrawal on the second request below.
  const ended = await client.client.rpc("withdraw_request", { p_request_id: wizardRequest });
  if (ended.error) throw ended.error;
  await p.goto(`${BASE}/requests/new?chat=00000000-0000-0000-0000-000000000000`, { waitUntil: "networkidle" });
  ok("someone else's / unknown chat id is ignored", !/You came here from Ask/i.test(await p.locator("body").innerText()));
  ok("no page errors", errs.length === 0, errs.join(" | "));

  // Sharing, through the same RPCs the form uses.
  const { data: requestId, error: e1 } = await client.client.rpc("create_matter_request", {
    p_jurisdiction_id: lagos, p_practice_area_id: await practiceAreaId("tenancy"),
    p_summary: "A yearly tenancy where the landlord wants me out at short notice.", p_urgency: "normal", p_budget_range: "",
    p_lawyer_ids: [lawyer.id], p_wording_version: "summary-2026-12-v1",
  });
  if (e1) throw e1;
  const { data: inbox } = await lawyer.client.rpc("lawyer_request_inbox");
  const recipientId = inbox.find((r) => r.request_id === requestId).recipient_id;
  const before = await lawyer.client.rpc("shared_chat_for_recipient", { p_recipient_id: recipientId });
  ok("without the chat consent the lawyer sees no conversation", (before.data?.length ?? 0) === 0, before.error?.message);
  const att = await client.client.rpc("attach_chat_to_request", { p_request_id: requestId, p_chat_id: chatId, p_wording_version: "chat-2026-12-v1" });
  ok("client can share their own chat", !att.error, att.error?.message);
  const after = await lawyer.client.rpc("shared_chat_for_recipient", { p_recipient_id: recipientId });
  ok("lawyer sees the shared conversation, anonymised", after.data?.length >= 1 && after.data.some((m) => m.role === "user") && !after.data.some((m) => /Folake|okonkwo@/i.test(m.content)), `${after.data?.length} rows`);
  const direct = await lawyer.client.from("chat_messages").select("id").eq("chat_id", chatId);
  ok("lawyer can read the chat rows directly only while shared", (direct.data?.length ?? 0) >= 1);

  const lp = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await admin.auth.admin.updateUserById(lawyer.id, { password: "E2e-pass-12345" });
  await lp.goto(`${BASE}/sign-in`, { waitUntil: "networkidle" });
  await lp.fill("#email", lawyer.email); await lp.fill("#password", "E2e-pass-12345"); await lp.click("button[type=submit]");
  await lp.waitForURL(/dashboard|onboarding/);
  await lp.goto(`${BASE}/inbox/${recipientId}`, { waitUntil: "networkidle" });
  ok("lawyer's inbox item shows the client's questions in Ask", /client's questions in Ask/i.test(await lp.locator("body").innerText()));
  await lp.screenshot({ path: out("g-inbox-shared"), fullPage: true });

  const other = await makeUser("client", "Other Client");
  const steal = await other.client.rpc("attach_chat_to_request", { p_request_id: requestId, p_chat_id: chatId, p_wording_version: "chat-2026-12-v1" });
  ok("another client cannot attach this chat", Boolean(steal.error));

  const { data: summaryConsent } = await admin.from("consents").select("id").eq("request_id", requestId).eq("scope", "summary").is("withdrawn_at", null).single();
  const w = await client.client.rpc("withdraw_consent", { p_consent_id: summaryConsent.id });
  ok("client withdraws the summary consent", !w.error, w.error?.message);
  const gone = await lawyer.client.rpc("shared_chat_for_recipient", { p_recipient_id: recipientId });
  const gone2 = await lawyer.client.from("chat_messages").select("id").eq("chat_id", chatId);
  ok("withdrawal hides the conversation too", (gone.data?.length ?? 0) === 0 && (gone2.data?.length ?? 0) === 0);
  const { data: chatConsent } = await admin.from("consents").select("withdrawn_at").eq("request_id", requestId).eq("scope", "chat_history").single();
  ok("chat consent was withdrawn with the summary", Boolean(chatConsent?.withdrawn_at));

  const lr = await lawyer.client.from("chats").insert({ jurisdiction_id: lagos, mode: "client_qa", title: "x" });
  ok("lawyers cannot create client Q&A chats", Boolean(lr.error));
} finally {
  await b.close(); await cleanup();
}
console.log(results.every(Boolean) ? "ALL PASS" : "SOME FAILED");

if (!results.every(Boolean)) process.exitCode = 1;
