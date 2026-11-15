import type { Enums } from "@/types/database";

export type LegalDocType = Enums<"legal_doc_type">;
export type LegalDocStatus = Enums<"legal_doc_status">;
export type LegalChunkKind = Enums<"legal_chunk_kind">;

export const legalDocTypes = ["constitution", "statute", "regulation", "case"] as const satisfies readonly LegalDocType[];

export const docTypeLabels: Record<LegalDocType, string> = {
  constitution: "Constitution",
  statute: "Statute",
  regulation: "Regulation",
  case: "Judgment",
};

export const docStatusLabels: Record<LegalDocStatus, string> = {
  in_force: "In force",
  amended: "Amended",
  repealed: "Repealed",
  overruled: "Overruled",
  unknown: "Unknown",
};

export const chunkKindLabels: Record<LegalChunkKind, string> = {
  header: "Header",
  section: "Section",
  paragraphs: "Paragraphs",
  schedule: "Schedule",
  other: "Passage",
};
