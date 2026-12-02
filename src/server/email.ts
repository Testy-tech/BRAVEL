import "server-only";

import { routes } from "@/config/site";
import { sendEmail } from "@/lib/email/send";
import type { Rendered } from "@/lib/email/templates/layout";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSiteUrl } from "@/lib/supabase/env";

export type PreferenceKey = "email_requests" | "email_connections" | "email_verification" | "email_messages";

const defaults: Record<PreferenceKey, boolean> = {
  email_requests: true,
  email_connections: true,
  email_verification: true,
  email_messages: false,
};

export const emailLinks = () => ({ base: getSiteUrl(), settings: `${getSiteUrl()}${routes.settings}#notifications` });

type Delivery = {
  userId: string;
  /** e.g. "request.new" */
  kind: string;
  /** What this email is about (recipient id, connection id…), for "send once" and throttling. */
  refId: string;
  preference: PreferenceKey;
  /** "once": never twice for the same kind + ref. "hourly": at most once an hour per ref. */
  throttle: "once" | "hourly";
  render: () => Rendered;
};

/**
 * Sends one email if the user's preferences allow it and it hasn't gone out already.
 * Uses the service role (preferences, the email log and the user's address are server-only).
 * Never throws: failures are written to email_log.
 */
export async function deliver(d: Delivery): Promise<void> {
  try {
    const admin = createAdminClient();
    const { data: prefs } = await admin.from("notification_preferences").select(d.preference).eq("user_id", d.userId).maybeSingle();
    const allowed = prefs ? Boolean((prefs as Record<string, boolean>)[d.preference]) : defaults[d.preference];
    if (!allowed) return;

    let query = admin.from("email_log").select("id").eq("user_id", d.userId).eq("kind", d.kind).eq("ref_id", d.refId).in("status", ["sent", "skipped"]);
    if (d.throttle === "hourly") query = query.gt("created_at", new Date(Date.now() - 3_600_000).toISOString());
    const { data: already } = await query.limit(1);
    if (already?.length) return;

    const { data: user } = await admin.auth.admin.getUserById(d.userId);
    const to = user.user?.email;
    if (!to) return;

    const result = await sendEmail({ to, ...d.render() });
    await admin.from("email_log").insert({
      user_id: d.userId,
      kind: d.kind,
      ref_id: d.refId,
      status: result.status,
      error: result.status === "failed" ? result.error : result.status === "skipped" ? result.reason : null,
    });
    if (result.status === "failed") console.error(`[email] ${d.kind} for ${d.refId} failed: ${result.error}`);
  } catch (e) {
    console.error(`[email] ${d.kind} for ${d.refId} crashed:`, e instanceof Error ? e.message : e);
  }
}
