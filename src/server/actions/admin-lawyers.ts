"use server";

import { refresh } from "next/cache";
import { after } from "next/server";

import { actionError, actionSuccess, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { adminVerificationSchema } from "@/lib/validation/lawyer";
import { notifyVerificationResult } from "@/server/notify";
import { requirePlatformAdmin } from "@/server/queries/profile";

export async function setLawyerVerification(input: unknown): Promise<ActionResult> {
  await requirePlatformAdmin();
  const parsed = adminVerificationSchema.safeParse(input);
  if (!parsed.success) return actionError(parsed.error.issues[0]?.message ?? "Check the form.");
  const { lawyerId, status, reason } = parsed.data;

  const supabase = await createClient();
  // The function checks is_platform_admin() itself and writes the audit log.
  const { error } = await supabase.rpc("admin_set_verification", {
    p_lawyer_id: lawyerId,
    p_status: status,
    p_reason: reason ?? undefined,
  });
  if (error) return actionError(error.message || "Could not update verification.");

  after(() => notifyVerificationResult(lawyerId, status, reason ?? null));
  refresh();
  const done = { verified: "Lawyer verified.", rejected: "Sent back for changes.", suspended: "Lawyer suspended." } as const;
  return actionSuccess(done[status]);
}
