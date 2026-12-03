"""Run all database RLS checks from the repository root (temporary users only)."""
from pathlib import Path
import subprocess
import sys
root = Path(__file__).resolve().parents[2]
raise SystemExit(subprocess.run(['node', 'scripts/checks/all.mjs'], cwd=root).returncode)
