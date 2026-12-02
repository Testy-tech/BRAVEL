"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { getNotificationFeed, type NotificationFeed } from "@/server/queries/notifications";
import { requireProfile } from "@/server/queries/profile";

export async function loadNotifications(): Promise<NotificationFeed> {
  await requireProfile();
  return getNotificationFeed();
}

const idsSchema = z.array(z.uuid()).max(100).optional();

/** Marks the given notifications (or all of them) as read. */
export async function markNotificationsRead(ids?: unknown): Promise<{ ok: boolean }> {
  await requireProfile();
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_notifications_read", parsed.data ? { p_ids: parsed.data } : {});
  return { ok: !error };
}
