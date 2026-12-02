import type { StatusTone } from "@/components/app/status-tag";
import type { Enums } from "@/types/database";

export type VerificationStatus = Enums<"verification_status">;

export const verificationStatusMeta: Record<VerificationStatus, { label: string; tone: StatusTone }> = {
  draft: { label: "Draft", tone: "paper" },
  pending: { label: "Pending review", tone: "sun" },
  verified: { label: "Verified", tone: "lime" },
  rejected: { label: "Changes needed", tone: "blush" },
  suspended: { label: "Suspended", tone: "ink" },
};

/** Public URL of an object in the public lawyer-photos bucket. */
export function lawyerPhotoUrl(path: string | null): string | null {
  if (!path) return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  return base ? `${base}/storage/v1/object/public/lawyer-photos/${path}` : null;
}

export const commonLanguages = ["English", "Yoruba", "Igbo", "Hausa", "Pidgin", "French"] as const;
