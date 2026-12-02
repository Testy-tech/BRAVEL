import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";
import { StatusTag } from "@/components/app/status-tag";
import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { SourceCredit } from "@/components/legal/source-credit";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate } from "@/lib/format";
import { docStatusLabels, docTypeLabels } from "@/lib/legal";
import { getLegalDocumentBySlug } from "@/server/queries/legal-library";

export const metadata: Metadata = { title: "Library" };

type Params = Promise<{ slug: string }>;

/** Read-only view of one library document, for every signed-in user. Citations link to #chunk-<id>. */
export default function LibraryDocumentPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <DocumentView params={params} />
    </Suspense>
  );
}

async function DocumentView({ params }: { params: Params }) {
  const { slug } = await params;
  const doc = await getLegalDocumentBySlug(slug);
  if (!doc) notFound();
  const facts = [
    doc.citation,
    doc.court,
    doc.decisionDate ? formatDate(doc.decisionDate) : doc.year ? String(doc.year) : null,
    doc.suitNumber,
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-10">
      <PageHeader
        eyebrow={`Library · ${docTypeLabels[doc.docType]}`}
        title={doc.title}
        description={
          <span className="flex flex-col gap-3">
            {facts.length ? <span>{facts.join(" · ")}</span> : null}
            <span className="flex flex-wrap items-center gap-2">
              <JurisdictionBadge label={doc.jurisdictionLabel} static />
              <StatusTag tone={doc.status === "in_force" ? "lime" : doc.status === "unknown" ? "paper" : "sun"}>{docStatusLabels[doc.status]}</StatusTag>
            </span>
            <SourceCredit sourceName={doc.sourceName} licence={doc.licence} sourceUrl={doc.sourceUrl} className="text-sm" />
          </span>
        }
      />
      <ol className="flex max-w-3xl flex-col divide-y divide-ink/10 border-y border-ink/10">
        {doc.chunks.map((chunk) => (
          <li
            key={chunk.id}
            id={`chunk-${chunk.id}`}
            className="scroll-mt-28 py-6 transition-colors duration-700 target:bg-lime/30 target:px-4"
          >
            {chunk.label ? <h2 className="mb-2 font-mono text-[0.6875rem] tracking-[0.1em] text-ink/60 uppercase">{chunk.label}</h2> : null}
            <p className="text-[0.9375rem] leading-relaxed whitespace-pre-line text-ink/85">{chunk.content}</p>
          </li>
        ))}
      </ol>
      <SourceCredit sourceName={doc.sourceName} licence={doc.licence} sourceUrl={doc.sourceUrl} />
    </div>
  );
}
