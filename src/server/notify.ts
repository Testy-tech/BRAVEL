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

/** A client sent a request to these lawyers (in-app + email in Phase E). */
export async function notifyRequestSent(requestId: string, lawyerIds: string[]): Promise<void> {
  void requestId;
  void lawyerIds;
}

/** A lawyer accepted or declined (tells the client in Phase E). */
export async function notifyRequestAnswered(recipientId: string, accepted: boolean): Promise<void> {
  void recipientId;
  void accepted;
}

/** The client confirmed a connection (tells the lawyer in Phase E). */
export async function notifyConnectionConfirmed(connectionId: string): Promise<void> {
  void connectionId;
}
