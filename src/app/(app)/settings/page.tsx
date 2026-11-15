import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { JurisdictionForm } from "@/components/settings/jurisdiction-form";
import { ProfileForm } from "@/components/settings/profile-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { roleLabels } from "@/lib/roles";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { requireProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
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
    <>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Profile</h2>
          </CardTitle>
          <CardDescription>Your name as shown across the platform.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            fullName={profile.fullName ?? ""}
            email={profile.email}
            roleLabel={roleLabels[profile.role]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Jurisdiction</h2>
          </CardTitle>
          <CardDescription>
            The law we apply to research, templates and answers by default.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <JurisdictionForm
            jurisdictions={jurisdictions}
            currentJurisdictionId={profile.defaultJurisdictionId}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Account</h2>
          </CardTitle>
          <CardDescription>
            To change your password we will email you a secure reset link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" asChild>
            <Link href={routes.forgotPassword}>Change password</Link>
          </Button>
        </CardContent>
      </Card>
    </>
  );
}

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading settings">
      <Skeleton className="h-72 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  );
}
