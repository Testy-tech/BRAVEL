// Shared helpers for the database rule checks. Run from the repo root:
//   node scripts/checks/phase-b.mjs
// Uses the service role to create temporary users, signs in as them with the anon key,
// and deletes them at the end. Never prints secrets.
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/\s+#.*$/, "").trim().replace(/^"|"$/g, "");
    }
  }
}
loadEnv();

export const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !serviceKey) throw new Error("Missing Supabase env vars (.env.local or .env).");

const opts = { auth: { autoRefreshToken: false, persistSession: false } };
export const admin = createClient(url, serviceKey, opts);

const created = [];
const PASSWORD = `Check-${Math.random().toString(36).slice(2)}-Aa1!`;

/** Creates a confirmed, onboarded user and returns a client signed in as them. */
export async function makeUser(role, name = `Check ${role}`) {
  const email = `check-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { role: role === "platform_admin" ? "client" : role, full_name: name },
  });
  if (error) throw error;
  const id = data.user.id;
  created.push(id);
  const { data: lagos } = await admin.from("jurisdictions").select("id").eq("code", "NG-LA").single();
  await admin.from("profiles").update({ default_jurisdiction_id: lagos.id, onboarding_completed: true, ...(role === "platform_admin" ? { role } : {}) }).eq("id", id);
  const client = createClient(url, anonKey, opts);
  const { error: signInError } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (signInError) throw signInError;
  return { id, email, client };
}

export async function cleanup() {
  for (const id of created) {
    // These IDs were created by this process. Remove their connection markers too.
    await admin.from("connections").delete().or(`client_id.eq.${id},lawyer_id.eq.${id}`);
    const result = await admin.auth.admin.deleteUser(id);
    if (result.error && result.error.status !== 404) console.error("Temporary user cleanup failed.");
  }
}

let passed = 0;
let failed = 0;
export async function check(name, fn) {
  try {
    const ok = await fn();
    if (ok === false) throw new Error("returned false");
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (e) {
    failed += 1;
    console.log(`  ✗ ${name}: ${e.message ?? e}`);
  }
}

export function summary(label) {
  console.log(`\n${label}: ${passed} passed, ${failed} failed`);
  if (failed) process.exitCode = 1;
  return { passed, failed };
}

export const expectError = (res, code) => {
  if (!res.error) throw new Error("expected an error, got success");
  if (code && res.error.code !== code) throw new Error(`expected ${code}, got ${res.error.code}: ${res.error.message}`);
  return true;
};
export const expectOk = (res) => {
  if (res.error) throw new Error(`${res.error.code}: ${res.error.message}`);
  return true;
};

const ids = new Map();
async function idFor(table, column, value) {
  const key = `${table}:${value}`;
  if (!ids.has(key)) {
    const { data, error } = await admin.from(table).select("id").eq(column, value).single();
    if (error) throw new Error(`${table} ${value}: ${error.message}`);
    ids.set(key, data.id);
  }
  return ids.get(key);
}
export const jurisdictionId = (code) => idFor("jurisdictions", "code", code);
export const practiceAreaId = (slug) => idFor("practice_areas", "slug", slug);

/**
 * Creates a lawyer with a complete profile, written with the service role (a privileged
 * context, so the verification guard lets the status be set directly).
 */
export async function seedLawyer({ name, jurisdictions = ["NG-LA"], areas = ["tenancy"], languages = ["English"], accepting = true, status = "verified", extra = {} }) {
  const user = await makeUser("lawyer", name);
  const { error } = await admin.from("lawyer_profiles").insert({
    id: user.id,
    headline: `${name}, test lawyer`,
    enrolment_number: `SCN-T-${user.id.slice(0, 8)}`,
    year_of_call: 2012,
    phone: "+234 800 000 0000",
    contact_email: `private-${user.id.slice(0, 8)}@example.com`,
    languages,
    accepting_clients: accepting,
    ...extra,
  });
  if (error) throw error;
  for (const code of jurisdictions) await admin.from("lawyer_jurisdictions").insert({ lawyer_id: user.id, jurisdiction_id: await jurisdictionId(code) });
  for (const slug of areas) await admin.from("lawyer_practice_areas").insert({ lawyer_id: user.id, practice_area_id: await practiceAreaId(slug) });
  if (status !== "draft") {
    const verified = status === "verified";
    const { error: e2 } = await admin.from("lawyer_profiles").update({
      verification_status: status,
      verified_at: verified ? new Date().toISOString() : null,
      verification_expires_at: verified ? new Date(Date.now() + 365 * 864e5).toISOString() : null,
    }).eq("id", user.id);
    if (e2) throw e2;
  }
  const { data } = await admin.from("lawyer_profiles").select("verification_status").eq("id", user.id).single();
  if (data.verification_status !== status) throw new Error(`seedLawyer: wanted ${status}, got ${data.verification_status}`);
  return user;
}

/** Client sends a request to the lawyer, the lawyer accepts, the client confirms. Returns ids. */
export async function connectPair(client, lawyer, { summary = "A tenancy matter about a quit notice and unpaid repairs." } = {}) {
  const { data: requestId, error } = await client.client.rpc("create_matter_request", {
    p_jurisdiction_id: await jurisdictionId("NG-LA"),
    p_practice_area_id: await practiceAreaId("tenancy"),
    p_summary: summary,
    p_urgency: "normal",
    p_budget_range: "",
    p_lawyer_ids: [lawyer.id],
    p_wording_version: "summary-check",
  });
  if (error) throw error;
  const { data: inbox } = await lawyer.client.rpc("lawyer_request_inbox");
  const recipientId = inbox.find((r) => r.request_id === requestId).recipient_id;
  const accepted = await lawyer.client.rpc("respond_to_request", { p_recipient_id: recipientId, p_accept: true });
  if (accepted.error) throw accepted.error;
  const { data: connectionId, error: e2 } = await client.client.rpc("confirm_connection", { p_recipient_id: recipientId, p_wording_version: "contact-check" });
  if (e2) throw e2;
  return { requestId, recipientId, connectionId };
}
