import "server-only";

export type Email = { to: string; subject: string; html: string; text: string };
export type SendResult = { status: "sent" } | { status: "skipped"; reason: string } | { status: "failed"; error: string };

/**
 * Sends one email through Resend's HTTP API. Never throws: callers log the result and carry on,
 * so a mail problem never blocks the user's action. Without RESEND_API_KEY and EMAIL_FROM the
 * email is skipped (local development, previews).
 */
export async function sendEmail(email: Email): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { status: "skipped", reason: "RESEND_API_KEY or EMAIL_FROM not set" };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [email.to], subject: email.subject, html: email.html, text: email.text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return { status: "failed", error: `Resend ${res.status}: ${(await res.text()).slice(0, 300)}` };
    return { status: "sent" };
  } catch (e) {
    return { status: "failed", error: e instanceof Error ? e.message.slice(0, 300) : "Unknown error" };
  }
}
