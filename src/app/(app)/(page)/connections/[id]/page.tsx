import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Notice } from "@/components/app/notice";
import { PageHeader } from "@/components/app/page-header";
import { Section } from "@/components/app/section";
import { StatusTag } from "@/components/app/status-tag";
import { LawyerAvatar } from "@/components/directory/lawyer-avatar";
import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { Reveal } from "@/components/motion/reveal";
import { Thread } from "@/components/messages/thread";
import { ConfirmDialog } from "@/components/requests/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatDate } from "@/lib/format";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { connectionStatusMeta } from "@/lib/requests";
import { closeConnection, withdrawConsent } from "@/server/actions/requests";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { getPracticeAreas } from "@/server/queries/lawyer-profile";
import { requireProfile } from "@/server/queries/profile";
import { getThread } from "@/server/queries/messages";
import { getConnectionContacts, getContactConsentId, getMyConnections } from "@/server/queries/requests";

export const metadata: Metadata = { title: "Connection" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ConnectionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Connection params={params} />
    </Suspense>
  );
}

async function Connection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [profile, connections, jurisdictions, areas] = await Promise.all([requireProfile(), getMyConnections(), getActiveJurisdictions(), getPracticeAreas()]);
  const connection = connections.find((c) => c.id === id);
  if (!connection) notFound();

  const isClient = profile.role === "client";
  const active = connection.status === "active";
  const [contacts, contactConsentId, messages] = await Promise.all([
    active ? getConnectionContacts(connection.id) : Promise.resolve(null),
    isClient && active ? getContactConsentId(connection.requestId, connection.otherPartyId) : Promise.resolve(null),
    getThread(connection.id),
  ]);
  // A lawyer whose client withdrew consent gets no rows back (RLS); show a notice instead.
  const thread = isClient || active || messages.length > 0 ? messages : null;
  const name = connection.otherPartyName ?? "Client";
  const meta = connectionStatusMeta[connection.status];

  return (
    <div className="flex flex-col gap-10">
      <Link href={routes.connections} className="w-fit font-mono text-[0.6875rem] tracking-[0.1em] text-ink/60 uppercase outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt">
        ← {isClient ? "Your lawyers" : "Your clients"}
      </Link>
      <PageHeader
        eyebrow={`Connected ${formatDate(connection.createdAt)}`}
        title={name}
        description={areas.find((a) => a.id === connection.practiceAreaId)?.name}
        actions={
          <div className="flex items-center gap-2">
            <JurisdictionBadge static label={formatJurisdictionLabel(jurisdictions, connection.jurisdictionId)} />
            <StatusTag tone={meta.tone}>{meta.label}</StatusTag>
          </div>
        }
      />

      <Reveal on="mount" className="grid gap-12 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="flex flex-col gap-12">
          <Section index={1} label="Messages" title="Talk securely" description="Messages stay inside the app. Share documents as attachments rather than by email.">
            {thread ? (
              <Thread connectionId={connection.id} meId={profile.id} otherName={name} initial={thread} canWrite={active && Boolean(contacts)} />
            ) : (
              <Notice title="The conversation isn't available.">The client withdrew consent, so the messages are no longer shared with you.</Notice>
            )}
          </Section>
          <Section index={2} label="Matter" title="The request">
            <p className="max-w-2xl text-[0.9375rem] leading-relaxed whitespace-pre-line text-ink/80">{connection.summary}</p>
          </Section>
        </div>

        <aside aria-label="Contact card" className="flex flex-col gap-4">
          {contacts ? (
            <div className="flex flex-col gap-5 bg-ink p-6 text-paper">
              <div className="flex items-center gap-4">
                <LawyerAvatar name={contacts.name ?? name} photoPath={connection.otherPartyPhotoPath} className="size-14 bg-paper/10 text-sm" />
                <div className="min-w-0">
                  <p className="truncate text-lg leading-tight">{contacts.name ?? name}</p>
                  <p className="font-mono text-[0.625rem] tracking-[0.1em] text-paper/55 uppercase">{connection.otherPartyRole}</p>
                </div>
              </div>
              <dl className="flex flex-col gap-3 border-t border-paper/15 pt-4 text-sm">
                {[
                  { label: "Email", value: contacts.email, href: contacts.email ? `mailto:${contacts.email}` : null },
                  { label: "Phone", value: contacts.phone, href: contacts.phone ? `tel:${contacts.phone.replace(/\s+/g, "")}` : null },
                  { label: "Firm", value: contacts.firmName, href: null },
                  { label: "City", value: contacts.officeCity, href: null },
                ]
                  .filter((f) => f.value)
                  .map((f) => (
                    <div key={f.label} className="flex flex-col gap-0.5">
                      <dt className="font-mono text-[0.5625rem] tracking-[0.1em] text-paper/50 uppercase">{f.label}</dt>
                      <dd>
                        {f.href ? (
                          <a href={f.href} className="break-all text-lime underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime">
                            {f.value}
                          </a>
                        ) : (
                          f.value
                        )}
                      </dd>
                    </div>
                  ))}
              </dl>
            </div>
          ) : (
            <Notice title="Contact details are no longer shared." className="flex-col items-start sm:flex-col sm:items-start">
              {active ? "Consent was withdrawn." : "This matter is closed."}
            </Notice>
          )}

          {active ? (
            <div className="flex flex-col gap-2">
              <ConfirmDialog
                trigger={<Button variant="outline">Close this matter</Button>}
                title="Close this matter?"
                description="The connection ends and contact details are no longer shown to either of you."
                confirmLabel="Close matter"
                action={closeConnection.bind(null, connection.id)}
              />
              {contactConsentId ? (
                <ConfirmDialog
                  trigger={<Button variant="ghost">Withdraw consent</Button>}
                  title="Withdraw your consent?"
                  description={`${name} will lose access to your name and email straight away, and the connection closes.`}
                  confirmLabel="Withdraw consent"
                  destructive
                  action={withdrawConsent.bind(null, contactConsentId)}
                />
              ) : null}
            </div>
          ) : null}
        </aside>
      </Reveal>
    </div>
  );
}
