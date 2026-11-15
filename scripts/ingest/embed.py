"""Voyage AI embeddings with batching and exponential backoff on rate limits / server errors."""

from __future__ import annotations

from dataclasses import dataclass

from tenacity import retry, retry_if_exception, stop_after_attempt, wait_exponential

from chunking import estimate_tokens
from config import EMBED_BATCH_MAX_TOKENS, EMBED_BATCH_SIZE, EMBEDDING_DIM, EMBEDDING_MODEL


@dataclass
class EmbeddingResult:
    vectors: list[list[float]]
    total_tokens: int


def _is_retryable(exc: BaseException) -> bool:
    import voyageai.error as verr

    retryable = tuple(
        getattr(verr, name)
        for name in ("RateLimitError", "ServiceUnavailableError", "ServerError", "APIConnectionError", "Timeout", "TryAgain")
        if hasattr(verr, name)
    )
    return isinstance(exc, retryable)


class Embedder:
    def __init__(self, api_key: str):
        import voyageai

        # Retries are handled by tenacity below, so turn off the client's own retries.
        self._client = voyageai.Client(api_key=api_key, max_retries=0, timeout=120)

    @retry(
        retry=retry_if_exception(_is_retryable),
        wait=wait_exponential(multiplier=2, min=2, max=60),
        stop=stop_after_attempt(6),
        reraise=True,
    )
    def _embed_batch(self, texts: list[str], input_type: str) -> tuple[list[list[float]], int]:
        result = self._client.embed(
            texts, model=EMBEDDING_MODEL, input_type=input_type, output_dimension=EMBEDDING_DIM
        )
        for vector in result.embeddings:
            if len(vector) != EMBEDDING_DIM:
                raise ValueError(f"Expected {EMBEDDING_DIM}-dimension embeddings, got {len(vector)}")
        return result.embeddings, result.total_tokens

    def embed_documents(self, texts: list[str]) -> EmbeddingResult:
        vectors: list[list[float]] = []
        total = 0
        batch: list[str] = []
        batch_tokens = 0
        for text in texts:
            size = estimate_tokens(text)
            if batch and (len(batch) >= EMBED_BATCH_SIZE or batch_tokens + size > EMBED_BATCH_MAX_TOKENS):
                v, t = self._embed_batch(batch, "document")
                vectors.extend(v)
                total += t
                batch, batch_tokens = [], 0
            batch.append(text)
            batch_tokens += size
        if batch:
            v, t = self._embed_batch(batch, "document")
            vectors.extend(v)
            total += t
        return EmbeddingResult(vectors, total)

    def embed_query(self, text: str) -> list[float]:
        vectors, _ = self._embed_batch([text], "query")
        return vectors[0]
