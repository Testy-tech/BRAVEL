"use server";

import { z } from "zod";
import { after } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { sendMessageSchema } from "@/lib/validation/messages";
import { notifyNewMessage } from "@/server/notify";
import { messageColumns, toThreadMessage, type ThreadMessage } from "@/server/queries/messages";
import { requireProfile } from "@/server/queries/profile";

export type SendMessageResult = { status: "success"; message: ThreadMessage } | { status: "error"; message: string };

export async function sendMessage(input: unknown): Promise<SendMessageResult> {
  const profile = await requireProfile();
  const parsed = sendMessageSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message ?? "Check your message." };
  const v = parsed.data;

  const supabase = await createClient();
  if (v.attachmentPath) {
    // The file must already be in storage (uploaded by this user under this connection).
    const folder = v.attachmentPath.split("/").slice(0, -1).join("/");
    const file = v.attachmentPath.split("/").at(-1) ?? "";
    const { data: listed } = await supabase.storage.from("message-attachments").list(folder, { search: file, limit: 1 });
    if (!listed?.some((o) => o.name === file)) return { status: "error", message: "The attachment didn't upload. Please try again." };
  }

  // RLS checks the sender, the connection's state and consent.
  const { data, error } = await supabase
    .from("messages")
    .insert({ connection_id: v.connectionId, sender_id: profile.id, body: v.body.trim(), attachment_path: v.attachmentPath ?? null, attachment_name: v.attachmentName ?? null })
    .select(messageColumns)
    .single();
  if (error || !data) return { status: "error", message: "This conversation is closed, or the message couldn't be sent." };

  after(() => notifyNewMessage(v.connectionId, profile.id));
  return { status: "success", message: toThreadMessage(data) };
}

export async function markThreadRead(connectionId: string): Promise<void> {
  await requireProfile();
  if (!z.uuid().safeParse(connectionId).success) return;
  const supabase = await createClient();
  await supabase.rpc("mark_messages_read", { p_connection_id: connectionId });
}

/** A 60-second download link for an attachment the caller may read (storage policies decide). */
export async function getAttachmentUrl(path: string): Promise<{ url: string } | { error: string }> {
  await requireProfile();
  if (!z.string().regex(/^[0-9a-f-]{36}\/[\w.-]{1,200}$/i).safeParse(path).success) return { error: "Invalid file." };
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("message-attachments").createSignedUrl(path, 60, { download: true });
  if (error || !data) return { error: "This file is no longer available." };
  return { url: data.signedUrl };
}
