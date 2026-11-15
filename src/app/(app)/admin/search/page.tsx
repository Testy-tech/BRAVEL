import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { FormMessage } from "@/components/auth/form-message";
import { AdminSearchForm } from "@/components/admin/admin-search-form";
import { SourceCredit } from "@/components/legal/source-credit";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/config/site";
import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import { docTypeLabels, legalDocTypes } from "@/lib/legal";
import { legalSearchSchema } from "@/lib/validation/legal";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";
import { searchLegal, type LegalSearchResult } from "@/server/queries/legal-search";
import { requireProfile } from "@/server/queries/profile";

export const metadata: Metadata = { title: "Search test · Admin" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default function AdminSearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Search test</h1>
        <p className="text-muted-foreground">
          Hybrid search (full-text + semantic) over the jurisdiction and its parent jurisdictions.
          No AI generation.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <SearchContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchContent({ searchParams }: { searchParams: SearchParams }) {
  const [params, profile, jurisdictions] = await Promise.all([
    searchParams,
    requireProfile(),
    getActiveJurisdictions(),
  ]);
  const query = first(params.q)?.trim() ?? "";
  const jurisdictionParam = first(params.jurisdiction);
  const jurisdictionId = jurisdictions.some((j) => j.id === jurisdictionParam)
    ? (jurisdictionParam as string)
    : profile.defaultJurisdictionId;
  const typeParam = first(params.type) ?? null;
  const docType = legalDocTypes.find((t) => t === typeParam);

  return (
    <>
      <Card>
        <CardContent>
          <AdminSearchForm
            key={`${query}|${jurisdictionId}|${docType ?? ""}`}
            jurisdictions={jurisdictions}
            initial={{ query, jurisdictionId, docType: docType ?? null }}
          />
        </CardContent>
      </Card>
      {query ? (
        <Suspense fallback={<Skeleton className="h-64 w-full rounded-xl" />}>
          <SearchResults
            query={query}
            jurisdictionId={jurisdictionId}
            jurisdictionLabel={formatJurisdictionLabel(jurisdictions, jurisdictionId)}
            docType={docType}
          />
        </Suspense>
      ) : null}
    </>
  );
}

async function SearchResults({
  query,
  jurisdictionId,
  jurisdictionLabel,
  docType,
}: {
  query: string;
  jurisdictionId: string | null;
  jurisdictionLabel: string | null;
  docType: (typeof legalDocTypes)[number] | undefined;
}) {
  const input = { query, jurisdictionId: jurisdictionId ?? "", docTypes: docType ? [docType] : undefined, limit: 12 };
  const parsed = legalSearchSchema.safeParse(input);
  if (!parsed.success) {
    return <FormMessage variant="error">{parsed.error.issues[0]?.message ?? "Invalid search."}</FormMessage>;
  }

  let results: LegalSearchResult[];
  try {
    results = await searchLegal(parsed.data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Search failed.";
    return <FormMessage variant="error">{message}</FormMessage>;
  }

  return (
    <section aria-labelledby="results-heading" className="flex flex-col gap-3">
      <h2 id="results-heading" className="text-lg font-semibold">
        {results.length === 1 ? "1 result" : `${results.length} results`} for “{query}”
        {jurisdictionLabel ? ` under ${jurisdictionLabel}` : ""}
      </h2>
      {results.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing relevant was found in the library for this jurisdiction.
        </p>
      ) : (
        <ol className="flex flex-col gap-3">
          {results.map((result, index) => (
            <li key={result.chunkId}>
              <ResultCard result={result} rank={index + 1} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function score(value: number | null, digits: number): string {
  return value === null ? "–" : value.toFixed(digits);
}

function ResultCard({ result, rank }: { result: LegalSearchResult; rank: number }) {
  return (
    <Card size="sm">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground tabular-nums">#{rank}</span>
          <Badge variant="outline">{result.jurisdictionLabel}</Badge>
          <Badge variant="secondary">{docTypeLabels[result.docType]}</Badge>
        </div>
        <CardTitle>
          <h3>
            <Link
              href={`${routes.adminLibrary}/${result.documentSlug}`}
              className="underline-offset-4 hover:underline"
            >
              {result.title}
            </Link>
            {result.chunkLabel ? <span className="text-muted-foreground"> · {result.chunkLabel}</span> : null}
          </h3>
        </CardTitle>
        <CardDescription>{result.context}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <div className="flex gap-1">
            <dt>Fused score</dt>
            <dd className="font-medium text-foreground tabular-nums">{score(result.score, 4)}</dd>
          </div>
          <div className="flex gap-1">
            <dt>Full-text rank</dt>
            <dd className="font-medium text-foreground tabular-nums">{score(result.ftsRank, 3)}</dd>
          </div>
          <div className="flex gap-1">
            <dt>Semantic similarity</dt>
            <dd className="font-medium text-foreground tabular-nums">{score(result.semanticSimilarity, 3)}</dd>
          </div>
        </dl>
        <p className="text-sm whitespace-pre-line">{result.content}</p>
        <SourceCredit sourceName={result.sourceName} licence={result.licence} sourceUrl={result.sourceUrl} />
      </CardContent>
    </Card>
  );
}
