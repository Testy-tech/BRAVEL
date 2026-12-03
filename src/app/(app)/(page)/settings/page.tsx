import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { Section } from "@/components/app/section";
import { Reveal } from "@/components/motion/reveal";
import { EmailPreferencesForm, type PreferenceRow } from "@/components/settings/email-preferences";
import { JurisdictionForm } from "@/components/settings/jurisdiction-form";
import { DataControls } from "@/components/settings/data-controls";
import { ProfileForm } from "@/components/settings/profile-form";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { roleLabels } from "@/lib/roles";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getEmailPreferences } from "@/server/queries/preferences";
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
  const [jurisdictions, preferences] = await Promise.all([getActiveJurisdictions(), getEmailPreferences()]);
  const isLawyer = profile.role === "lawyer" || profile.role === "firm_admin";
  const rows: PreferenceRow[] = [
    isLawyer
      ? { key: "email_requests", label: "Requests", hint: "New client requests and requests that expire." }
      : { key: "email_requests", label: "Requests", hint: "When a lawyer accepts or declines your request." },
    { key: "email_connections", label: "Connections", hint: isLawyer ? "When a client confirms a connection." : "When you're connected with a lawyer." },
    ...(isLawyer ? [{ key: "email_verification", label: "Verification", hint: "Decisions on your verification, and a reminder before it expires." } satisfies PreferenceRow] : []),
    { key: "email_messages", label: "New messages", hint: "At most one email per conversation each hour." },
  ];

  return (
    <Reveal on="mount" className="flex flex-col gap-14">
      {profile.isBlocked ? <p role="status" className="border border-ink/20 bg-sun p-4">Your account is restricted. You can still export your data or complete account deletion below.</p> : null}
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

      {profile.role === "platform_admin" ? null : (
        <Section index={3} label="Notifications" title="Email" description="Choose what we email you about. You'll always see updates in the app.">
          <div className="max-w-xl">
            <EmailPreferencesForm rows={rows} initial={preferences} />
          </div>
        </Section>
      )}

      <Section index={4} label="Your data" title="Your account, your choice"><DataControls email={profile.email} /></Section>

      <Section index={5} label="Account" title="Password" description="We will email you a secure link to set a new password.">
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
