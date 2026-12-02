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
  for (const id of created) await admin.auth.admin.deleteUser(id);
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
