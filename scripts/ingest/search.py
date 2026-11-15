"""CLI test of hybrid search.

  python scripts/ingest/search.py "notice to quit" --jurisdiction NG-LA
  python scripts/ingest/search.py "Section 13" --jurisdiction NG-LA --type statute --limit 5
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # scripts/, for `common`

import argparse  # noqa: E402
import textwrap  # noqa: E402

from common.env import load_env, service_client  # noqa: E402
from embed import Embedder  # noqa: E402
from manifest import DOC_TYPES  # noqa: E402
import store  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Search the legal library (full-text + semantic).")
    parser.add_argument("query")
    parser.add_argument("--jurisdiction", default="NG-LA", help="jurisdiction code (default NG-LA)")
    parser.add_argument("--type", action="append", choices=DOC_TYPES, dest="types", help="filter by doc type (repeatable)")
    parser.add_argument("--limit", type=int, default=8)
    args = parser.parse_args()

    client = service_client()
    jurisdictions = store.jurisdiction_ids(client)
    if args.jurisdiction not in jurisdictions:
        print(f"Unknown jurisdiction '{args.jurisdiction}'. Known: {', '.join(sorted(jurisdictions))}")
        return 1

    embedder = Embedder(load_env(["VOYAGE_API_KEY"])["VOYAGE_API_KEY"])
    vector = embedder.embed_query(args.query)
    rows = client.rpc(
        "search_legal_chunks",
        {
            "query_text": args.query,
            "query_embedding": vector,
            "jurisdiction_id": jurisdictions[args.jurisdiction],
            "match_count": args.limit,
            "doc_types": args.types,
        },
    ).execute().data

    print(f'"{args.query}" under {args.jurisdiction}: {len(rows)} result(s)\n')
    for n, row in enumerate(rows, start=1):
        fts = f"{row['fts_rank']:.3f}" if row["fts_rank"] is not None else "-"
        sim = f"{row['semantic_similarity']:.3f}" if row["semantic_similarity"] is not None else "-"
        print(f"{n:>2}. {row['title']} · {row['chunk_label'] or '(no label)'}  [{row['jurisdiction_label']}]")
        print(f"    score {row['score']:.4f} · full-text {fts} · semantic {sim} · {row['doc_type']}")
        snippet = " ".join(row["content"].split())[:280]
        print(textwrap.indent(textwrap.fill(snippet, 100), "    "))
        url = f" ({row['source_url']})" if row["source_url"] else ""
        print(f"    Source: {row['source_name']} · {row['licence']}{url}\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
