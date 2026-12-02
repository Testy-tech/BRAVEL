import type { Metadata } from "next";
import { Suspense } from "react";

import { AppShell, AppShellSkeleton } from "@/components/app/shell/app-shell";
import { sidebarBootScript } from "@/components/app/shell/sidebar-boot";
import { SmoothScroll } from "@/components/motion/smooth-scroll";

/** The signed-in app is private: keep it out of search results. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <SmoothScroll>
      <script dangerouslySetInnerHTML={{ __html: sidebarBootScript }} />
      <div className="flex min-h-full flex-1 flex-col bg-paper text-ink selection:bg-lime selection:text-ink">
        <a
          href="#main"
          className="fixed top-2 left-2 z-[60] -translate-y-20 bg-ink px-3 py-2 text-sm text-paper transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <Suspense fallback={<AppShellSkeleton />}>
          <AppShell />
        </Suspense>
        <div className="flex flex-1 flex-col pt-nav transition-[padding] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] lg:pl-(--sidebar-w)">
          <main id="main" className="mx-auto flex w-full max-w-[84rem] flex-1 flex-col px-4 pt-8 pb-20 has-[[data-bleed]]:max-w-none has-[[data-bleed]]:p-0 sm:px-6 lg:px-10 lg:pt-10">
            {children}
          </main>
        </div>
      </div>
    </SmoothScroll>
  );
}
