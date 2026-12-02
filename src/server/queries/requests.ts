import "server-only";

import type { ConnectionStatus, RecipientStatus, RequestStatus, Urgency } from "@/lib/requests";
import { createClient } from "@/lib/supabase/server";

export type LawyerCard = { id: string; name: string; headline: string | null; photoPath: string | null; officeCity: string | null };

async function lawyerCards(ids: string[]): Promise<Map<string, LawyerCard>> {
  const map = new Map<string, LawyerCard>();
  if (ids.length === 0) return map;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("lawyer_cards", { p_ids: [...new Set(ids)] });
  if (error) throw new Error(`Could not load lawyers: ${error.message}`);
  for (const row of data) {
    map.set(row.id, { id: row.id, name: row.full_name ?? "Lawyer", headline: row.headline, photoPath: row.photo_path, officeCity: row.office_city });
  }
  return map;
}

// ---------------------------------------------------------------------------
// Client side
// ---------------------------------------------------------------------------

export type Recipient = {
  id: string;
  lawyerId: string;
  status: RecipientStatus;
  sentAt: string;
  respondedAt: string | null;
  declineReason: string | null;
  lawyer: LawyerCard | null;
  summaryConsentId: string | null;
};

export type ClientRequest = {
  id: string;
  jurisdictionId: string;
  practiceAreaId: string;
  summary: string;
  urgency: Urgency;
  budgetRange: string | null;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  recipients: Recipient[];
  connectionId: string | null;
};

const requestColumns =
  "id, jurisdiction_id, practice_area_id, summary, urgency, budget_range, status, created_at, updated_at, expires_at, request_recipients(id, lawyer_id, status, created_at, responded_at, decline_reason), consents(id, lawyer_id, scope, withdrawn_at), connections(id)";

type RequestRow = {
  id: string;
  jurisdiction_id: string;
  practice_area_id: string;
  summary: string;
  urgency: Urgency;
  budget_range: string | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
  expires_at: string;
  request_recipients: { id: string; lawyer_id: string; status: RecipientStatus; created_at: string; responded_at: string | null; decline_reason: string | null }[];
  consents: { id: string; lawyer_id: string; scope: string; withdrawn_at: string | null }[];
  connections: { id: string }[];
};

function toClientRequest(row: RequestRow, cards: Map<string, LawyerCard>): ClientRequest {
  return {
    id: row.id,
    jurisdictionId: row.jurisdiction_id,
    practiceAreaId: row.practice_area_id,
    summary: row.summary,
    urgency: row.urgency,
    budgetRange: row.budget_range,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    expiresAt: row.expires_at,
    connectionId: row.connections[0]?.id ?? null,
    recipients: row.request_recipients
      .toSorted((a, b) => a.created_at.localeCompare(b.created_at))
      .map((r) => ({
        id: r.id,
        lawyerId: r.lawyer_id,
        status: r.status,
        sentAt: r.created_at,
        respondedAt: r.responded_at,
        declineReason: r.decline_reason,
        lawyer: cards.get(r.lawyer_id) ?? null,
        summaryConsentId: row.consents.find((c) => c.lawyer_id === r.lawyer_id && c.scope === "summary" && !c.withdrawn_at)?.id ?? null,
      })),
  };
}

/** The signed-in client's requests, newest first (RLS limits rows to their own). */
export async function getMyRequests(): Promise<ClientRequest[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("matter_requests").select(requestColumns).order("created_at", { ascending: false }).returns<RequestRow[]>();
  if (error) throw new Error(`Could not load your requests: ${error.message}`);
  const cards = await lawyerCards(data.flatMap((r) => r.request_recipients.map((x) => x.lawyer_id)));
  return data.map((row) => toClientRequest(row, cards));
}

export async function getMyRequest(id: string): Promise<ClientRequest | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("matter_requests").select(requestColumns).eq("id", id).returns<RequestRow[]>().maybeSingle();
  if (error) throw new Error(`Could not load the request: ${error.message}`);
  if (!data) return null;
  const cards = await lawyerCards(data.request_recipients.map((x) => x.lawyer_id));
  return toClientRequest(data, cards);
}

// ---------------------------------------------------------------------------
// Lawyer side
// ---------------------------------------------------------------------------

export type InboxItem = {
  recipientId: string;
  requestId: string;
  status: RecipientStatus;
  jurisdictionId: string;
  practiceAreaId: string;
  urgency: Urgency;
  summary: string;
  budgetRange: string | null;
  sentAt: string;
  expiresAt: string;
  viewedAt: string | null;
  respondedAt: string | null;
  declineReason: string | null;
  requestStatus: RequestStatus;
  connectionId: string | null;
};

/** The lawyer's inbox. Contains no client-identifying data by design (see lawyer_request_inbox). */
export async function getInbox(): Promise<InboxItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("lawyer_request_inbox");
  if (error) throw new Error(`Could not load your inbox: ${error.message}`);
  return data.map((r) => ({
    recipientId: r.recipient_id,
    requestId: r.request_id,
    status: r.status,
    jurisdictionId: r.jurisdiction_id,
    practiceAreaId: r.practice_area_id,
    urgency: r.urgency,
    summary: r.summary,
    budgetRange: r.budget_range,
    sentAt: r.sent_at,
    expiresAt: r.expires_at,
    viewedAt: r.viewed_at,
    respondedAt: r.responded_at,
    declineReason: r.decline_reason,
    requestStatus: r.request_status,
    connectionId: r.connection_id,
  }));
}

// ---------------------------------------------------------------------------
// Both sides
// ---------------------------------------------------------------------------

export type ConnectionSummary = {
  id: string;
  status: ConnectionStatus;
  createdAt: string;
  closedAt: string | null;
  requestId: string;
  jurisdictionId: string;
  practiceAreaId: string;
  summary: string;
  otherPartyId: string;
  /** Null when a client has withdrawn consent (lawyer view). */
  otherPartyName: string | null;
  otherPartyRole: "client" | "lawyer";
  otherPartyPhotoPath: string | null;
};

export async function getMyConnections(): Promise<ConnectionSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_connections");
  if (error) throw new Error(`Could not load your connections: ${error.message}`);
  return data.map((c) => ({
    id: c.id,
    status: c.status,
    createdAt: c.created_at,
    closedAt: c.closed_at,
    requestId: c.request_id,
    jurisdictionId: c.jurisdiction_id,
    practiceAreaId: c.practice_area_id,
    summary: c.summary,
    otherPartyId: c.other_party_id,
    otherPartyName: c.other_party_name,
    otherPartyRole: c.other_party_role === "lawyer" ? "lawyer" : "client",
    otherPartyPhotoPath: c.other_party_photo_path,
  }));
}

export type ConnectionContacts = { name: string | null; email: string | null; phone: string | null; firmName: string | null; officeCity: string | null };

/** Contact details: only returned for an active connection with consent (see connection_contacts). */
export async function getConnectionContacts(connectionId: string): Promise<ConnectionContacts | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("connection_contacts", { p_connection_id: connectionId });
  if (error) throw new Error(`Could not load contact details: ${error.message}`);
  const row = data[0];
  return row ? { name: row.full_name, email: row.email, phone: row.phone, firmName: row.firm_name, officeCity: row.office_city } : null;
}

/** The client's active contact consent for a connection (so it can be withdrawn). */
export async function getContactConsentId(requestId: string, lawyerId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("consents")
    .select("id")
    .eq("request_id", requestId)
    .eq("lawyer_id", lawyerId)
    .eq("scope", "contact_details")
    .is("withdrawn_at", null)
    .maybeSingle();
  return data?.id ?? null;
}
