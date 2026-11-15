"""Delete documents (and their chunks) from the legal library by slug.

  python scripts/ingest/remove.py <slug> [<slug> ...] --yes
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # scripts/, for `common`

import argparse  # noqa: E402

from common.env import service_client  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Delete legal documents by slug (chunks are deleted too).")
    parser.add_argument("slugs", nargs="+")
    parser.add_argument("--yes", action="store_true", help="confirm deletion")
    args = parser.parse_args()

    client = service_client()
    rows = client.table("legal_documents").select("id, slug, title").in_("slug", args.slugs).execute().data
    found = {row["slug"] for row in rows}
    for slug in args.slugs:
        if slug not in found:
            print(f"  ? {slug}: not in the library")
    if not rows:
        return 1
    if not args.yes:
        for row in rows:
            print(f"  would delete {row['slug']}: {row['title']}")
        print("\nRe-run with --yes to delete.")
        return 0
    for row in rows:
        client.table("legal_documents").delete().eq("id", row["id"]).execute()
        print(f"  - deleted {row['slug']}: {row['title']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
