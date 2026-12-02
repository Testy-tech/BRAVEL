import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { emailTemplates } from "@/lib/email/templates";
import { formatDate } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { deliver, emailLinks } from "@/server/email";

function authorised(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || secret.length < 16) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(header);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/**
 * Daily housekeeping, called by the scheduler with `Authorization: Bearer $CRON_SECRET`:
 * expire stale requests (pg_cron also does this hourly), email lawyers whose requests expired,
 * and warn lawyers 30 days before their verification expires.
 */
export async function POST(request: Request) {
  if (!authorised(request)) return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  const admin = createAdminClient();
  const links = emailLinks();
  const since = new Date(Date.now() - 48 * 3_600_000).toISOString();

  await admin.rpc("expire_requests");

  const { data: expired } = await admin
    .from("request_recipients")
    .select("id, lawyer_id, viewed_at, matter_requests!inner(expires_at, practice_areas(name))")
    .eq("status", "expired")
    .is("responded_at", null)
    .gt("matter_requests.expires_at", since);
  for (const r of expired ?? []) {
    const req = r.matter_requests as unknown as { practice_areas: { name: string } | null };
    await deliver({
      userId: r.lawyer_id,
      kind: "request.expired",
      refId: r.id,
      preference: "email_requests",
      throttle: "once",
      render: () => emailTemplates.requestExpired(links, { practiceArea: req.practice_areas?.name ?? "Legal" }),
    });
  }

  const in29 = new Date(Date.now() + 29 * 86_400_000).toISOString();
  const in31 = new Date(Date.now() + 31 * 86_400_000).toISOString();
  const { data: expiring } = await admin
    .from("lawyer_profiles")
    .select("id, verification_expires_at")
    .eq("verification_status", "verified")
    .gte("verification_expires_at", in29)
    .lt("verification_expires_at", in31);
  for (const l of expiring ?? []) {
    const date = formatDate(l.verification_expires_at);
    await deliver({
      userId: l.id,
      kind: "verification.expiring",
      refId: `${l.id}:${l.verification_expires_at}`,
      preference: "email_verification",
      throttle: "once",
      render: () => emailTemplates.verificationExpiring(links, { date }),
    });
  }

  return NextResponse.json({ expiredEmails: expired?.length ?? 0, expiringWarnings: expiring?.length ?? 0 });
}
