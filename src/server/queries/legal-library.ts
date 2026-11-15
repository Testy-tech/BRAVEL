import "server-only";

import { formatJurisdictionLabel } from "@/lib/jurisdictions";
import type { LegalChunkKind, LegalDocStatus, LegalDocType } from "@/lib/legal";
import { createClient } from "@/lib/supabase/server";
import { getActiveJurisdictions } from "@/server/queries/jurisdictions";

export type LegalDocumentSummary = {
  id: string;
  slug: string;
  title: string;
  shortTitle: string | null;
  docType: LegalDocType;
  jurisdictionLabel: string;
  year: number | null;
  decisionDate: string | null;
  status: LegalDocStatus;
  sourceName: string;
  sourceUrl: string | null;
  licence: string;
  chunkCount: number;
  updatedAt: string;
};

export type LegalDocumentDetail = LegalDocumentSummary & {
  citation: string | null;
  court: string | null;
  suitNumber: string | null;
  judges: string[] | null;
  chunks: {
    id: string;
    index: number;
    kind: LegalChunkKind;
    label: string | null;
    context: string;
    content: string;
    tokenCount: number | null;
    embeddingModel: string | null;
  }[];
};

export type IngestionRun = {
  id: string;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  documentsProcessed: number;
  documentsSkipped: number;
  chunksWritten: number;
  tokensEmbedded: number;
  errorCount: number;
  notes: string | null;
};

const SUMMARY_COLUMNS =
  "id, slug, title, short_title, doc_type, jurisdiction_id, year, decision_date, status, source_name, source_url, licence, updated_at, legal_chunks(count)";

type SummaryRow = {
  id: string;
  slug: string;
  title: string;
  short_title: string | null;
  doc_type: LegalDocType;
  jurisdiction_id: string;
  year: number | null;
  decision_date: string | null;
  status: LegalDocStatus;
  source_name: string;
  source_url: string | null;
  licence: string;
  updated_at: string;
  legal_chunks: { count: number }[];
};

async function toSummary(rows: SummaryRow[]): Promise<LegalDocumentSummary[]> {
  const jurisdictions = await getActiveJurisdictions();
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortTitle: row.short_title,
    docType: row.doc_type,
    jurisdictionLabel: formatJurisdictionLabel(jurisdictions, row.jurisdiction_id) ?? "Unknown",
    year: row.year,
    decisionDate: row.decision_date,
    status: row.status,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    licence: row.licence,
    chunkCount: row.legal_chunks[0]?.count ?? 0,
    updatedAt: row.updated_at,
  }));
}

export async function listLegalDocuments(filters: {
  jurisdictionId?: string;
  docType?: LegalDocType;
}): Promise<LegalDocumentSummary[]> {
  const supabase = await createClient();
  let query = supabase.from("legal_documents").select(SUMMARY_COLUMNS).order("title");
  if (filters.jurisdictionId) query = query.eq("jurisdiction_id", filters.jurisdictionId);
  if (filters.docType) query = query.eq("doc_type", filters.docType);

  const { data, error } = await query.returns<SummaryRow[]>();
  if (error) throw new Error(`Could not load the library: ${error.message}`);
  return toSummary(data ?? []);
}

export async function getLibraryTotals(): Promise<{ documents: number; chunks: number }> {
  const supabase = await createClient();
  const [documents, chunks] = await Promise.all([
    supabase.from("legal_documents").select("id", { count: "exact", head: true }),
    supabase.from("legal_chunks").select("id", { count: "exact", head: true }),
  ]);
  if (documents.error || chunks.error) throw new Error("Could not count the library.");
  return { documents: documents.count ?? 0, chunks: chunks.count ?? 0 };
}

/** Readable only by platform admins (RLS). */
export async function getRecentIngestionRuns(limit = 5): Promise<IngestionRun[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("ingestion_runs")
    .select("*")
    .order("started_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load ingestion runs: ${error.message}`);
  return (data ?? []).map((run) => ({
    id: run.id,
    startedAt: run.started_at,
    finishedAt: run.finished_at,
    status: run.status,
    documentsProcessed: run.documents_processed,
    documentsSkipped: run.documents_skipped,
    chunksWritten: run.chunks_written,
    tokensEmbedded: run.tokens_embedded,
    errorCount: Array.isArray(run.errors) ? run.errors.length : 0,
    notes: run.notes,
  }));
}

export async function getLegalDocumentBySlug(slug: string): Promise<LegalDocumentDetail | null> {
  const supabase = await createClient();
  const { data: doc, error } = await supabase
    .from("legal_documents")
    .select(`${SUMMARY_COLUMNS}, citation, court, suit_number, judges`)
    .eq("slug", slug)
    .maybeSingle()
    .returns<SummaryRow & {
      citation: string | null;
      court: string | null;
      suit_number: string | null;
      judges: string[] | null;
    }>();
  if (error) throw new Error(`Could not load the document: ${error.message}`);
  if (!doc) return null;

  const { data: chunks, error: chunksError } = await supabase
    .from("legal_chunks")
    .select("id, chunk_index, kind, label, context, content, token_count, embedding_model")
    .eq("document_id", doc.id)
    .order("chunk_index");
  if (chunksError) throw new Error(`Could not load the document's passages: ${chunksError.message}`);

  const [summary] = await toSummary([doc]);
  return {
    ...summary,
    citation: doc.citation,
    court: doc.court,
    suitNumber: doc.suit_number,
    judges: doc.judges,
    chunks: (chunks ?? []).map((c) => ({
      id: c.id,
      index: c.chunk_index,
      kind: c.kind,
      label: c.label,
      context: c.context,
      content: c.content,
      tokenCount: c.token_count,
      embeddingModel: c.embedding_model,
    })),
  };
}
