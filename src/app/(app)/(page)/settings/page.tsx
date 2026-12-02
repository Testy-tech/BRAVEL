import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { Section } from "@/components/app/section";
import { Reveal } from "@/components/motion/reveal";
import { JurisdictionForm } from "@/components/settings/jurisdiction-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { roleLabels } from "@/lib/roles";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { requireProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeader eyebrow="Account" title="Settings" description="Your details, the law we apply, and how you sign in." />
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}

async function SettingsContent() {
  const profile = await requireProfile();
  const jurisdictions = await getActiveJurisdictions();

  return (
    <Reveal on="mount" className="flex flex-col gap-14">
      <Section index={1} label="Profile" title="Your name" description="Shown across the platform.">
        <div className="max-w-xl">
          <ProfileForm fullName={profile.fullName ?? ""} email={profile.email} roleLabel={roleLabels[profile.role]} />
        </div>
      </Section>

      <Section index={2} label="Jurisdiction" title="The law we apply" description="Used by default for research, templates and answers.">
        <div className="max-w-xl">
          <JurisdictionForm jurisdictions={jurisdictions} currentJurisdictionId={profile.defaultJurisdictionId} />
        </div>
      </Section>

      <Section index={3} label="Account" title="Password" description="We will email you a secure link to set a new password.">
        <Button variant="outline" asChild>
          <Link href={routes.forgotPassword}>Change password</Link>
        </Button>
      </Section>
    </Reveal>
  );
}

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy="true" aria-label="Loading settings">
      <Skeleton className="h-56 w-full max-w-xl" />
      <Skeleton className="h-48 w-full max-w-xl" />
      <Skeleton className="h-24 w-full max-w-xl" />
    </div>
  );
}
