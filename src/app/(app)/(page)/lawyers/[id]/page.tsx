import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ReportButton } from "@/components/moderation/report-button";
import { Section } from "@/components/app/section";
import { LawyerAvatar } from "@/components/directory/lawyer-avatar";
import { VerifiedBadge } from "@/components/lawyer/verified-badge";
import { ArrowRightIcon } from "@/components/marketing/icons";
import { LineReveal } from "@/components/motion/line-reveal";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { features } from "@/config/nav";
import { routes } from "@/config/site";
import { formatDate } from "@/lib/format";
import { formatJurisdictionLabel, type Jurisdiction } from "@/lib/jurisdictions";
import { getPublicLawyer } from "@/server/queries/directory";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { requireProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Lawyer profile" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function LawyerProfilePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Profile params={params} />
    </Suspense>
  );
}

async function Profile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The proxy already returns a real 404 for unknown ids; this is the second check.
  if (!UUID.test(id)) notFound();
  const [lawyer, viewer, jurisdictions, practiceAreas] = await Promise.all([getPublicLawyer(id), requireProfile(), getActiveJurisdictions(), getPracticeAreas()]);
  if (!lawyer) notFound();

  const areas = practiceAreas.filter((a) => lawyer.practiceAreaIds.includes(a.id));
  const places = lawyer.jurisdictionIds.map((jid) => placeLabel(jurisdictions, jid)).filter((p): p is string => Boolean(p));
  const isClient = viewer.role === "client";

  const facts: { label: string; value: string | null }[] = [
    { label: "Firm or chambers", value: lawyer.firmName },
    { label: "City", value: lawyer.officeCity },
    { label: "Year of call", value: lawyer.yearOfCall ? String(lawyer.yearOfCall) : null },
    { label: "Languages", value: lawyer.languages.join(", ") || null },
    { label: "New clients", value: lawyer.acceptingClients ? "Accepting" : "Not right now" },
    { label: "Verified since", value: lawyer.verifiedAt ? formatDate(lawyer.verifiedAt) : null },
  ];

  return (
    <div className="flex flex-col gap-12">
      <Link href={routes.lawyers} className="w-fit font-mono text-[0.6875rem] tracking-[0.1em] text-ink/60 uppercase outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt">
        ← Find a lawyer
      </Link>

      <header className="grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-end">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end">
          <LawyerAvatar name={lawyer.name} photoPath={lawyer.photoPath} className="size-28 text-2xl sm:size-36" />
          <div className="flex min-w-0 flex-col items-start gap-3">
            <VerifiedBadge />
            <LineReveal as="h1" className="text-[clamp(2.25rem,5vw,4rem)] leading-[0.95] tracking-[-0.05em] text-ink">
              {lawyer.name}
            </LineReveal>
            {lawyer.headline ? <p className="max-w-xl text-base text-ink/70">{lawyer.headline}</p> : null}
          </div>
        </div>

        <aside aria-label="Work with this lawyer" className="flex flex-col gap-4 bg-ink p-6 text-paper">
          <p className="font-mono text-[0.625rem] tracking-[0.12em] text-paper/60 uppercase">Work with {firstName(lawyer.name)}</p>
          {lawyer.consultationNote ? <p className="text-sm text-paper/85">{lawyer.consultationNote}</p> : null}
          {isClient ? (
            features.requests ? (
              <Button asChild className="bg-lime text-ink hover:bg-paper">
                <Link href={`${routes.newRequest}?lawyer=${lawyer.id}`}>
                  Request this lawyer <ArrowRightIcon className="size-4" />
                </Link>
              </Button>
            ) : (
              <Button disabled className="bg-paper/15 text-paper">
                Requests open soon
              </Button>
            )
          ) : null}
          <p className="text-xs text-paper/60">
            Contact details are shared only after you send a request, {firstName(lawyer.name)} accepts and you confirm. Nothing about you is shared without your consent.
          </p>
        </aside>
      </header>

      {viewer.id !== lawyer.id ? <ReportButton targetUser={lawyer.id} /> : null}

      <Reveal className="flex flex-col gap-14">
        {lawyer.bio ? (
          <Section index={1} label="About" title={`About ${firstName(lawyer.name)}`}>
            <p className="max-w-2xl text-[0.9375rem] leading-relaxed whitespace-pre-line text-ink/80">{lawyer.bio}</p>
          </Section>
        ) : null}

        <Section index={lawyer.bio ? 2 : 1} label="Practice" title="Areas and places">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="flex flex-col gap-3">
              <p className="font-mono text-[0.625rem] tracking-[0.1em] text-ink/55 uppercase">Practice areas</p>
              <ul className="flex flex-wrap gap-2">
                {areas.map((a) => (
                  <li key={a.id} className="border border-ink/15 bg-white px-3 py-2 text-sm text-ink">
                    {a.name}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <p className="font-mono text-[0.625rem] tracking-[0.1em] text-ink/55 uppercase">Where they practise</p>
              <ul className="flex flex-wrap gap-2">
                {places.map((p) => (
                  <li key={p} className="border border-ink/15 bg-white px-3 py-2 text-sm text-ink">
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>

        <Section index={lawyer.bio ? 3 : 2} label="Details" title="At a glance">
          <dl className="grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map((f) => (
              <div key={f.label} className="flex flex-col gap-1.5 bg-paper p-5">
                <dt className="font-mono text-[0.625rem] tracking-[0.1em] text-ink/55 uppercase">{f.label}</dt>
                <dd className="text-[0.9375rem] text-ink">{f.value ?? "Not given"}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </Reveal>
    </div>
  );
}

function firstName(name: string) {
  return name.split(/\s+/)[0] ?? name;
}

function placeLabel(list: Jurisdiction[], id: string): string | null {
  const j = list.find((x) => x.id === id);
  if (!j) return null;
  return j.level === "country" && j.has_regions ? `${j.name} (nationwide)` : formatJurisdictionLabel(list, id);
}

function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy="true" aria-label="Loading profile">
      <Skeleton className="h-4 w-32" />
      <div className="flex items-end gap-6">
        <Skeleton className="size-36" />
        <Skeleton className="h-16 w-1/2" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
