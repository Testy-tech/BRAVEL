import "server-only";

import { parseCitations, type ChatMessageView, type ChatMode } from "@/lib/chat";
import { createClient } from "@/lib/supabase/server";

export type ChatSummary = { id: string; title: string; jurisdictionId: string; updatedAt: string };

/** The signed-in user's chats for one mode, most recent first (RLS: own rows only). */
export async function getMyChats(mode: ChatMode, limit = 50): Promise<ChatSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("chats")
    .select("id, title, jurisdiction_id, updated_at")
    .eq("mode", mode)
    .order("updated_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load your chats: ${error.message}`);
  return data.map((c) => ({ id: c.id, title: c.title, jurisdictionId: c.jurisdiction_id, updatedAt: c.updated_at }));
}

export type ChatThread = { id: string; title: string; mode: ChatMode; jurisdictionId: string; messages: ChatMessageView[] };

export async function getChat(id: string): Promise<ChatThread | null> {
  const supabase = await createClient();
  const { data: chat, error } = await supabase.from("chats").select("id, title, mode, jurisdiction_id").eq("id", id).maybeSingle();
  if (error) throw new Error(`Could not load the chat: ${error.message}`);
  if (!chat) return null;
  const { data: rows, error: e2 } = await supabase
    .from("chat_messages")
    .select("id, role, content, status, citations, created_at")
    .eq("chat_id", id)
    .order("created_at", { ascending: true });
  if (e2) throw new Error(`Could not load the messages: ${e2.message}`);
  return {
    id: chat.id,
    title: chat.title,
    mode: chat.mode,
    jurisdictionId: chat.jurisdiction_id,
    messages: rows.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      status: m.status,
      citations: parseCitations(m.citations),
      createdAt: m.created_at,
    })),
  };
}
