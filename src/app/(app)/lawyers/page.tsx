import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { TileFiller, tileGridClass } from "@/components/app/tile-grid";
import { DirectoryFilters } from "@/components/directory/directory-filters";
import { LawyerCard } from "@/components/directory/lawyer-card";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { commonLanguages } from "@/lib/lawyer";
import { formatJurisdictionLabel, getCountries, getRegions, type Jurisdiction } from "@/lib/jurisdictions";
import { findLawyers } from "@/server/queries/directory";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { requireProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Find a lawyer" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function LawyersPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Clients · Directory"
        title="Find a lawyer"
        description="Every lawyer here has had their enrolment and practising documents checked by our team. Contact details are shared only once you both agree to connect."
      />
      <Suspense fallback={<DirectorySkeleton />}>
        <Directory searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function Directory({ searchParams }: { searchParams: SearchParams }) {
  const [params, profile, jurisdictions, practiceAreas] = await Promise.all([searchParams, requireProfile(), getActiveJurisdictions(), getPracticeAreas()]);

  // Only accept known ids from the URL; anything else falls back to the default.
  const requested = jurisdictions.find((j) => j.id === one(params.jurisdiction));
  const jurisdiction = requested ?? jurisdictions.find((j) => j.id === profile.defaultJurisdictionId) ?? getCountries(jurisdictions)[0];
  const area = practiceAreas.find((a) => a.id === one(params.area)) ?? null;
  const language = commonLanguages.find((l) => l === one(params.language)) ?? null;

  const lawyers = jurisdiction ? await findLawyers({ jurisdictionId: jurisdiction.id, practiceAreaId: area?.id, language }) : [];
  const country = jurisdiction?.parent_id ? jurisdictions.find((j) => j.id === jurisdiction.parent_id) : null;
  const place = formatJurisdictionLabel(jurisdictions, jurisdiction?.id ?? null) ?? "this area";

  const widen = (next: Record<string, string | null>) => {
    const search = new URLSearchParams();
    const merged = { jurisdiction: jurisdiction?.id ?? null, area: area?.id ?? null, language, ...next };
    for (const [k, v] of Object.entries(merged)) if (v) search.set(k, v);
    return `${routes.lawyers}?${search.toString()}`;
  };

  return (
    <div className="flex flex-col gap-8">
      <DirectoryFilters
        jurisdictionGroups={jurisdictionGroups(jurisdictions)}
        practiceAreas={practiceAreas.map((a) => ({ value: a.id, label: a.name }))}
        languages={commonLanguages}
        value={{ jurisdiction: jurisdiction?.id ?? "", area: area?.id ?? "", language: language ?? "" }}
      />

      <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-ink/60 uppercase" aria-live="polite">
        {lawyers.length === 0 ? "No lawyers yet" : `${lawyers.length} verified ${lawyers.length === 1 ? "lawyer" : "lawyers"}`} · {place}
        {area ? ` · ${area.name}` : ""}
        {language ? ` · ${language}` : ""}
      </p>

      {lawyers.length > 0 ? (
        <Reveal as="ul" on="mount" stagger={0.05} key={`${jurisdiction?.id}-${area?.id}-${language}`} className={tileGridClass(3)}>
          {lawyers.map((lawyer) => (
            <LawyerCard key={lawyer.id} lawyer={lawyer} scopeLabel={scopeLabel(jurisdictions, lawyer.matchJurisdictionId, jurisdiction)} />
          ))}
          <TileFiller count={lawyers.length} />
        </Reveal>
      ) : (
        <EmptyState
          title={`We're still growing in ${jurisdiction?.name ?? "this area"}.`}
          description={
            country
              ? `No verified lawyer matches these filters here yet. Lawyers who practise across ${country.name} may be able to help.`
              : "No verified lawyer matches these filters yet. Try fewer filters, or check back soon: new lawyers are verified every week."
          }
          action={
            <div className="flex flex-wrap gap-2">
              {country ? (
                <Button asChild>
                  <Link href={widen({ jurisdiction: country.id })}>Search all of {country.name}</Link>
                </Button>
              ) : null}
              {area || language ? (
                <Button asChild variant="outline">
                  <Link href={widen({ area: null, language: null })}>Clear filters</Link>
                </Button>
              ) : null}
            </div>
          }
        />
      )}
    </div>
  );
}

function jurisdictionGroups(list: Jurisdiction[]) {
  return getCountries(list).map((country) => ({
    label: country.name,
    options: [
      { value: country.id, label: country.has_regions ? `All of ${country.name}` : country.name },
      ...getRegions(list, country.id).map((r) => ({ value: r.id, label: r.name })),
    ],
  }));
}

/** Why a lawyer is in the results, when it isn't the exact place searched. */
function scopeLabel(list: Jurisdiction[], matchId: string | null, searched: Jurisdiction | undefined): string | null {
  const match = list.find((j) => j.id === matchId);
  if (!match) return null;
  if (match.level === "country") return "Nationwide";
  return match.id === searched?.id ? null : match.name;
}

function DirectorySkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Loading lawyers">
      <Skeleton className="h-16 w-full" />
      <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-56" />
        ))}
      </div>
    </div>
  );
}
