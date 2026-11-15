import "server-only";

import type { LegalDocStatus, LegalDocType } from "@/lib/legal";
import { createClient } from "@/lib/supabase/server";
import { legalSearchSchema, type LegalSearchInput } from "@/lib/validation/legal";
import { embedQuery } from "@/lib/voyage";

export type LegalSearchResult = {
  chunkId: string;
  documentId: string;
  documentSlug: string;
  title: string;
  shortTitle: string | null;
  docType: LegalDocType;
  citation: string | null;
  court: string | null;
  decisionDate: string | null;
  year: number | null;
  status: LegalDocStatus;
  sourceName: string;
  sourceUrl: string | null;
  licence: string;
  jurisdictionLabel: string;
  chunkLabel: string | null;
  context: string;
  content: string;
  /** Full-text rank (ts_rank_cd); null when the passage came only from the semantic list. */
  ftsRank: number | null;
  /** Cosine similarity (1 − distance); null when the passage has no embedding. */
  semanticSimilarity: number | null;
  /** Reciprocal Rank Fusion score; results are ordered by this. */
  score: number;
};

/**
 * Hybrid legal search (full-text + semantic) over the jurisdiction and all its ancestors
 * (e.g. Lagos State also searches federal Nigerian law). Runs with the signed-in user's
 * session, so Row Level Security applies.
 */
export async function searchLegal(input: LegalSearchInput): Promise<LegalSearchResult[]> {
  const { query, jurisdictionId, docTypes, limit } = legalSearchSchema.parse(input);

  const supabase = await createClient();
  const embedding = await embedQuery(query);

  const { data, error } = await supabase.rpc("search_legal_chunks", {
    query_text: query,
    query_embedding: JSON.stringify(embedding),
    jurisdiction_id: jurisdictionId,
    match_count: limit ?? 12,
    doc_types: docTypes?.length ? docTypes : undefined,
  });
  if (error) throw new Error(`Legal search failed: ${error.message}`);

  return (data ?? []).map((row) => ({
    chunkId: row.chunk_id,
    documentId: row.document_id,
    documentSlug: row.document_slug,
    title: row.title,
    shortTitle: row.short_title ?? null,
    docType: row.doc_type,
    citation: row.citation ?? null,
    court: row.court ?? null,
    decisionDate: row.decision_date ?? null,
    year: row.year ?? null,
    status: row.status,
    sourceName: row.source_name,
    sourceUrl: row.source_url ?? null,
    licence: row.licence,
    jurisdictionLabel: row.jurisdiction_label,
    chunkLabel: row.chunk_label ?? null,
    context: row.context,
    content: row.content,
    ftsRank: row.fts_rank ?? null,
    semanticSimilarity: row.semantic_similarity ?? null,
    score: row.score,
  }));
}
