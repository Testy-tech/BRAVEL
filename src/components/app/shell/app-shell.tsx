import { AppSidebar } from "@/components/app/shell/app-sidebar";
import { AppTopBar } from "@/components/app/shell/app-top-bar";
import type { ShellProps } from "@/components/app/shell/shell-types";
import { Skeleton } from "@/components/ui/skeleton";
import { getNavGroups, getPrimaryAction } from "@/config/nav";
import { getInitials } from "@/lib/initials";
import { roleShortLabels } from "@/lib/roles";
import { getJurisdictionLabel } from "@/server/queries/jurisdictions";
import { requireProfile } from "@/server/queries/profile";
import { getNotificationFeed } from "@/server/queries/notifications";
import { getShellSummary } from "@/server/queries/shell";

/** Sidebar + top bar. Reads the session, so render it inside <Suspense>. */
export async function AppShell() {
  const profile = await requireProfile();
  const [jurisdictionLabel, summary, feed] = await Promise.all([
    getJurisdictionLabel(profile.defaultJurisdictionId),
    getShellSummary(profile),
    getNotificationFeed(),
  ]);
  const name = profile.fullName?.trim() || profile.email;

  const props: ShellProps = {
    groups: getNavGroups(profile.role),
    user: { name, email: profile.email, roleLabel: roleShortLabels[profile.role], initials: getInitials(name) },
    summary,
    primaryAction: getPrimaryAction(profile.role),
    jurisdictionLabel,
    notifications: { userId: profile.id, ...feed },
    isAdmin: profile.role === "platform_admin",
  };

  return (
    <>
      <AppSidebar {...props} />
      <AppTopBar {...props} />
    </>
  );
}

export function AppShellSkeleton() {
  return (
    <>
      <div aria-hidden="true" className="fixed inset-y-0 left-0 z-40 hidden w-(--sidebar-w) flex-col border-r border-ink/10 bg-paper lg:flex">
        <div className="h-nav border-b border-ink/10" />
        <div className="flex flex-col gap-2 p-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
        <div className="mt-auto h-12 bg-lime/60" />
        <div className="h-nav border-t border-ink/10" />
      </div>
      <div aria-hidden="true" className="fixed top-0 right-0 left-0 z-30 h-nav border-b border-ink/10 bg-paper lg:left-(--sidebar-w)" />
    </>
  );
}
