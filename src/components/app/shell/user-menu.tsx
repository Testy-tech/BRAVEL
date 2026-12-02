"use client";

import { useTransition } from "react";
import Link from "next/link";

import { SettingsIcon, SignOutIcon, LibraryIcon } from "@/components/app/app-icons";
import type { ShellUser } from "@/components/app/shell/shell-types";
import { NotificationBell, type NotificationFeedProps } from "@/components/app/shell/notification-bell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils";
import { signOut } from "@/server/actions/auth";

type UserMenuProps = { user: ShellUser; notifications: NotificationFeedProps; collapsed?: boolean; isAdmin?: boolean };

/** Bottom row of the sidebar: initials square, name, notification bell. */
export function UserMenu({ user, notifications, collapsed = false, isAdmin = false }: UserMenuProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className={cn("flex border-t border-ink/10", collapsed ? "flex-col-reverse" : "h-nav items-stretch")}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Account menu for ${user.name}`}
            className={cn(
              "group flex min-w-0 items-center gap-3 text-left outline-none transition-colors hover:bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt",
              collapsed ? "h-nav w-full justify-center" : "flex-1 pr-2",
            )}
          >
            <span className="flex size-nav shrink-0 items-center justify-center bg-ink font-mono text-[0.6875rem] tracking-[0.06em] text-paper">
              {user.initials}
            </span>
            {collapsed ? null : (
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm text-ink">{user.name}</span>
                <span className="truncate font-mono text-[0.5625rem] tracking-[0.1em] text-ink/50 uppercase">{user.roleLabel}</span>
              </span>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-64">
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="truncate font-medium text-ink">{user.name}</span>
            <span className="truncate text-xs font-normal text-ink/60">{user.email}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link href={routes.settings}>
              <SettingsIcon />
              Settings
            </Link>
          </DropdownMenuItem>
          {isAdmin ? (
            <DropdownMenuItem asChild>
              <Link href={routes.adminLibrary}>
                <LibraryIcon />
                Admin library
              </Link>
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            disabled={isPending}
            onSelect={() => {
              startTransition(async () => {
                await signOut();
              });
            }}
          >
            <SignOutIcon />
            {isPending ? "Signing out…" : "Sign out"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <NotificationBell feed={notifications} className={collapsed ? "h-nav w-full border-b border-ink/10" : "w-nav border-l border-ink/10"} />
    </div>
  );
}
