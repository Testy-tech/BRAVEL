import "server-only";

import { embeddingConfig } from "@/config/embeddings";

const VOYAGE_EMBEDDINGS_URL = "https://api.voyageai.com/v1/embeddings";

type VoyageEmbeddingResponse = {
  data: { embedding: number[]; index: number }[];
  usage?: { total_tokens: number };
};

/** Embed a search query with Voyage AI (input_type "query"). Server only. */
export async function embedQuery(text: string): Promise<number[]> {
  const apiKey = process.env.VOYAGE_API_KEY;
  if (!apiKey) {
    throw new Error("Missing VOYAGE_API_KEY. Add it to .env.local (server only).");
  }

  const response = await fetch(VOYAGE_EMBEDDINGS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      input: [text],
      model: embeddingConfig.model,
      input_type: "query",
      output_dimension: embeddingConfig.dimensions,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    // Never include the request (it carries the API key) in the error.
    throw new Error(`Voyage AI embedding request failed with status ${response.status}.`);
  }

  const json = (await response.json()) as VoyageEmbeddingResponse;
  const embedding = json.data?.[0]?.embedding;
  if (!embedding || embedding.length !== embeddingConfig.dimensions) {
    throw new Error("Voyage AI returned an unexpected embedding.");
  }
  return embedding;
}
