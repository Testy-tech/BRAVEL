// Phase E: messaging, notifications and preferences.
import { admin, check, cleanup, connectPair, expectError, expectOk, makeUser, seedLawyer, summary } from "./lib.mjs";

console.log("Phase E checks: messaging and notifications");
try {
  const client = await makeUser("client", "Bisi Clientname");
  const lawyer = await seedLawyer({ name: "Message Lawyer" });
  const outsider = await seedLawyer({ name: "Outside Lawyer" });
  const otherClient = await makeUser("client", "Other Client");

  // Notifications before connecting must not name the client.
  const pre = await client.client.rpc("create_matter_request", {
    p_jurisdiction_id: (await admin.from("jurisdictions").select("id").eq("code", "NG-LA").single()).data.id,
    p_practice_area_id: (await admin.from("practice_areas").select("id").eq("slug", "tenancy").single()).data.id,
    p_summary: "A first request used only to test the new-request notification payload.",
    p_urgency: "low", p_budget_range: "", p_lawyer_ids: [lawyer.id], p_wording_version: "summary-check",
  });
  await check("a new request notifies the lawyer", async () => (await lawyer.client.from("notifications").select("type").eq("type", "request.new")).data.length === 1);
  await check("the new-request notification does not name the client", async () => {
    const { data } = await lawyer.client.from("notifications").select("payload");
    const text = JSON.stringify(data);
    return !text.includes("Bisi") && !text.includes(client.id) && !text.includes(client.email);
  });
  await client.client.rpc("withdraw_request", { p_request_id: pre.data });

  const { connectionId } = await connectPair(client, lawyer);
  await check("accepting notifies the client", async () => (await client.client.from("notifications").select("type").eq("type", "request.accepted")).data.length === 1);
  await check("confirming notifies the lawyer", async () => (await lawyer.client.from("notifications").select("type").eq("type", "connection.confirmed")).data.length === 1);

  const send = (who, body, extra = {}) => who.client.from("messages").insert({ connection_id: connectionId, sender_id: who.id, body, ...extra }).select("id").single();
  await check("the client can send a message", async () => expectOk(await send(client, "Hello, here are the dates.")));
  await check("the lawyer can reply", async () => expectOk(await send(lawyer, "Thanks, I'll review them.")));
  await check("nobody can send as someone else", async () => expectError(await client.client.from("messages").insert({ connection_id: connectionId, sender_id: lawyer.id, body: "forged" })));
  await check("an outsider cannot send", async () => expectError(await send(outsider, "hi")));
  await check("an outsider cannot read", async () => (await outsider.client.from("messages").select("id").eq("connection_id", connectionId)).data.length === 0);
  await check("another client cannot read", async () => (await otherClient.client.from("messages").select("id").eq("connection_id", connectionId)).data.length === 0);
  await check("empty messages are refused", async () => expectError(await send(client, "   ")));
  await check("messages cannot be edited", async () => {
    await client.client.from("messages").update({ body: "edited" }).eq("connection_id", connectionId);
    return (await admin.from("messages").select("body").eq("connection_id", connectionId).eq("body", "edited")).data.length === 0;
  });
  await check("messages cannot be marked read directly", async () => {
    await lawyer.client.from("messages").update({ read_at: new Date().toISOString() }).eq("connection_id", connectionId);
    return (await admin.from("messages").select("id").eq("connection_id", connectionId).not("read_at", "is", null)).data.length === 0;
  });
  await check("new messages collapse into one notification per connection", async () => {
    await send(client, "One more thing.");
    const { data } = await lawyer.client.from("notifications").select("payload").eq("type", "message.new");
    return data.length === 1 && data[0].payload.count === 2;
  });
  await check("mark_messages_read marks only the other party's messages", async () => {
    const { data } = await lawyer.client.rpc("mark_messages_read", { p_connection_id: connectionId });
    const { data: rows } = await admin.from("messages").select("sender_id, read_at").eq("connection_id", connectionId);
    return data === 2 && rows.filter((r) => r.read_at).every((r) => r.sender_id === client.id);
  });
  await check("notifications can be marked read by their owner only", async () => {
    await outsider.client.rpc("mark_notifications_read", { p_ids: null });
    const before = (await lawyer.client.from("notifications").select("id").is("read_at", null)).data.length;
    await lawyer.client.rpc("mark_notifications_read", { p_ids: null });
    const after = (await lawyer.client.from("notifications").select("id").is("read_at", null)).data.length;
    return before > 0 && after === 0;
  });
  await check("users cannot create notifications", async () => expectError(await client.client.from("notifications").insert({ user_id: client.id, type: "fake" })));

  // Attachments.
  const blob = new Blob(["%PDF-1.4 att"], { type: "application/pdf" });
  const path = `${connectionId}/check-${Date.now()}.pdf`;
  await check("a party can upload an attachment", async () => expectOk(await client.client.storage.from("message-attachments").upload(path, blob, { contentType: "application/pdf" })));
  await check("an outsider cannot upload to the connection", async () => expectError(await outsider.client.storage.from("message-attachments").upload(`${connectionId}/x.pdf`, blob, { contentType: "application/pdf" })));
  await check("the other party can download it", async () => expectOk(await lawyer.client.storage.from("message-attachments").createSignedUrl(path, 60)));
  await check("an outsider cannot download it", async () => Boolean((await outsider.client.storage.from("message-attachments").createSignedUrl(path, 60)).error));
  await check("an attachment must sit under its connection", async () => expectError(await send(client, "file", { attachment_path: `${crypto.randomUUID()}/x.pdf` })));
  await check("a message can carry an attachment", async () => expectOk(await send(client, "", { attachment_path: path, attachment_name: "dates.pdf" })));

  // Preferences.
  await check("users manage only their own preferences", async () => {
    await expectOk(await client.client.from("notification_preferences").insert({ user_id: client.id, email_messages: true }));
    return Boolean((await client.client.from("notification_preferences").insert({ user_id: lawyer.id })).error);
  });
  await check("the email log is hidden from users", async () => {
    const r = await client.client.from("email_log").select("id");
    return Boolean(r.error) || r.data.length === 0;
  });

  // Withdrawal cuts the lawyer off from the thread.
  const { data: consent } = await client.client.from("consents").select("id").eq("scope", "contact_details").is("withdrawn_at", null).single();
  await client.client.rpc("withdraw_consent", { p_consent_id: consent.id });
  await check("after withdrawal the lawyer can no longer read the thread", async () => (await lawyer.client.from("messages").select("id").eq("connection_id", connectionId)).data.length === 0);
  await check("after withdrawal nobody can send", async () => expectError(await send(client, "still there?")));
  await check("the client keeps their history", async () => (await client.client.from("messages").select("id").eq("connection_id", connectionId)).data.length === 4);
  await check("after withdrawal the lawyer cannot download attachments", async () => Boolean((await lawyer.client.storage.from("message-attachments").createSignedUrl(path, 60)).error));

  await admin.storage.from("message-attachments").remove([path]);
} finally {
  await cleanup();
}
summary("Phase E");
