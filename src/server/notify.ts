import "server-only";

type VerificationOutcome = "verified" | "rejected" | "suspended";

/**
 * Notifications (in-app + email). Phase E fills these in; until then they are no-ops so
 * callers can already be wired up.
 */
export async function notifyVerificationResult(lawyerId: string, status: VerificationOutcome, reason: string | null): Promise<void> {
  void lawyerId;
  void status;
  void reason;
}
