import "server-only";

import { emailTemplates } from "@/lib/email/templates";
import { urgencyMeta } from "@/lib/requests";
import { createAdminClient } from "@/lib/supabase/admin";
import { deliver, emailLinks } from "@/server/email";

/**
 * Email notifications. In-app notifications are written by database triggers (0006); these
 * functions add the matching emails after an action has committed. They never throw.
 */

type VerificationOutcome = "verified" | "rejected" | "suspended";

export async function notifyVerificationResult(lawyerId: string, status: VerificationOutcome, reason: string | null): Promise<void> {
  const links = emailLinks();
  await deliver({
    userId: lawyerId,
    kind: `verification.${status}`,
    refId: `${lawyerId}:${new Date().toISOString().slice(0, 10)}`,
    preference: "email_verification",
    throttle: "once",
    render: () =>
      status === "verified"
        ? emailTemplates.verificationApproved(links)
        : status === "rejected"
          ? emailTemplates.verificationRejected(links, { reason })
          : emailTemplates.verificationSuspended(links, { reason }),
  });
}

/** A client sent a request to these lawyers. */
export async function notifyRequestSent(requestId: string, lawyerIds: string[]): Promise<void> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("request_recipients")
    .select("id, lawyer_id, matter_requests!inner(urgency, practice_areas(name))")
    .eq("request_id", requestId)
    .in("lawyer_id", lawyerIds);
  const links = emailLinks();
  await Promise.all(
    (data ?? []).map((r) => {
      const req = r.matter_requests as unknown as { urgency: keyof typeof urgencyMeta; practice_areas: { name: string } | null };
      return deliver({
        userId: r.lawyer_id,
        kind: "request.new",
        refId: r.id,
        preference: "email_requests",
        throttle: "once",
        render: () => emailTemplates.requestNew(links, { practiceArea: req.practice_areas?.name ?? "Legal", urgency: urgencyMeta[req.urgency].label, recipientId: r.id }),
      });
    }),
  );
}

/** A lawyer accepted or declined: tell the client. */
export async function notifyRequestAnswered(recipientId: string, accepted: boolean): Promise<void> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("request_recipients")
    .select("lawyer_id, request_id, matter_requests!inner(client_id), profiles:lawyer_id(full_name)")
    .eq("id", recipientId)
    .maybeSingle();
  if (!data) return;
  const clientId = (data.matter_requests as unknown as { client_id: string }).client_id;
  const lawyerName = (data.profiles as unknown as { full_name: string | null } | null)?.full_name ?? "A lawyer";
  const links = emailLinks();
  await deliver({
    userId: clientId,
    kind: accepted ? "request.accepted" : "request.declined",
    refId: recipientId,
    preference: "email_requests",
    throttle: "once",
    render: () =>
      accepted
        ? emailTemplates.lawyerAccepted(links, { lawyerName, requestId: data.request_id })
        : emailTemplates.lawyerDeclined(links, { lawyerName, requestId: data.request_id }),
  });
}

/** The client confirmed: tell both sides. */
export async function notifyConnectionConfirmed(connectionId: string): Promise<void> {
  const admin = createAdminClient();
  const { data: c } = await admin.from("connections").select("client_id, lawyer_id").eq("id", connectionId).maybeSingle();
  if (!c?.client_id || !c.lawyer_id) return;
  const { data: people } = await admin.from("profiles").select("id, full_name").in("id", [c.client_id, c.lawyer_id]);
  const nameOf = (id: string) => people?.find((p) => p.id === id)?.full_name ?? "your contact";
  const links = emailLinks();
  await Promise.all(
    [
      { userId: c.lawyer_id, other: nameOf(c.client_id) },
      { userId: c.client_id, other: nameOf(c.lawyer_id) },
    ].map(({ userId, other }) =>
      deliver({
        userId,
        kind: "connection.confirmed",
        refId: connectionId,
        preference: "email_connections",
        throttle: "once",
        render: () => emailTemplates.connectionConfirmed(links, { otherName: other, connectionId }),
      }),
    ),
  );
}

/** A new message: at most one email an hour per connection, only if the user opted in. */
export async function notifyNewMessage(connectionId: string, senderId: string): Promise<void> {
  const admin = createAdminClient();
  const { data: c } = await admin.from("connections").select("client_id, lawyer_id").eq("id", connectionId).maybeSingle();
  if (!c?.client_id || !c.lawyer_id) return;
  const recipient = senderId === c.client_id ? c.lawyer_id : c.client_id;
  const { data: sender } = await admin.from("profiles").select("full_name").eq("id", senderId).maybeSingle();
  const links = emailLinks();
  await deliver({
    userId: recipient,
    kind: "message.new",
    refId: connectionId,
    preference: "email_messages",
    throttle: "hourly",
    render: () => emailTemplates.newMessage(links, { senderName: sender?.full_name ?? "Your contact", connectionId }),
  });
}
