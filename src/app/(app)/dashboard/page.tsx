import type { Metadata } from "next";
import { Suspense } from "react";

import { HomePrompt } from "@/components/app/home/home-prompt";
import { DashboardPanels } from "@/components/app/home/dashboard-panels";
import { MoreWays, type MoreWay } from "@/components/app/home/more-ways";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AskScene,
  ConsentScene,
  DraftScene,
  FindLawyerScene,
  ResearchScene,
} from "@/components/marketing/illustrations/feature-scenes";
import { features } from "@/config/nav";
import { routes } from "@/config/site";
import { getDashboard } from "@/server/queries/dashboard";
import { getJurisdictionLabel } from "@/server/queries/jurisdictions";
import { requireProfile, type CurrentProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Home" };

export default function DashboardPage() {
  return (
    <div>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}

function homeCopy(profile: CurrentProfile) {
  if (profile.role === "client") {
    return {
      headline: ["What legal question", "can we help with today?"] as [string, string],
      placeholder: "Describe your situation in your own words. We answer from the law itself.",
      suggestions: [
        "Can my landlord evict me without notice?",
        "How much rent can be asked in advance?",
        "Do I need a written tenancy agreement?",
        "Who inherits if there is no will?",
        "My employer hasn't paid my salary",
      ],
      target: routes.ask,
      soon: !features.ask,
      heading: `More ways to use Ofin`,
      ways: [
        { title: "Ask in plain language", href: routes.ask, art: <AskScene className="size-full" />, soon: !features.ask },
        { title: "Find a verified lawyer", href: routes.lawyers, art: <FindLawyerScene className="size-full" />, soon: !features.directory },
        { title: "Track your requests", href: routes.requests, art: <ConsentScene className="size-full" />, soon: !features.requests },
      ] satisfies MoreWay[],
    };
  }
  if (profile.role === "platform_admin") {
    return {
      headline: ["What needs", "reviewing today?"] as [string, string],
      placeholder: "Test a research question against the library…",
      suggestions: ["Notice to quit periods", "Recovery of premises", "Land Use Act consent"],
      target: routes.research,
      soon: !features.research,
      heading: "Administration",
      ways: [
        { title: "Verify lawyers", href: routes.adminLawyers, art: <FindLawyerScene className="size-full" />, soon: !features.lawyerProfiles },
        { title: "Legal library", href: routes.adminLibrary, art: <ResearchScene className="size-full" /> },
        { title: "Search test", href: routes.adminSearch, art: <AskScene className="size-full" /> },
      ] satisfies MoreWay[],
    };
  }
  return {
    headline: ["What would you like", "to research today?"] as [string, string],
    placeholder: "Ask a legal question. Answers cite the statutes and judgments they come from.",
    suggestions: [
      "Notice periods for a yearly tenant",
      "Recovery of premises procedure",
      "Governor's consent under the Land Use Act",
      "Limits on rent paid in advance",
      "Adverse possession and title",
    ],
    target: routes.research,
    soon: !features.research,
    heading: "More ways to use Ofin",
    ways: [
      { title: "Draft from a template", href: routes.templates, art: <DraftScene className="size-full" />, soon: !features.templates },
      { title: "Summarise a judgment", href: routes.summarise, art: <ResearchScene className="size-full" />, soon: !features.summarise },
      { title: "Get verified", href: routes.profile, art: <FindLawyerScene className="size-full" />, soon: !features.lawyerProfiles },
    ] satisfies MoreWay[],
  };
}

async function DashboardContent() {
  const profile = await requireProfile();
  const [jurisdictionLabel, data] = await Promise.all([getJurisdictionLabel(profile.defaultJurisdictionId), getDashboard(profile)]);
  const firstName = profile.fullName?.trim().split(/\s+/)[0] ?? null;
  const copy = homeCopy(profile);

  return (
    <>
      <HomePrompt
        greetingName={firstName}
        headline={copy.headline}
        placeholder={copy.placeholder}
        suggestions={copy.suggestions}
        target={copy.target}
        soon={copy.soon}
        jurisdictionLabel={jurisdictionLabel}
      />
      <DashboardPanels data={data} />
      <MoreWays heading={copy.heading} items={copy.ways} />
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto flex max-w-[46rem] flex-col items-center gap-4 border-x border-ink/10 px-6 pt-20 pb-12">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-12 w-4/5" />
      <Skeleton className="h-12 w-3/5" />
      <Skeleton className="mt-8 h-36 w-full" />
    </div>
  );
}
