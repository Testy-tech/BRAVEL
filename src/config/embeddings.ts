/**
 * Embedding model used for the legal library. Must match scripts/ingest/config.py
 * (EMBEDDING_MODEL / EMBEDDING_DIM): queries must be embedded with the same model as the chunks.
 */
export const embeddingConfig = {
  model: "voyage-4",
  dimensions: 1024,
} as const;
