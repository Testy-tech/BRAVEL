import type { StatusTone } from "@/components/app/status-tag";
import type { Enums } from "@/types/database";

export type RequestStatus = Enums<"request_status">;
export type RecipientStatus = Enums<"recipient_status">;
export type Urgency = Enums<"request_urgency">;
export type ConnectionStatus = Enums<"connection_status">;

export const requestStatusMeta: Record<RequestStatus, { label: string; tone: StatusTone }> = {
  open: { label: "Open", tone: "sun" },
  matched: { label: "Connected", tone: "lime" },
  closed: { label: "Closed", tone: "paper" },
  withdrawn: { label: "Withdrawn", tone: "paper" },
  expired: { label: "Expired", tone: "paper" },
};

/** Labels from the client's point of view. */
export const recipientStatusMeta: Record<RecipientStatus, { label: string; tone: StatusTone }> = {
  sent: { label: "Sent", tone: "outline" },
  viewed: { label: "Seen", tone: "lilac" },
  accepted: { label: "Accepted", tone: "lime" },
  declined: { label: "Declined", tone: "blush" },
  expired: { label: "Expired", tone: "paper" },
  withdrawn: { label: "Withdrawn", tone: "paper" },
};

/** Labels from the lawyer's point of view. */
export const inboxStatusMeta: Record<RecipientStatus, { label: string; tone: StatusTone }> = {
  sent: { label: "New", tone: "cobalt" },
  viewed: { label: "Opened", tone: "lilac" },
  accepted: { label: "Accepted", tone: "lime" },
  declined: { label: "Declined", tone: "paper" },
  expired: { label: "Expired", tone: "paper" },
  withdrawn: { label: "Withdrawn", tone: "paper" },
};

export const urgencyMeta: Record<Urgency, { label: string; hint: string }> = {
  low: { label: "Not urgent", hint: "Within a few weeks" },
  normal: { label: "Soon", hint: "Within a week or two" },
  urgent: { label: "Urgent", hint: "A deadline in the next few days" },
};

export const connectionStatusMeta: Record<ConnectionStatus, { label: string; tone: StatusTone }> = {
  active: { label: "Active", tone: "lime" },
  closed: { label: "Closed", tone: "paper" },
};

/** "41h left", "25m left" or "Expired". */
export function timeLeft(expiresAt: string, now: number): string {
  const ms = new Date(expiresAt).getTime() - now;
  if (ms <= 0) return "Expired";
  const hours = Math.floor(ms / 3_600_000);
  if (hours >= 1) return `${hours}h left`;
  return `${Math.max(1, Math.floor(ms / 60_000))}m left`;
}

/** Errors raised by our database functions carry OF4xx codes and a message written for people. */
export function rpcErrorMessage(error: { code?: string; message?: string } | null, fallback: string): string {
  if (error?.code?.startsWith("OF4") && error.message) return error.message;
  return fallback;
}
