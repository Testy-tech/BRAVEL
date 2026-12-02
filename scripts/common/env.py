"""Shared environment loading and Supabase client for the Python scripts.

Reads the repo's .env.local, then .env (like Next.js). Never prints secret values.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path
from urllib.parse import urlparse

from dotenv import load_dotenv

REPO_ROOT = Path(__file__).resolve().parents[2]
ENV_FILE = REPO_ROOT / ".env.local"
ENV_FALLBACK = REPO_ROOT / ".env"

# On Windows, output piped to a file or another program uses the ANSI code page, which mangles
# characters like "·" and "–". Terminals are unaffected; make piped output UTF-8.
for _stream in (sys.stdout, sys.stderr):
    if not _stream.isatty() and hasattr(_stream, "reconfigure"):
        _stream.reconfigure(encoding="utf-8")


def load_env(required: list[str]) -> dict[str, str]:
    """Load .env.local then .env, and return the required variables, exiting with a clear message if any is missing."""
    load_dotenv(ENV_FILE, override=False)
    load_dotenv(ENV_FALLBACK, override=False)
    missing = [name for name in required if not os.environ.get(name, "").strip()]
    if missing:
        sys.exit(
            f"Missing environment variable(s): {', '.join(missing)}.\n"
            f"Add them to {ENV_FILE} (see .env.example)."
        )
    return {name: os.environ[name].strip() for name in required}


def supabase_url() -> str:
    url = load_env(["NEXT_PUBLIC_SUPABASE_URL"])["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/")
    if urlparse(url).path not in ("", "/"):
        sys.exit(
            "NEXT_PUBLIC_SUPABASE_URL must be the project URL only "
            "(https://<project-ref>.supabase.co), without a path such as /rest/v1."
        )
    return url


def service_client():
    """Supabase client using the service role key. Bypasses RLS: scripts only, never the browser."""
    from supabase import create_client

    key = load_env(["SUPABASE_SERVICE_ROLE_KEY"])["SUPABASE_SERVICE_ROLE_KEY"]
    return create_client(supabase_url(), key)
