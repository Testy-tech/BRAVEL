"use client";

import { BellIcon } from "@/components/app/app-icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type NotificationBellProps = { unreadCount: number; className?: string; children?: React.ReactNode };

/** Bell with an unread dot. The list itself arrives with messaging (Phase E). */
export function NotificationBell({ unreadCount, className, children }: NotificationBellProps) {
  const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications";
  return (
    <DropdownMenu>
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
          {unreadCount > 0 ? <span className="absolute top-3 right-3 size-2 rounded-full bg-coral ring-2 ring-paper" /> : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="end" className="w-80 p-0">
        <DropdownMenuLabel className="flex items-center justify-between px-4 py-3">
          <span className="font-mono text-[0.625rem] tracking-[0.12em] text-ink/60 uppercase">Notifications</span>
          {unreadCount > 0 ? <span className="bg-lime px-1.5 font-mono text-[0.625rem]">{unreadCount}</span> : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="m-0" />
        {children ?? <p className="px-4 py-8 text-center text-sm text-ink/55">You&apos;re all caught up.</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
