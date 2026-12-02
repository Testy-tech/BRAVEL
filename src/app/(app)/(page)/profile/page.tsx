import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { StatusTag } from "@/components/app/status-tag";
import { DocumentSlots } from "@/components/lawyer/document-slots";
import { LawyerProfileForm } from "@/components/lawyer/lawyer-profile-form";
import { PhotoUploader } from "@/components/lawyer/photo-uploader";
import { VerificationPanel } from "@/components/lawyer/verification-panel";
import { Reveal } from "@/components/motion/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { lawyerPhotoUrl, verificationStatusMeta } from "@/lib/lawyer";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getMyLawyerProfile, getPracticeAreas } from "@/server/queries/lawyer-profile";
import { requireProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Your profile" };

export default function LawyerProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <ProfileContent />
    </Suspense>
  );
}

async function ProfileContent() {
  const profile = await requireProfile();
  const [lawyer, jurisdictions, practiceAreas] = await Promise.all([
    getMyLawyerProfile(profile.id),
    getActiveJurisdictions(),
    getPracticeAreas(),
  ]);
  const meta = verificationStatusMeta[lawyer.status];
  const name = profile.fullName ?? profile.email;

  const jurisdictionOptions = jurisdictions
    .filter((j) => j.level === "region" || j.level === "country")
    .sort((a, b) => (a.parent_id ?? a.id).localeCompare(b.parent_id ?? b.id) || (a.level === "country" ? -1 : 1))
    .map((j) => ({
      value: j.id,
      label: j.level === "country" && j.has_regions ? `${j.name} (nationwide)` : (formatJurisdictionLabel(jurisdictions, j.id) ?? j.name),
    }));

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow="Practice · Profile"
        title={name}
        description="Your public profile, practice details and verification documents."
        actions={<StatusTag tone={meta.tone}>{meta.label}</StatusTag>}
      />
      <Reveal on="mount" className="flex flex-col gap-12">
        <VerificationPanel
          status={lawyer.status}
          gaps={lawyer.gaps}
          submittedAt={lawyer.submittedAt}
          expiresAt={lawyer.expiresAt}
          rejectionReason={lawyer.rejectionReason}
        />
        <LawyerProfileForm
          initial={{
            headline: lawyer.headline ?? "",
            bio: lawyer.bio ?? "",
            yearOfCall: lawyer.yearOfCall ? String(lawyer.yearOfCall) : "",
            languages: lawyer.languages,
            firmName: lawyer.firmName ?? "",
            officeCity: lawyer.officeCity ?? "",
            consultationNote: lawyer.consultationNote ?? "",
            acceptingClients: lawyer.acceptingClients,
            phone: lawyer.phone ?? "",
            contactEmail: lawyer.contactEmail ?? "",
            enrolmentNumber: lawyer.enrolmentNumber ?? "",
            nbaBranch: lawyer.nbaBranch ?? "",
            jurisdictionIds: lawyer.jurisdictionIds,
            practiceAreaIds: lawyer.practiceAreaIds,
          }}
          jurisdictionOptions={jurisdictionOptions}
          practiceAreaOptions={practiceAreas.map((a) => ({ value: a.id, label: a.name }))}
          photo={<PhotoUploader photoUrl={lawyerPhotoUrl(lawyer.photoPath)} name={name} />}
          documents={<DocumentSlots documents={lawyer.documents} locked={lawyer.status === "pending"} />}
        />
      </Reveal>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true" aria-label="Loading your profile">
      <Skeleton className="h-28 w-2/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}
