import { SideRail } from "@/components/marketing/side-rail";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteNav } from "@/components/marketing/site-nav";
import { SmoothScroll } from "@/components/marketing/smooth-scroll";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <SmoothScroll>
      <div className="flex min-h-full flex-1 flex-col bg-paper text-ink selection:bg-lime selection:text-ink">
        <a
          href="#main"
          className="fixed top-2 left-2 z-[60] -translate-y-20 bg-ink px-3 py-2 text-sm text-paper transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <SiteNav />
        <SideRail />
        <div className="flex flex-1 flex-col pt-nav lg:pr-rail">
          <div className="mx-0 flex flex-1 flex-col border-ink/10 lg:mx-6 lg:border-x">
            <main id="main" className="flex flex-1 flex-col">
              {children}
            </main>
            <SiteFooter />
          </div>
        </div>
      </div>
    </SmoothScroll>
  );
}
