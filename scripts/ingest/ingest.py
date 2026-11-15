"""Ingest statutes and judgments listed in data/manifest.yaml into the legal library.

  python scripts/ingest/ingest.py --dry-run      extract + chunk only: previews in data/preview/, no Voyage calls, no DB writes
  python scripts/ingest/ingest.py                full run (embeds new/changed documents)
  python scripts/ingest/ingest.py --only <slug>  one document
  python scripts/ingest/ingest.py --force        re-embed even if unchanged
  python scripts/ingest/ingest.py --manifest data/manifest.samples.yaml   use another manifest

A dry run still reads the jurisdiction codes from Supabase (read-only) to validate the manifest.
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # scripts/, for `common`

import argparse  # noqa: E402
import hashlib  # noqa: E402
import json  # noqa: E402
import time  # noqa: E402
from dataclasses import dataclass, field  # noqa: E402

from chunking import ChunkResult, chunk_document  # noqa: E402
from clean import clean_text, strip_page_furniture  # noqa: E402
from common.env import load_env, service_client  # noqa: E402
from config import (  # noqa: E402
    DEFAULT_MANIFEST,
    EMBEDDING_DIM,
    EMBEDDING_MODEL,
    PIPELINE_VERSION,
    PREVIEW_DIR,
    REPO_ROOT,
)
from extract import ExtractionError, NeedsOcr, extract  # noqa: E402
from manifest import ManifestEntry, ManifestError, load_manifest  # noqa: E402
import store  # noqa: E402

# Document fields compared to decide whether metadata changed when the text did not.
_COMPARE_FIELDS = (
    "jurisdiction_id", "doc_type", "title", "short_title", "citation", "court", "decision_date", "year",
    "suit_number", "judges", "status", "source_name", "source_url", "licence", "metadata",
)


@dataclass
class Prepared:
    entry: ManifestEntry
    text: str
    result: ChunkResult
    checksum: str
    fingerprint: str
    warnings: list[str] = field(default_factory=list)


def prepare(entry: ManifestEntry) -> Prepared:
    extracted = extract(entry.file)
    raw = strip_page_furniture(extracted.pages) if extracted.pages else extracted.text
    text = clean_text(raw)
    if len(text) < 200:
        raise ExtractionError(f"Only {len(text)} characters of text after cleaning; check the file.")
    result = chunk_document(entry, text)
    checksum = hashlib.sha256(text.encode("utf-8")).hexdigest()
    fingerprint_source = json.dumps(
        {
            "pipeline_version": PIPELINE_VERSION,
            "model": EMBEDDING_MODEL,
            "dim": EMBEDDING_DIM,
            "chunks": [[c.kind, c.label, c.embedding_input] for c in result.chunks],
        },
        ensure_ascii=False,
    )
    fingerprint = hashlib.sha256(fingerprint_source.encode("utf-8")).hexdigest()
    return Prepared(entry, text, result, checksum, fingerprint, list(result.warnings))


def write_preview(p: Prepared) -> Path:
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)
    path = PREVIEW_DIR / f"{p.entry.slug}.md"
    total_tokens = sum(c.token_count for c in p.result.chunks)
    lines = [
        f"# {p.entry.title}",
        "",
        f"- Slug: `{p.entry.slug}`",
        f"- File: `{p.entry.file.relative_to(REPO_ROOT) if p.entry.file.is_relative_to(REPO_ROOT) else p.entry.file}`",
        f"- Type: {p.entry.doc_type} · Jurisdiction: {p.entry.jurisdiction} · Status: {p.entry.status}",
        f"- Source: {p.entry.source_name} · {p.entry.licence}",
        f"- Chunking: {p.result.strategy} · {len(p.result.chunks)} chunks · ~{total_tokens:,} tokens",
        f"- Cleaned text: {len(p.text):,} characters",
        "",
    ]
    if p.warnings:
        lines += ["## Warnings", ""] + [f"- {w}" for w in p.warnings] + [""]
    lines += ["## Chunks", ""]
    for i, chunk in enumerate(p.result.chunks):
        snippet = chunk.content[:300].replace("\n", " ")
        more = "…" if len(chunk.content) > 300 else ""
        lines += [
            f"### {i} · {chunk.kind} · {chunk.label or '(no label)'} · ~{chunk.token_count} tokens",
            "",
            f"Context: {chunk.context}",
            "",
            f"> {snippet}{more}",
            "",
        ]
    path.write_text("\n".join(lines), encoding="utf-8")
    return path


def _row_differs(existing: dict, wanted: dict) -> bool:
    for name in _COMPARE_FIELDS:
        a, b = existing.get(name), wanted.get(name)
        if name == "metadata":
            a = {k: v for k, v in (a or {}).items() if k != "pipeline"}
            b = {k: v for k, v in (b or {}).items() if k != "pipeline"}
        if a != b:
            return True
    return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Ingest legal documents into the library.")
    parser.add_argument("--dry-run", action="store_true", help="extract and chunk only; write previews")
    parser.add_argument("--only", metavar="SLUG", help="process one document")
    parser.add_argument("--force", action="store_true", help="re-embed even if unchanged")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST, help="manifest file (default data/manifest.yaml)")
    args = parser.parse_args()
    manifest_path = args.manifest if args.manifest.is_absolute() else (Path.cwd() / args.manifest).resolve()

    client = service_client()
    jurisdictions = store.jurisdiction_ids(client)

    try:
        entries = load_manifest(manifest_path, set(jurisdictions))
    except ManifestError as exc:
        print(f"Manifest {manifest_path.name} has {len(exc.problems)} problem(s); nothing was processed:\n")
        for problem in exc.problems:
            print(f"  - {problem}")
        return 1

    if args.only:
        entries = [e for e in entries if e.slug == args.only]
        if not entries:
            print(f"No document with slug '{args.only}' in {manifest_path.name}.")
            return 1
    if not entries:
        print(f"{manifest_path.name} lists no documents. Add entries (see data/manifest.example.yaml).")
        return 0

    # 1. Extract, clean and chunk everything first (no API calls).
    prepared: list[Prepared] = []
    errors: list[dict[str, str]] = []
    for entry in entries:
        try:
            p = prepare(entry)
            prepared.append(p)
            for warning in p.warnings:
                print(f"  ! {entry.slug}: {warning}")
        except NeedsOcr as exc:
            print(f"  ! {entry.slug}: SKIPPED, needs OCR. {exc}")
            errors.append({"slug": entry.slug, "kind": "needs_ocr", "message": str(exc)})
        except ExtractionError as exc:
            print(f"  x {entry.slug}: could not extract text: {exc}")
            errors.append({"slug": entry.slug, "kind": "extraction", "message": str(exc)})

    total_chunks = sum(len(p.result.chunks) for p in prepared)
    total_tokens = sum(c.token_count for p in prepared for c in p.result.chunks)

    if args.dry_run:
        for p in prepared:
            path = write_preview(p)
            print(f"  - {p.entry.slug}: {len(p.result.chunks)} chunks ({p.result.strategy}) -> {path.relative_to(REPO_ROOT)}")
        print(
            f"\nDry run: {len(prepared)} document(s), {total_chunks} chunks, ~{total_tokens:,} tokens to embed."
            f"{f' {len(errors)} document(s) skipped.' if errors else ''}\nNo Voyage calls and no database writes."
        )
        return 1 if any(e["kind"] == "extraction" for e in errors) else 0

    # 2. Full run: embed and store new or changed documents.
    from embed import Embedder

    embedder = Embedder(load_env(["VOYAGE_API_KEY"])["VOYAGE_API_KEY"])
    run_id = store.start_run(client, f"ingest.py {' '.join(sys.argv[1:])}".strip() + f" · manifest {manifest_path.name}")
    processed = skipped = chunks_written = tokens_embedded = 0
    started = time.monotonic()

    for p in prepared:
        slug = p.entry.slug
        try:
            jurisdiction_id = jurisdictions[p.entry.jurisdiction]
            pipeline = {
                "version": PIPELINE_VERSION,
                "fingerprint": p.fingerprint,
                "embedding_model": EMBEDDING_MODEL,
                "strategy": p.result.strategy,
                "file": p.entry.file.name,
                "warnings": p.warnings,
            }
            existing = store.existing_document(client, slug)
            unchanged = (
                existing is not None
                and existing["checksum"] == p.checksum
                and (existing.get("metadata") or {}).get("pipeline", {}).get("fingerprint") == p.fingerprint
            )
            if unchanged and not args.force:
                wanted = store.document_row(p.entry, jurisdiction_id, p.text, p.checksum, pipeline)
                current = (
                    client.table("legal_documents").select(",".join(_COMPARE_FIELDS)).eq("id", existing["id"])
                    .execute().data[0]
                )
                if _row_differs(current, wanted):
                    update = {k: wanted[k] for k in _COMPARE_FIELDS}
                    client.table("legal_documents").update(update).eq("id", existing["id"]).execute()
                    print(f"  ~ {slug}: text unchanged, metadata updated (no re-embedding)")
                else:
                    print(f"  = {slug}: unchanged, skipped")
                skipped += 1
                continue

            texts = [c.embedding_input for c in p.result.chunks]
            embedded = embedder.embed_documents(texts)
            written = store.write_document(
                client, p.entry, jurisdiction_id, p.text, p.checksum, pipeline, p.result.chunks, embedded.vectors
            )
            processed += 1
            chunks_written += written
            tokens_embedded += embedded.total_tokens
            action = "re-embedded" if existing else "added"
            print(f"  + {slug}: {action}, {written} chunks, {embedded.total_tokens:,} tokens")
        except Exception as exc:  # keep going: one bad document must not stop the run
            print(f"  x {slug}: FAILED: {exc}")
            errors.append({"slug": slug, "kind": "error", "message": str(exc)[:1000]})

    failed = any(e["kind"] in ("error", "extraction") for e in errors)
    store.finish_run(
        client, run_id, status="failed" if failed else "succeeded", processed=processed, skipped=skipped,
        chunks=chunks_written, tokens=tokens_embedded, errors=errors,
    )
    print(
        f"\nRun {'FAILED' if failed else 'succeeded'} in {time.monotonic() - started:.1f}s: "
        f"{processed} embedded, {skipped} skipped, {len(errors)} problem(s); "
        f"{chunks_written} chunks written, {tokens_embedded:,} tokens embedded."
    )
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
