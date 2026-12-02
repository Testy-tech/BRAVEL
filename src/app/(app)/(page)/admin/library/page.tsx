import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/page-header";

import { LibraryFilters } from "@/components/admin/library-filters";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { docStatusLabels, docTypeLabels, legalDocTypes, type LegalDocType } from "@/lib/legal";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import {
  getLibraryTotals,
  getRecentIngestionRuns,
  listLegalDocuments,
} from "@/server/queries/legal-library";

export const metadata: Metadata = { title: "Library · Admin" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function AdminLibraryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="[Admin] Library"
        title="Legal library"
        description={
          <>
            Documents ingested by the Python pipeline (<code className="font-mono text-[0.8125rem]">scripts/ingest/ingest.py</code>).
          </>
        }
      />
      <Suspense fallback={<LibrarySkeleton />}>
        <LibraryContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function LibraryContent({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const jurisdictions = await getActiveJurisdictions();
  const jurisdictionCode = first(params.jurisdiction);
  const jurisdiction = jurisdictions.find((j) => j.code === jurisdictionCode);
  const typeParam = first(params.type);
  const docType = legalDocTypes.find((t) => t === typeParam) as LegalDocType | undefined;

  const [documents, totals, runs] = await Promise.all([
    listLegalDocuments({ jurisdictionId: jurisdiction?.id, docType }),
    getLibraryTotals(),
    getRecentIngestionRuns(5),
  ]);

  const filterOptions = jurisdictions.map((j) => ({
    code: j.code,
    label: formatJurisdictionLabel(jurisdictions, j.id) ?? j.name,
  }));

  return (
    <>
      <dl className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
        <Card size="sm">
          <CardHeader>
            <CardDescription>
              <dt>Documents</dt>
            </CardDescription>
            <CardTitle className="text-2xl">
              <dd>{formatNumber(totals.documents)}</dd>
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>
              <dt>Passages (chunks)</dt>
            </CardDescription>
            <CardTitle className="text-2xl">
              <dd>{formatNumber(totals.chunks)}</dd>
            </CardTitle>
          </CardHeader>
        </Card>
      </dl>

      <LibraryFilters jurisdictions={filterOptions} />

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Documents</h2>
          </CardTitle>
          <CardDescription>
            {documents.length === 1 ? "1 document" : `${formatNumber(documents.length)} documents`}
            {jurisdiction || docType ? " matching the filters" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {documents.length === 0 ? (
            <p className="text-sm text-muted-foreground">No documents yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="py-2 pr-4 font-medium">Title</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Type</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Jurisdiction</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Year / date</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Source · licence</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Chunks</th>
                    <th scope="col" className="py-2 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => (
                    <tr key={doc.id} className="border-b last:border-0 align-top">
                      <td className="py-2 pr-4">
                        <Link
                          href={`${routes.adminLibrary}/${doc.slug}`}
                          className="font-medium underline-offset-4 hover:underline"
                        >
                          {doc.title}
                        </Link>
                        <div className="text-xs text-muted-foreground">{doc.slug}</div>
                      </td>
                      <td className="py-2 pr-4">{docTypeLabels[doc.docType]}</td>
                      <td className="py-2 pr-4">
                        <Badge variant="outline">{doc.jurisdictionLabel}</Badge>
                      </td>
                      <td className="py-2 pr-4">{doc.decisionDate ? formatDate(doc.decisionDate) : (doc.year ?? "–")}</td>
                      <td className="py-2 pr-4">{docStatusLabels[doc.status]}</td>
                      <td className="py-2 pr-4">
                        {doc.sourceName} · {doc.licence}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums">{formatNumber(doc.chunkCount)}</td>
                      <td className="py-2 whitespace-nowrap">{formatDate(doc.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Recent ingestion runs</h2>
          </CardTitle>
          <CardDescription>The last 5 runs of the pipeline.</CardDescription>
        </CardHeader>
        <CardContent>
          {runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">No runs yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground">
                  <tr>
                    <th scope="col" className="py-2 pr-4 font-medium">Started</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Embedded</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Skipped</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Chunks</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Tokens</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Problems</th>
                    <th scope="col" className="py-2 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((run) => (
                    <tr key={run.id} className="border-b last:border-0 align-top">
                      <td className="py-2 pr-4 whitespace-nowrap">{formatDateTime(run.startedAt)}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={run.status === "failed" ? "destructive" : "secondary"}>{run.status}</Badge>
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums">{run.documentsProcessed}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{run.documentsSkipped}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{formatNumber(run.chunksWritten)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{formatNumber(run.tokensEmbedded)}</td>
                      <td className="py-2 pr-4 text-right tabular-nums">{run.errorCount}</td>
                      <td className="py-2 text-xs text-muted-foreground">{run.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}

function LibrarySkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading library">
      <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
      <Skeleton className="h-80 w-full rounded-xl" />
    </div>
  );
}
