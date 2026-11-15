import Link from "next/link";

import { SiteLogo } from "@/components/layout/site-logo";
import { Button } from "@/components/ui/button";
import { routes, siteConfig } from "@/config/site";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4">
          <SiteLogo />
          <Button variant="ghost" asChild>
            <Link href={routes.signIn}>Sign in</Link>
          </Button>
        </div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted-foreground">
          <p>{siteConfig.name}</p>
          <nav aria-label="Legal" className="flex gap-4">
            <Link href={routes.terms} className="hover:text-foreground hover:underline">
              Terms
            </Link>
            <Link href={routes.privacy} className="hover:text-foreground hover:underline">
              Privacy
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
