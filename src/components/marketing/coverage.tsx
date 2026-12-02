import Link from "next/link";
import { Suspense } from "react";

import { CoverageBadge } from "@/components/jurisdiction/coverage-badge";
import { sectionIds } from "@/components/marketing/content";
import { JurisdictionScene } from "@/components/marketing/illustrations/feature-scenes";
import { Reveal } from "@/components/motion/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { getCountries, getRegions } from "@/lib/jurisdictions";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";

/** Where the platform works today, read live from the jurisdictions table. */
export function Coverage() {
  return (
    <section id={sectionIds.coverage} aria-labelledby="coverage-title" className="border-t border-ink/10 px-4 pt-4 pb-24 lg:px-8">
      <p className="eyebrow">[07] Coverage</p>
      <div className="mt-10 grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="aspect-square overflow-hidden lg:aspect-[4/3.4]">
          <JurisdictionScene className="size-full" />
        </div>
        <Reveal className="flex flex-col">
          <h2 id="coverage-title" className="text-[clamp(2rem,3.6vw,3.25rem)] leading-[1.02] tracking-[-0.04em] text-ink">
            Lagos first. More of Nigeria next.
          </h2>
          <p className="mt-4 max-w-md text-ink/75">
            Everything runs on the jurisdiction you choose. We are starting with Lagos State and federal Nigerian law, and
            adding regions as the library grows.
          </p>
          {/* The wrapper hydrates with Reveal, so the animation never touches streamed HTML that
              React has not hydrated yet (that caused a style mismatch). */}
          <div>
            <Suspense fallback={<CoverageSkeleton />}>
              <CoverageList />
            </Suspense>
          </div>
          <Link
            href={routes.signUp}
            className="mt-8 inline-flex h-11 w-fit items-center bg-ink px-6 text-sm text-paper outline-none transition-colors hover:bg-cobalt focus-visible:bg-cobalt"
          >
            Choose your jurisdiction
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

async function CoverageList() {
  let jurisdictions;
  try {
    jurisdictions = await getActiveJurisdictions();
  } catch {
    return null;
  }
  const countries = getCountries(jurisdictions);
  return (
    <div className="mt-8 flex flex-col gap-6">
      {countries.map((country) => {
        const regions = getRegions(jurisdictions, country.id);
        return (
          <div key={country.id}>
            <div className="flex items-center justify-between border-b border-ink/15 pb-2">
              <h3 className="text-lg tracking-[-0.02em] text-ink">{country.name}</h3>
              {regions.length === 0 ? <CoverageBadge coverage={country.coverage} /> : null}
            </div>
            {regions.length > 0 ? (
              <ul className="divide-y divide-ink/10">
                {regions.map((region) => (
                  <li key={region.id} className="flex items-center justify-between py-2 text-sm text-ink/80">
                    {region.name}
                    <CoverageBadge coverage={region.coverage} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function CoverageSkeleton() {
  return (
    <div className="mt-8 flex flex-col gap-2" aria-busy="true" aria-label="Loading coverage">
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-8 w-full" />
      ))}
    </div>
  );
}
