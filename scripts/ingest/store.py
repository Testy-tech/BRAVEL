"""Database writes for the ingestion pipeline (service role)."""

from __future__ import annotations

import datetime as dt
from typing import Any

from chunking import Chunk
from config import DB_BATCH_SIZE, EMBEDDING_MODEL
from manifest import ManifestEntry


def jurisdiction_ids(client) -> dict[str, str]:
    """Map jurisdiction code -> id for active jurisdictions."""
    rows = client.table("jurisdictions").select("id, code").eq("is_active", True).execute().data
    return {row["code"]: row["id"] for row in rows}


def existing_document(client, slug: str) -> dict[str, Any] | None:
    rows = (
        client.table("legal_documents").select("id, checksum, metadata").eq("slug", slug).limit(1).execute().data
    )
    return rows[0] if rows else None


def document_row(entry: ManifestEntry, jurisdiction_id: str, full_text: str, checksum: str,
                  pipeline: dict[str, Any]) -> dict[str, Any]:
    return {
        "slug": entry.slug,
        "jurisdiction_id": jurisdiction_id,
        "doc_type": entry.doc_type,
        "title": entry.title,
        "short_title": entry.short_title,
        "citation": entry.citation,
        "court": entry.court,
        "decision_date": entry.decision_date.isoformat() if entry.decision_date else None,
        "year": entry.year,
        "suit_number": entry.suit_number,
        "judges": entry.judges,
        "status": entry.status,
        "source_name": entry.source_name,
        "source_url": entry.source_url,
        "licence": entry.licence,
        "full_text": full_text,
        "checksum": checksum,
        "metadata": {**_json_safe(entry.extra), "pipeline": pipeline},
    }


def _json_safe(value: Any) -> Any:
    if isinstance(value, dict):
        return {str(k): _json_safe(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_json_safe(v) for v in value]
    if isinstance(value, (dt.date, dt.datetime)):
        return value.isoformat()
    return value


def write_document(
    client,
    entry: ManifestEntry,
    jurisdiction_id: str,
    full_text: str,
    checksum: str,
    pipeline: dict[str, Any],
    chunks: list[Chunk],
    vectors: list[list[float]],
) -> int:
    """Upsert the document and replace its chunks. The real checksum is written last, so a run
    that fails half-way leaves a 'pending:' checksum and the document is redone next time."""
    row = document_row(entry, jurisdiction_id, full_text, f"pending:{checksum}", pipeline)
    document = client.table("legal_documents").upsert(row, on_conflict="slug").execute().data[0]
    document_id = document["id"]

    client.table("legal_chunks").delete().eq("document_id", document_id).execute()

    rows = [
        {
            "document_id": document_id,
            "jurisdiction_id": jurisdiction_id,
            "doc_type": entry.doc_type,
            "chunk_index": index,
            "kind": chunk.kind,
            "label": chunk.label,
            "context": chunk.context,
            "content": chunk.content,
            "token_count": chunk.token_count,
            "embedding": vector,
            "embedding_model": EMBEDDING_MODEL,
        }
        for index, (chunk, vector) in enumerate(zip(chunks, vectors, strict=True))
    ]
    for start in range(0, len(rows), DB_BATCH_SIZE):
        client.table("legal_chunks").insert(rows[start : start + DB_BATCH_SIZE]).execute()

    client.table("legal_documents").update({"checksum": checksum}).eq("id", document_id).execute()
    return len(rows)


def start_run(client, notes: str) -> str:
    return client.table("ingestion_runs").insert({"status": "running", "notes": notes}).execute().data[0]["id"]


def finish_run(client, run_id: str, *, status: str, processed: int, skipped: int, chunks: int,
               tokens: int, errors: list[dict[str, str]]) -> None:
    client.table("ingestion_runs").update(
        {
            "status": status,
            "finished_at": dt.datetime.now(dt.timezone.utc).isoformat(),
            "documents_processed": processed,
            "documents_skipped": skipped,
            "chunks_written": chunks,
            "tokens_embedded": tokens,
            "errors": errors,
        }
    ).eq("id", run_id).execute()
