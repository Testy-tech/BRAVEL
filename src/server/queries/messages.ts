import "server-only";

import { createClient } from "@/lib/supabase/server";

export type ThreadMessage = {
  id: string;
  senderId: string;
  body: string;
  attachmentPath: string | null;
  attachmentName: string | null;
  createdAt: string;
  readAt: string | null;
};

export const messageColumns = "id, sender_id, body, attachment_path, attachment_name, created_at, read_at";

export function toThreadMessage(r: { id: string; sender_id: string; body: string; attachment_path: string | null; attachment_name: string | null; created_at: string; read_at: string | null }): ThreadMessage {
  return { id: r.id, senderId: r.sender_id, body: r.body, attachmentPath: r.attachment_path, attachmentName: r.attachment_name, createdAt: r.created_at, readAt: r.read_at };
}

/** The last 200 messages of a connection (RLS: parties only; lawyers only while consent stands). */
export async function getThread(connectionId: string): Promise<ThreadMessage[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("messages").select(messageColumns).eq("connection_id", connectionId).order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(`Could not load messages: ${error.message}`);
  return data.reverse().map(toThreadMessage);
}

export async function getUnreadMessageCount(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase.from("messages").select("id", { count: "exact", head: true }).neq("sender_id", userId).is("read_at", null);
  return count ?? 0;
}
