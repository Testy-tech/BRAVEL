import Link from "next/link";

import { sectionIds } from "@/components/marketing/content";
import { GeoTile, SwirlTile, AdireTile, CollageTile } from "@/components/marketing/illustrations/rail-art";
import { StripeWordmark } from "@/components/marketing/stripe-wordmark";
import { routes, siteConfig } from "@/config/site";

type FooterLink = { label: string; href: string };

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: `/#${sectionIds.features}` },
      { label: "How it works", href: `/#${sectionIds.how}` },
      { label: "Pricing", href: `/#${sectionIds.pricing}` },
      { label: "Coverage", href: `/#${sectionIds.coverage}` },
    ],
  },
  {
    title: "For clients",
    links: [
      { label: "Ask a question", href: `/#${sectionIds.ask}` },
      { label: "Find a lawyer", href: `${routes.signUp}?role=client` },
      { label: "Sign up", href: `${routes.signUp}?role=client` },
    ],
  },
  {
    title: "For lawyers",
    links: [
      { label: "Lawyer tools", href: `/#${sectionIds.lawyers}` },
      { label: "Join as a lawyer", href: `${routes.signUp}?role=lawyer` },
      { label: "Sign in", href: routes.signIn },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of service", href: routes.terms },
      { label: "Privacy policy", href: routes.privacy },
    ],
  },
];

/** Cached so the footer can be prerendered (Cache Components forbids a bare `new Date()`). */
async function getCurrentYear() {
  "use cache";
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const year = await getCurrentYear();
  return (
    <footer id="site-footer" className="border-t border-ink/10 px-4 pt-10 lg:px-8">
      <div className="relative">
        <StripeWordmark />
        <div className="pointer-events-none absolute right-3 bottom-3 flex gap-1" aria-hidden="true">
          {[GeoTile, SwirlTile, AdireTile, CollageTile].map((Tile, i) => (
            <span key={i} className="block h-8 w-12 overflow-hidden">
              <Tile className="size-full" />
            </span>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-8 bg-paper-deep px-4 py-10 sm:grid-cols-4 lg:px-6">
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="eyebrow text-ink/65">{col.title}</h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="link-underline rounded-sm text-sm text-ink/85 outline-none hover:text-ink focus-visible:ring-3 focus-visible:ring-cobalt/40"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-paper-deep px-4 pb-6 font-mono text-[0.6875rem] tracking-[0.08em] text-ink/60 uppercase lg:px-6">
        <p>
          © {year} {siteConfig.name}. All rights reserved.
        </p>
        <p>General legal information, not legal advice.</p>
      </div>
    </footer>
  );
}
