import "server-only";

import type { AppNotification } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";

export type NotificationFeed = { items: AppNotification[]; unread: number };

/** The latest notifications and the unread count for the signed-in user (RLS: own rows only). */
export async function getNotificationFeed(limit = 15): Promise<NotificationFeed> {
  const supabase = await createClient();
  const [list, unread] = await Promise.all([
    supabase.from("notifications").select("id, type, payload, read_at, created_at").order("created_at", { ascending: false }).limit(limit),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  if (list.error) return { items: [], unread: 0 };
  return {
    items: list.data.map((n) => ({
      id: n.id,
      type: n.type,
      payload: n.payload && typeof n.payload === "object" && !Array.isArray(n.payload) ? (n.payload as Record<string, unknown>) : {},
      readAt: n.read_at,
      createdAt: n.created_at,
    })),
    unread: unread.count ?? 0,
  };
}
