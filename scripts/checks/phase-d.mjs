// Phase D: requests, consent and connections.
import { admin, check, cleanup, expectError, expectOk, jurisdictionId, makeUser, practiceAreaId, seedLawyer, summary } from "./lib.mjs";

const WORDING = "summary-v1";
const CONTACT = "contact-v1";
const SUMMARY = "My landlord served a quit notice after I complained about repairs. Is the notice valid? ZZ-SECRET-SUMMARY";

console.log("Phase D checks: requests, consent and connections");
try {
  const client = await makeUser("client", "Zainab Clientname");
  const otherClient = await makeUser("client", "Other Client");
  const a = await seedLawyer({ name: "Lawyer A" });
  const b = await seedLawyer({ name: "Lawyer B" });
  const c = await seedLawyer({ name: "Lawyer C" });
  const d = await seedLawyer({ name: "Lawyer D" });
  const unverified = await seedLawyer({ name: "Lawyer Pending", status: "pending" });
  const LA = await jurisdictionId("NG-LA");
  const tenancy = await practiceAreaId("tenancy");
  const create = (who, lawyers, extra = {}) =>
    who.client.rpc("create_matter_request", {
      p_jurisdiction_id: LA, p_practice_area_id: tenancy, p_summary: SUMMARY, p_urgency: "normal",
      p_budget_range: "", p_lawyer_ids: lawyers.map((l) => l.id), p_wording_version: WORDING, ...extra,
    });

  await check("a lawyer cannot create a request", async () => expectError(await create(a, [b]), "OF403"));
  await check("more than three lawyers is refused", async () => expectError(await create(client, [a, b, c, d]), "OF422"));
  await check("an unverified lawyer cannot be picked", async () => expectError(await create(client, [unverified]), "OF422"));
  await check("a request with no consent wording is refused", async () => expectError(await create(client, [a], { p_wording_version: "" }), "OF422"));
  await check("clients cannot insert requests directly", async () => expectError(await client.client.from("matter_requests").insert({ client_id: client.id, jurisdiction_id: LA, practice_area_id: tenancy, summary: SUMMARY })));

  const created = await create(client, [a, b]);
  const requestId = created.data;
  await check("a client can create and send a request", () => expectOk(created));
  await check("each send writes a summary consent with its wording version", async () => {
    const { data } = await client.client.from("consents").select("scope, wording_version").eq("request_id", requestId);
    return data.length === 2 && data.every((r) => r.scope === "summary" && r.wording_version === WORDING);
  });

  // What can a lawyer see before connecting? Try every table and function.
  const leak = (value) => {
    const text = JSON.stringify(value ?? "");
    return text.includes(client.id) || text.includes("Zainab") || text.includes(client.email);
  };
  for (const table of ["matter_requests", "consents", "connections", "profiles"]) {
    await check(`lawyer sees nothing identifying in ${table}`, async () => {
      const { data } = await a.client.from(table).select("*");
      return !leak(data);
    });
  }
  await check("lawyer sees only own recipient rows, without client ids", async () => {
    const { data } = await a.client.from("request_recipients").select("*");
    return (data ?? []).length === 0 && !leak(data);
  });
  const inbox = (who) => who.client.rpc("lawyer_request_inbox");
  await check("the inbox shows the request summary", async () => (await inbox(a)).data.some((r) => r.summary.includes("ZZ-SECRET-SUMMARY")));
  await check("the inbox has no client-identifying field", async () => !leak((await inbox(a)).data));
  await check("lawyer D (not picked) sees nothing", async () => (await inbox(d)).data.length === 0);
  await check("my_connections is empty before connecting", async () => (await a.client.rpc("my_connections")).data.length === 0);
  await check("lawyer_cards gives clients the picked lawyers' names", async () => (await client.client.rpc("lawyer_cards", { p_ids: [a.id, b.id] })).data.length === 2);

  const recA = (await inbox(a)).data[0].recipient_id;
  await check("opening marks a request viewed", async () => {
    await a.client.rpc("mark_request_viewed", { p_recipient_id: recA });
    return (await inbox(a)).data[0].status === "viewed";
  });
  await check("another lawyer cannot answer for A", async () => expectError(await b.client.rpc("respond_to_request", { p_recipient_id: recA, p_accept: true }), "OF404"));
  await check("the client cannot confirm before the lawyer accepts", async () => expectError(await client.client.rpc("confirm_connection", { p_recipient_id: recA, p_wording_version: CONTACT }), "OF409"));
  await check("a lawyer can accept", async () => expectOk(await a.client.rpc("respond_to_request", { p_recipient_id: recA, p_accept: true })));
  await check("answering twice is refused", async () => expectError(await a.client.rpc("respond_to_request", { p_recipient_id: recA, p_accept: false }), "OF409"));
  await check("accepting still reveals nothing about the client", async () => !leak((await inbox(a)).data) && (await a.client.rpc("my_connections")).data.length === 0);
  await check("another client cannot confirm", async () => expectError(await otherClient.client.rpc("confirm_connection", { p_recipient_id: recA, p_wording_version: CONTACT }), "OF404"));

  const conn = await client.client.rpc("confirm_connection", { p_recipient_id: recA, p_wording_version: CONTACT });
  await check("the client confirms the connection", () => expectOk(conn));
  const connectionId = conn.data;
  await check("confirming writes a contact_details consent", async () => (await client.client.from("consents").select("id").eq("request_id", requestId).eq("scope", "contact_details")).data.length === 1);
  await check("other lawyers are released and lose the request", async () => (await inbox(b)).data.length === 0);
  await check("the lawyer now sees the client's contacts", async () => {
    const { data } = await a.client.rpc("connection_contacts", { p_connection_id: connectionId });
    return data.length === 1 && data[0].email === client.email && data[0].full_name === "Zainab Clientname";
  });
  await check("the client sees the lawyer's contacts", async () => {
    const { data } = await client.client.rpc("connection_contacts", { p_connection_id: connectionId });
    return data.length === 1 && data[0].phone === "+234 800 000 0000";
  });
  await check("an outsider gets no contacts", async () => (await d.client.rpc("connection_contacts", { p_connection_id: connectionId })).data.length === 0);

  await check("consents cannot be deleted", async () => {
    await admin.from("consents").delete().eq("request_id", requestId);
    return (await admin.from("consents").select("id").eq("request_id", requestId)).data.length === 3;
  });
  await check("consents cannot be rewritten", async () => expectError(await admin.from("consents").update({ wording_version: "forged" }).eq("request_id", requestId), "OF403"));

  const { data: contactConsent } = await client.client.from("consents").select("id").eq("request_id", requestId).eq("scope", "contact_details").single();
  await check("withdrawing contact consent works", async () => expectOk(await client.client.rpc("withdraw_consent", { p_consent_id: contactConsent.id })));
  await check("the lawyer loses contact details immediately", async () => (await a.client.rpc("connection_contacts", { p_connection_id: connectionId })).data.length === 0);
  await check("the lawyer no longer sees the client's name", async () => (await a.client.rpc("my_connections")).data.every((r) => r.other_party_name === null));
  await check("a withdrawn consent cannot be withdrawn again or reset", async () => expectError(await admin.from("consents").update({ withdrawn_at: null }).eq("id", contactConsent.id), "OF409"));

  // Withdrawing a summary consent / a whole request.
  const second = (await create(client, [c, d])).data;
  const recC = (await inbox(c)).data.find((r) => r.request_id === second).recipient_id;
  const { data: cConsent } = await client.client.from("consents").select("id").eq("request_id", second).eq("lawyer_id", c.id).single();
  await client.client.rpc("withdraw_consent", { p_consent_id: cConsent.id });
  await check("withdrawing summary consent removes the request from that lawyer at once", async () => !(await inbox(c)).data.some((r) => r.request_id === second));
  await check("and that lawyer can no longer answer it", async () => expectError(await c.client.rpc("respond_to_request", { p_recipient_id: recC, p_accept: true }), "OF404"));
  await check("sending to more lawyers keeps the three-at-a-time limit", async () => expectError(await client.client.rpc("send_request", { p_request_id: second, p_lawyer_ids: [a.id, b.id, c.id], p_wording_version: WORDING })));
  await check("withdrawing a request removes it from every lawyer", async () => {
    await client.client.rpc("withdraw_request", { p_request_id: second });
    return !(await inbox(d)).data.some((r) => r.request_id === second);
  });

  // Expiry, run by hand.
  const third = (await create(client, [b])).data;
  await admin.from("matter_requests").update({ expires_at: new Date(Date.now() - 60_000).toISOString() }).eq("id", third);
  await check("expired requests cannot be answered", async () => expectError(await b.client.rpc("respond_to_request", { p_recipient_id: (await inbox(b)).data.find((r) => r.request_id === third).recipient_id, p_accept: true }), "OF409"));
  await check("authenticated users cannot run the expiry job", async () => expectError(await client.client.rpc("expire_requests")));
  await check("the expiry job marks requests and recipients expired", async () => {
    await expectOk(await admin.rpc("expire_requests"));
    const { data: r } = await admin.from("matter_requests").select("status").eq("id", third).single();
    const { data: rr } = await admin.from("request_recipients").select("status").eq("request_id", third);
    return r.status === "expired" && rr.every((x) => x.status === "expired");
  });
  // Rate limit: 5 per 24 hours (three created above).
  await create(client, [a]);
  await create(client, [a]);
  await check("the sixth request in 24 hours is refused", async () => expectError(await create(client, [a]), "OF429"));
} finally {
  await cleanup();
}
summary("Phase D");
