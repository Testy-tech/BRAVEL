import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";

import { SourceCredit } from "@/components/legal/source-credit";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatDate, formatNumber } from "@/lib/format";
import { chunkKindLabels, docStatusLabels, docTypeLabels } from "@/lib/legal";
import { getLegalDocumentBySlug } from "@/server/queries/legal-library";

export const metadata: Metadata = { title: "Document · Admin" };

type Params = Promise<{ slug: string }>;

export default function AdminDocumentPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={routes.adminLibrary}
        className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        Back to library
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <DocumentContent params={params} />
      </Suspense>
    </div>
  );
}

async function DocumentContent({ params }: { params: Params }) {
  const { slug } = await params;
  const doc = await getLegalDocumentBySlug(slug);
  if (!doc) notFound();

  const facts: [string, string | null][] = [
    ["Type", docTypeLabels[doc.docType]],
    ["Status", docStatusLabels[doc.status]],
    ["Year", doc.year ? String(doc.year) : null],
    ["Court", doc.court],
    ["Date of decision", doc.decisionDate ? formatDate(doc.decisionDate) : null],
    ["Suit number", doc.suitNumber],
    ["Judges", doc.judges?.join(", ") ?? null],
    ["Citation", doc.citation],
    ["Short title", doc.shortTitle],
    ["Slug", doc.slug],
    ["Passages", formatNumber(doc.chunkCount)],
    ["Last updated", formatDate(doc.updatedAt)],
  ];

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{doc.jurisdictionLabel}</Badge>
          <Badge variant="secondary">{docTypeLabels[doc.docType]}</Badge>
        </div>
        <h1 className="text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.02] tracking-[-0.045em] text-ink">{doc.title}</h1>
        <SourceCredit sourceName={doc.sourceName} licence={doc.licence} sourceUrl={doc.sourceUrl} className="text-sm" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Details</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {facts
              .filter(([, value]) => value)
              .map(([name, value]) => (
                <div key={name}>
                  <dt className="text-muted-foreground">{name}</dt>
                  <dd className="font-medium break-words">{value}</dd>
                </div>
              ))}
          </dl>
        </CardContent>
      </Card>

      <section aria-labelledby="passages-heading" className="flex flex-col gap-3">
        <div>
          <h2 id="passages-heading" className="text-lg font-semibold">
            Passages in order
          </h2>
          <p className="text-sm text-muted-foreground">
            How the pipeline split this document. Expand a passage to read it.
          </p>
        </div>
        <ol className="flex flex-col gap-2">
          {doc.chunks.map((chunk) => (
            <li key={chunk.id}>
              <details className="group rounded-lg border bg-card">
                <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-4 py-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  <span className="text-xs text-muted-foreground tabular-nums">#{chunk.index}</span>
                  <span className="font-medium">{chunk.label ?? "(no label)"}</span>
                  <Badge variant="secondary">{chunkKindLabels[chunk.kind]}</Badge>
                  <span className="text-xs text-muted-foreground">
                    ~{chunk.tokenCount ?? "?"} tokens{chunk.embeddingModel ? ` · ${chunk.embeddingModel}` : " · not embedded"}
                  </span>
                  <span className="w-full text-xs text-muted-foreground">{chunk.context}</span>
                </summary>
                <div className="flex flex-col gap-3 border-t px-4 py-3">
                  <p className="text-sm whitespace-pre-line">{chunk.content}</p>
                  <SourceCredit sourceName={doc.sourceName} licence={doc.licence} sourceUrl={doc.sourceUrl} />
                </div>
              </details>
            </li>
          ))}
        </ol>
      </section>

      {doc.chunks.length === 0 ? (
        <Card>
          <CardHeader>
            <CardDescription>This document has no passages yet.</CardDescription>
          </CardHeader>
        </Card>
      ) : null}
    </>
  );
}
