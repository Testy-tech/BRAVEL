import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { VerificationActions } from "@/components/admin/verification-actions";
import { DataList, DataRow } from "@/components/app/data-list";
import { PageHeader } from "@/components/app/page-header";
import { Section } from "@/components/app/section";
import { StatusTag } from "@/components/app/status-tag";
import { Notice } from "@/components/app/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatDate, formatDateTime } from "@/lib/format";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { verificationStatusMeta } from "@/lib/lawyer";
import { verificationDocLabels, type VerificationDocKind } from "@/lib/validation/lawyer";
import { getLawyerForReview } from "@/server/queries/admin-lawyers";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";

export const metadata: Metadata = { title: "Review lawyer · Admin" };

export default function ReviewLawyerPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-[32rem] w-full" />}>
      <Review params={params} />
    </Suspense>
  );
}

async function Review({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [lawyer, jurisdictions, areas] = await Promise.all([getLawyerForReview(id), getActiveJurisdictions(), getPracticeAreas()]);
  if (!lawyer) notFound();
  const meta = verificationStatusMeta[lawyer.status];

  const facts: [string, string | null][] = [
    ["Email (account)", lawyer.email],
    ["Enrolment number", lawyer.enrolmentNumber],
    ["NBA branch", lawyer.nbaBranch],
    ["Year of call", lawyer.yearOfCall ? String(lawyer.yearOfCall) : null],
    ["Firm", lawyer.firmName],
    ["City", lawyer.officeCity],
    ["Phone", lawyer.phone],
    ["Work email", lawyer.contactEmail],
    ["Languages", lawyer.languages.join(", ")],
    ["Submitted", lawyer.submittedAt ? formatDateTime(lawyer.submittedAt) : null],
    ["Verified until", lawyer.expiresAt ? formatDate(lawyer.expiresAt) : null],
  ];

  return (
    <div className="flex flex-col gap-10">
      <Link href={routes.adminLawyers} className="link-underline self-start font-mono text-[0.6875rem] tracking-[0.1em] text-ink/60 uppercase">
        ← Verification queue
      </Link>
      <PageHeader eyebrow="[Admin] Review" title={lawyer.name} description={lawyer.headline ?? undefined} actions={<StatusTag tone={meta.tone}>{meta.label}</StatusTag>} />

      {lawyer.rejectionReason && lawyer.status !== "verified" ? (
        <Notice tone="warning" eyebrow="Last note to the lawyer" title={lawyer.rejectionReason} />
      ) : null}

      <Section index={1} label="Decision" title="Check, then decide" description="Compare the enrolment number with the Supreme Court roll and the documents below.">
        <VerificationActions lawyerId={lawyer.id} status={lawyer.status} />
      </Section>

      <Section index={2} label="Documents" title="Proof of enrolment" description="Links expire after 60 seconds. Reload the page for fresh ones.">
        <DataList label="Documents">
          {lawyer.documents.length === 0 ? <DataRow title="No documents uploaded" /> : null}
          {lawyer.documents.map((d) => (
            <DataRow
              key={d.kind}
              lead={formatDate(d.uploadedAt)}
              title={verificationDocLabels[d.kind as VerificationDocKind]?.label ?? d.kind}
              meta={d.fileName}
              trailing={
                d.url ? (
                  <a href={d.url} target="_blank" rel="noreferrer" className="link-underline text-sm text-cobalt">
                    Open
                  </a>
                ) : (
                  <span className="text-xs text-ink/50">Unavailable</span>
                )
              }
            />
          ))}
        </DataList>
      </Section>

      <Section index={3} label="Profile" title="What they told us">
        <dl className="grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
          {facts.map(([k, v]) => (
            <div key={k} className="bg-paper p-4">
              <dt className="font-mono text-[0.625rem] tracking-[0.1em] text-ink/55 uppercase">{k}</dt>
              <dd className="mt-1 text-sm break-words text-ink">{v || "–"}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div>
            <p className="eyebrow">Practice areas</p>
            <p className="mt-2 text-sm">{lawyer.practiceAreaIds.map((pid) => areas.find((a) => a.id === pid)?.name).filter(Boolean).join(", ") || "–"}</p>
          </div>
          <div>
            <p className="eyebrow">Where they practise</p>
            <p className="mt-2 text-sm">{lawyer.jurisdictionIds.map((jid) => formatJurisdictionLabel(jurisdictions, jid)).filter(Boolean).join(", ") || "–"}</p>
          </div>
        </div>
        {lawyer.bio ? <p className="mt-6 max-w-2xl text-sm whitespace-pre-line text-ink/80">{lawyer.bio}</p> : null}
      </Section>

      <Section index={4} label="History" title="Audit log">
        <DataList label="Admin actions">
          {lawyer.actions.length === 0 ? <DataRow title="No actions yet" /> : null}
          {lawyer.actions.map((a, i) => (
            <DataRow key={i} lead={formatDate(a.createdAt)} title={a.action.replace("verification.", "Verification: ")} meta={a.reason ?? undefined} />
          ))}
        </DataList>
      </Section>
    </div>
  );
}
