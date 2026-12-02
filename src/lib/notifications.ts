import { routes } from "@/config/site";

export type AppNotification = {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
};

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);

/** Turns a stored notification into a line of copy and a link. Unknown types fall back safely. */
export function describeNotification(n: AppNotification): { title: string; href: string } {
  const p = n.payload;
  const area = str(p.practice_area);
  switch (n.type) {
    case "request.new":
      return { title: `New request${area ? ` in ${area}` : ""}`, href: str(p.recipient_id) ? `${routes.inbox}/${String(p.recipient_id)}` : routes.inbox };
    case "request.expired":
      return { title: `A request${area ? ` in ${area}` : ""} expired`, href: routes.inbox };
    case "request.accepted":
      return { title: `${str(p.lawyer_name) ?? "A lawyer"} accepted your request`, href: str(p.request_id) ? `${routes.requests}/${String(p.request_id)}` : routes.requests };
    case "request.declined":
      return { title: `${str(p.lawyer_name) ?? "A lawyer"} declined your request`, href: str(p.request_id) ? `${routes.requests}/${String(p.request_id)}` : routes.requests };
    case "connection.confirmed":
      return { title: `${str(p.client_name) ?? "A client"} confirmed the connection`, href: str(p.connection_id) ? `${routes.connections}/${String(p.connection_id)}` : routes.connections };
    case "message.new": {
      const count = typeof p.count === "number" ? p.count : 1;
      const who = str(p.sender_name) ?? "Someone";
      return { title: count > 1 ? `${count} new messages from ${who}` : `New message from ${who}`, href: str(p.connection_id) ? `${routes.connections}/${String(p.connection_id)}` : routes.connections };
    }
    case "verification.verified":
      return { title: "You're verified. Clients can now find you.", href: routes.profile };
    case "verification.rejected":
      return { title: "Your verification needs changes", href: routes.profile };
    case "verification.suspended":
      return { title: "Your profile was suspended", href: routes.profile };
    default:
      return { title: "Update", href: routes.dashboard };
  }
}
