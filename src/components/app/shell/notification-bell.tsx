"use client";

import { useCallback, useEffect, useId, useState } from "react";
import Link from "next/link";

import { BellIcon } from "@/components/app/app-icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  describeNotification,
  type AppNotification,
} from "@/lib/notifications";
import { subscribeAsUser } from "@/lib/supabase/realtime";
import { cn } from "@/lib/utils";
import {
  loadNotifications,
  markNotificationsRead,
} from "@/server/actions/notifications";

export type NotificationFeedProps = {
  userId: string;
  items: AppNotification[];
  unread: number;
};

type NotificationBellProps = {
  feed: NotificationFeedProps;
  className?: string;
  side?: "top" | "bottom";
};

function ago(iso: string, now: number): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

/** Bell with a live unread count. Opening it marks what's shown as read. */
export function NotificationBell({
  feed,
  className,
  side = "top",
}: NotificationBellProps) {
  const [items, setItems] = useState(feed.items);
  const [unread, setUnread] = useState(feed.unread);
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(0);
  const channelId = useId();

  const refresh = useCallback(async () => {
    const next = await loadNotifications();
    setItems(next.items);
    setUnread(next.unread);
  }, []);

  // Live updates: any change to this user's notifications reloads the feed.
  useEffect(() => {
    return subscribeAsUser((supabase) =>
      supabase
        .channel(`notifications:${feed.userId}:${channelId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${feed.userId}`,
          },
          () => {
            void refresh();
          },
        ),
    );
  }, [feed.userId, channelId, refresh]);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setNow(Date.now());
      const ids = items.filter((n) => !n.readAt).map((n) => n.id);
      if (ids.length > 0) {
        setUnread((u) => Math.max(0, u - ids.length));
        void markNotificationsRead(ids);
      }
    } else {
      // Fade the "unread" markers once the list has been seen.
      setItems((prev) =>
        prev.map((n) =>
          n.readAt ? n : { ...n, readAt: new Date().toISOString() },
        ),
      );
    }
  }

  const label =
    unread > 0 ? `Notifications, ${unread} unread` : "Notifications";

  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className={cn(
            "relative flex shrink-0 items-center justify-center text-ink/70 outline-none transition-colors hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt",
            className,
          )}
        >
          <BellIcon className="size-[1.125rem]" />
          {unread > 0 ? (
            <span className="absolute top-2.5 right-2.5 flex h-4 min-w-4 items-center justify-center bg-coral px-1 font-mono text-[0.5625rem] leading-none text-ink">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={side}
        align="end"
        className="w-[min(22rem,calc(100vw-2rem))] p-0"
      >
        <DropdownMenuLabel className="flex items-center justify-between px-4 py-3">
          <span className="font-mono text-[0.625rem] tracking-[0.12em] text-ink/60 uppercase">
            Notifications
          </span>
          {unread > 0 ? (
            <span className="bg-lime px-1.5 font-mono text-[0.625rem]">
              {unread}
            </span>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="m-0" />
        {items.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink/55">
            You&apos;re all caught up.
          </p>
        ) : (
          <div className="max-h-[24rem] overflow-y-auto" data-lenis-prevent>
            {items.map((n) => {
              const { title, href } = describeNotification(n);
              return (
                <DropdownMenuItem
                  key={n.id}
                  asChild
                  className="rounded-none p-0"
                >
                  <Link
                    href={href}
                    className="flex items-start gap-3 border-b border-ink/10 px-4 py-3 last:border-b-0"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-1.5 size-2 shrink-0",
                        n.readAt ? "bg-transparent" : "bg-cobalt",
                      )}
                    />
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span
                        className={cn(
                          "text-sm",
                          n.readAt ? "text-ink/70" : "text-ink",
                        )}
                      >
                        {title}
                        {n.readAt ? null : (
                          <span className="sr-only"> (unread)</span>
                        )}
                      </span>
                      {now ? (
                        <span className="font-mono text-[0.625rem] tracking-[0.06em] text-ink/45 uppercase">
                          {ago(n.createdAt, now)}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
