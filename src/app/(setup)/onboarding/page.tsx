import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AuthCardSkeleton } from "@/components/auth/auth-card-skeleton";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { routes } from "@/config/site";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { requireProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Choose your jurisdiction" };

/** Country preselected when the user has not chosen a jurisdiction yet. */
const DEFAULT_COUNTRY_CODE = "NG";

export default function OnboardingPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton />}>
      <OnboardingContent />
    </Suspense>
  );
}

async function OnboardingContent() {
  const profile = await requireProfile();
  if (profile.onboardingCompleted) redirect(routes.dashboard);

  const jurisdictions = await getActiveJurisdictions();
  const defaultCountryId =
    jurisdictions.find((j) => j.code === DEFAULT_COUNTRY_CODE && j.level === "country")?.id ?? null;

  return (
    <Card>
      <CardHeader>
        <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-ink/55">LAST STEP</p>
        <CardTitle>
          <h1>Which law should we apply?</h1>
        </CardTitle>
        <CardDescription>
          We use your jurisdiction for research, templates and answers. You can change it later in
          Settings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <OnboardingForm
          jurisdictions={jurisdictions}
          initialJurisdictionId={profile.defaultJurisdictionId}
          defaultCountryId={defaultCountryId}
        />
      </CardContent>
    </Card>
  );
}
