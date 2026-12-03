import "server-only";
import { createHmac } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
/** Fail closed if the shared store is unavailable. Never persist raw account identifiers. */
export async function takeRateLimit(scope: string, identifier: string, limit: number, seconds: number): Promise<boolean> {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return false;
  const key = `${scope}:${createHmac("sha256",secret).update(identifier.trim().toLowerCase()).digest("hex")}`;
  try { const { data,error } = await createAdminClient().rpc("take_rate_limit",{p_key:key,p_limit:limit,p_seconds:seconds}); return !error && data === true; }
  catch { return false; }
}
