import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { VerificationStatus } from "@/lib/lawyer";
import { getUnreadMessageCount } from "@/server/queries/messages";
import type { CurrentProfile } from "@/server/queries/profile";
import { getInbox, getMyConnections, getMyRequests, type ClientRequest, type InboxItem } from "@/server/queries/requests";

export type ClientDashboard = { kind: "client"; openRequests: number; activeConnections: number; unread: number; recent: ClientRequest[] };
export type LawyerDashboard = {
  kind: "lawyer";
  verification: VerificationStatus | null;
  newRequests: number;
  activeClients: number;
  unread: number;
  inbox: InboxItem[];
};
export type AdminDashboard = {
  kind: "admin";
  pending: number;
  documents: number;
  runs: { id: string; startedAt: string; status: string; documents: number; chunks: number }[];
  actions: { id: string; action: string; target: string; createdAt: string }[];
};
export type DashboardData = ClientDashboard | LawyerDashboard | AdminDashboard;

export async function getDashboard(profile: CurrentProfile): Promise<DashboardData> {
  const supabase = await createClient();

  if (profile.role === "platform_admin") {
    const [pending, documents, runs, actions] = await Promise.all([
      supabase.from("lawyer_profiles").select("id", { count: "exact", head: true }).eq("verification_status", "pending"),
      supabase.from("legal_documents").select("id", { count: "exact", head: true }),
      supabase.from("ingestion_runs").select("id, started_at, status, documents_processed, chunks_written").order("started_at", { ascending: false }).limit(4),
      supabase.from("admin_actions").select("id, action, target_table, created_at").order("created_at", { ascending: false }).limit(5),
    ]);
    return {
      kind: "admin",
      pending: pending.count ?? 0,
      documents: documents.count ?? 0,
      runs: (runs.data ?? []).map((r) => ({ id: r.id, startedAt: r.started_at, status: r.status, documents: r.documents_processed, chunks: r.chunks_written })),
      actions: (actions.data ?? []).map((a) => ({ id: a.id, action: a.action, target: a.target_table, createdAt: a.created_at })),
    };
  }

  if (profile.role === "client") {
    const [requests, connections, unread] = await Promise.all([getMyRequests(), getMyConnections(), getUnreadMessageCount(profile.id)]);
    return {
      kind: "client",
      openRequests: requests.filter((r) => r.status === "open").length,
      activeConnections: connections.filter((c) => c.status === "active").length,
      unread,
      recent: requests.slice(0, 4),
    };
  }

  const [lp, unread] = await Promise.all([
    supabase.from("lawyer_profiles").select("verification_status").eq("id", profile.id).maybeSingle(),
    getUnreadMessageCount(profile.id),
  ]);
  const verification = lp.data?.verification_status ?? null;
  if (verification !== "verified") {
    return { kind: "lawyer", verification, newRequests: 0, activeClients: 0, unread, inbox: [] };
  }
  const [inbox, connections] = await Promise.all([getInbox(), getMyConnections()]);
  return {
    kind: "lawyer",
    verification,
    newRequests: inbox.filter((i) => i.status === "sent").length,
    activeClients: connections.filter((c) => c.status === "active").length,
    unread,
    inbox: inbox.filter((i) => i.status === "sent" || i.status === "viewed").slice(0, 4),
  };
}
