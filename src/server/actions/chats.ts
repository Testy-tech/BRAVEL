"use server";

import { refresh } from "next/cache";

import { actionError, actionSuccess, type ActionResult } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { idSchema } from "@/lib/validation/requests";
import { renameChatSchema } from "@/lib/validation/chat";
import { requireProfile } from "@/server/queries/profile";

export async function renameChat(input: unknown): Promise<ActionResult> {
  await requireProfile();
  const parsed = renameChatSchema.safeParse(input);
  if (!parsed.success) return actionError("Enter a title of up to 120 characters.");
  const supabase = await createClient();
  const { error } = await supabase.from("chats").update({ title: parsed.data.title }).eq("id", parsed.data.chatId);
  if (error) return actionError("We could not rename the chat.");
  refresh();
  return actionSuccess("Renamed.");
}

export async function deleteChat(chatId: unknown): Promise<ActionResult> {
  const profile = await requireProfile();
  const id = idSchema.safeParse(chatId);
  if (!id.success) return actionError("We could not find that chat.");
  const supabase = await createClient();
  const { data, error } = await supabase.from("chats").delete().eq("id", id.data).eq("user_id", profile.id).select("id");
  if (error) return actionError("We could not delete the chat. Please try again.");
  if (!data?.length) return actionError("We could not find your chat. It may already have been deleted.");
  return actionSuccess("Chat deleted.");
}
