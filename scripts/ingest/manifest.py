"""Load and validate data/manifest.yaml. All problems are collected and reported together."""

from __future__ import annotations

import datetime as dt
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml

from config import SUPPORTED_EXTENSIONS

DOC_TYPES = ("constitution", "statute", "regulation", "case")
STATUSES = ("in_force", "amended", "repealed", "overruled", "unknown")
SLUG_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")

KNOWN_FIELDS = {
    "slug", "file", "doc_type", "jurisdiction", "title", "short_title", "citation", "court",
    "decision_date", "year", "suit_number", "judges", "status", "source_name", "source_url", "licence",
}


@dataclass
class ManifestEntry:
    slug: str
    file: Path
    doc_type: str
    jurisdiction: str
    title: str
    source_name: str
    licence: str
    status: str = "unknown"
    short_title: str | None = None
    citation: str | None = None
    court: str | None = None
    decision_date: dt.date | None = None
    year: int | None = None
    suit_number: str | None = None
    judges: list[str] | None = None
    source_url: str | None = None
    extra: dict[str, Any] = field(default_factory=dict)

    @property
    def is_case(self) -> bool:
        return self.doc_type == "case"


class _NoDateLoader(yaml.SafeLoader):
    """SafeLoader that keeps dates as strings, so invalid dates are reported, not crashed on."""


_NoDateLoader.yaml_implicit_resolvers = {
    first: [r for r in resolvers if r[0] != "tag:yaml.org,2002:timestamp"]
    for first, resolvers in yaml.SafeLoader.yaml_implicit_resolvers.items()
}


class ManifestError(Exception):
    def __init__(self, problems: list[str]):
        super().__init__("\n".join(problems))
        self.problems = problems


def _opt_str(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def load_manifest(path: Path, known_jurisdictions: set[str]) -> list[ManifestEntry]:
    """Parse and validate the manifest. Raises ManifestError listing every problem found."""
    if not path.exists():
        raise ManifestError([f"Manifest not found: {path}"])
    try:
        raw = yaml.load(path.read_text(encoding="utf-8"), Loader=_NoDateLoader)  # noqa: S506 (safe loader)
    except yaml.YAMLError as exc:
        raise ManifestError([f"{path.name}: invalid YAML: {exc}"]) from exc

    if raw is None:
        raw = []
    if not isinstance(raw, list):
        raise ManifestError([f"{path.name}: the manifest must be a list of documents (use [] for none)."])

    base_dir = path.parent
    problems: list[str] = []
    entries: list[ManifestEntry] = []
    seen_slugs: set[str] = set()

    for index, item in enumerate(raw, start=1):
        where = f"entry {index}"
        if not isinstance(item, dict):
            problems.append(f"{where}: must be a mapping of fields.")
            continue
        slug = _opt_str(item.get("slug"))
        if slug:
            where = f"entry {index} ({slug})"
        entry_problems: list[str] = []

        def require(name: str) -> str | None:
            value = _opt_str(item.get(name))
            if not value:
                entry_problems.append(f"missing required field '{name}'")
            return value

        slug = require("slug")
        if slug and not SLUG_RE.match(slug):
            entry_problems.append(f"slug '{slug}' must be lowercase letters, digits and single hyphens")
        if slug and slug in seen_slugs:
            entry_problems.append(f"duplicate slug '{slug}'")
        if slug:
            seen_slugs.add(slug)

        file_value = require("file")
        file_path: Path | None = None
        if file_value:
            file_path = (base_dir / file_value).resolve()
            if file_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
                entry_problems.append(
                    f"file '{file_value}' has unsupported type (use {', '.join(sorted(SUPPORTED_EXTENSIONS))})"
                )
            elif not file_path.is_file():
                entry_problems.append(f"file not found: {file_value} (looked in {base_dir})")

        doc_type = require("doc_type")
        if doc_type and doc_type not in DOC_TYPES:
            entry_problems.append(f"doc_type '{doc_type}' must be one of {', '.join(DOC_TYPES)}")

        jurisdiction = require("jurisdiction")
        if jurisdiction and jurisdiction not in known_jurisdictions:
            entry_problems.append(
                f"unknown jurisdiction code '{jurisdiction}' (known: {', '.join(sorted(known_jurisdictions))})"
            )

        title = require("title")
        source_name = require("source_name")
        licence = require("licence")

        status = _opt_str(item.get("status")) or "unknown"
        if status not in STATUSES:
            entry_problems.append(f"status '{status}' must be one of {', '.join(STATUSES)}")

        decision_date: dt.date | None = None
        raw_date = item.get("decision_date")
        if isinstance(raw_date, dt.datetime):
            decision_date = raw_date.date()
        elif isinstance(raw_date, dt.date):
            decision_date = raw_date
        elif _opt_str(raw_date):
            try:
                decision_date = dt.date.fromisoformat(str(raw_date).strip())
            except ValueError:
                entry_problems.append(f"decision_date '{raw_date}' must be YYYY-MM-DD")

        year: int | None = None
        raw_year = item.get("year")
        if raw_year not in (None, ""):
            try:
                year = int(raw_year)
                if not 1800 <= year <= 2200:
                    entry_problems.append(f"year {year} is out of range")
            except (TypeError, ValueError):
                entry_problems.append(f"year '{raw_year}' must be a number")
        if year is None and decision_date:
            year = decision_date.year

        judges = item.get("judges")
        if judges is not None and not (isinstance(judges, list) and all(isinstance(j, str) for j in judges)):
            entry_problems.append("judges must be a list of names")
            judges = None
        judges = [j.strip() for j in judges if j.strip()] if judges else None

        source_url = _opt_str(item.get("source_url"))
        if source_url and not re.match(r"^https?://", source_url):
            entry_problems.append(f"source_url '{source_url}' must start with http:// or https://")

        court = _opt_str(item.get("court"))
        if doc_type == "case" and not court:
            entry_problems.append("cases need a 'court'")

        if entry_problems:
            problems.extend(f"{where}: {p}" for p in entry_problems)
            continue

        entries.append(
            ManifestEntry(
                slug=slug,  # type: ignore[arg-type]
                file=file_path,  # type: ignore[arg-type]
                doc_type=doc_type,  # type: ignore[arg-type]
                jurisdiction=jurisdiction,  # type: ignore[arg-type]
                title=title,  # type: ignore[arg-type]
                source_name=source_name,  # type: ignore[arg-type]
                licence=licence,  # type: ignore[arg-type]
                status=status,
                short_title=_opt_str(item.get("short_title")),
                citation=_opt_str(item.get("citation")),
                court=court,
                decision_date=decision_date,
                year=year,
                suit_number=_opt_str(item.get("suit_number")),
                judges=judges,
                source_url=source_url,
                extra={k: v for k, v in item.items() if k not in KNOWN_FIELDS},
            )
        )

    if problems:
        raise ManifestError(problems)
    return entries
