import Link from "next/link";

import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { SiteLogo } from "@/components/layout/site-logo";
import { UserMenu } from "@/components/layout/user-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { roleLabels } from "@/lib/roles";
import { getJurisdictionLabel } from "@/server/queries/jurisdictions";
import { requireProfile } from "@/server/queries/profile";

const navLinks = [
  { href: routes.dashboard, label: "Dashboard" },
  { href: routes.settings, label: "Settings" },
] as const;

function HeaderFrame({ children, mobileRow }: { children: React.ReactNode; mobileRow?: React.ReactNode }) {
  return (
    <header className="border-b bg-background">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-4 px-4">{children}</div>
      {mobileRow ? <div className="border-t px-4 py-2 sm:hidden">{mobileRow}</div> : null}
    </header>
  );
}

/** Reads the session, so it must be rendered inside a <Suspense> boundary. */
export async function AppHeader() {
  const profile = await requireProfile();
  const jurisdictionLabel = await getJurisdictionLabel(profile.defaultJurisdictionId);
  const name = profile.fullName ?? profile.email;

  return (
    <HeaderFrame mobileRow={<JurisdictionBadge label={jurisdictionLabel} />}>
      <SiteLogo href={routes.dashboard} className="min-w-0" />
      <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-md px-2.5 py-1.5 text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {link.label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex min-w-0 items-center gap-2">
        <JurisdictionBadge label={jurisdictionLabel} className="hidden max-w-xs sm:inline-flex" />
        <UserMenu
          name={name}
          email={profile.email}
          roleLabel={roleLabels[profile.role]}
          isAdmin={profile.role === "platform_admin"}
        />
      </div>
    </HeaderFrame>
  );
}

export function AppHeaderSkeleton() {
  return (
    <HeaderFrame>
      <SiteLogo href={routes.dashboard} className="min-w-0" />
      <div className="ml-auto flex items-center gap-2">
        <Skeleton className="hidden h-7 w-44 rounded-full sm:block" />
        <Skeleton className="size-8 rounded-full" />
      </div>
    </HeaderFrame>
  );
}
