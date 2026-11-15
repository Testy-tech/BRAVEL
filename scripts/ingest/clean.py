"""Text cleaning: whitespace, quotes, hyphenation, repeated page headers/footers, page numbers.

Line structure is preserved: section numbers, paragraph numbers and headings stay at line starts.
"""

from __future__ import annotations

import re
import unicodedata
from collections import Counter

_QUOTES = {
    "‘": "'", "’": "'", "‚": "'", "‛": "'", "′": "'",
    "“": '"', "”": '"', "„": '"', "‟": '"', "″": '"',
    "«": '"', "»": '"',
}
_INVISIBLE = dict.fromkeys(map(ord, "­​‌‍⁠﻿"), None)
_PAGE_NUMBER_RE = re.compile(
    r"^\s*(?:page\s*)?[-–—]?\s*\d{1,4}\s*[-–—]?(?:\s*(?:of|/)\s*\d{1,4})?\s*$",
    re.I,
)
_EDGE_LINES = 3  # lines at the top/bottom of each page checked for headers/footers


def _normalise_line_for_repeat(line: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"\d+", "#", line.strip().lower()))


def strip_page_furniture(pages: list[str]) -> str:
    """Remove repeated page headers/footers and bare page numbers from PDF pages, then join them."""
    page_lines = [[ln for ln in p.splitlines()] for p in pages]

    def edge_indices(lines: list[str]) -> list[int]:
        non_empty = [i for i, ln in enumerate(lines) if ln.strip()]
        return non_empty[:_EDGE_LINES] + non_empty[-_EDGE_LINES:]

    counts: Counter[str] = Counter()
    for lines in page_lines:
        seen = {_normalise_line_for_repeat(lines[i]) for i in edge_indices(lines)}
        counts.update(s for s in seen if s)

    threshold = max(3, int(len(pages) * 0.5 + 0.5))
    repeated = {line for line, n in counts.items() if len(pages) >= 3 and n >= threshold}

    cleaned_pages: list[str] = []
    for lines in page_lines:
        drop = set()
        for i in edge_indices(lines):
            if _PAGE_NUMBER_RE.match(lines[i]) or _normalise_line_for_repeat(lines[i]) in repeated:
                drop.add(i)
        cleaned_pages.append("\n".join(ln for i, ln in enumerate(lines) if i not in drop))
    return "\n".join(cleaned_pages)


def clean_text(text: str) -> str:
    text = unicodedata.normalize("NFKC", text)
    text = text.translate(_INVISIBLE)
    for src, dst in _QUOTES.items():
        text = text.replace(src, dst)
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t\f\v  -   　]+", " ", text)
    # Re-join words hyphenated across lines ("ten-\nancy" -> "tenancy"); only lower-case on both sides.
    text = re.sub(r"([a-z])-\n\s*([a-z])", r"\1\2", text)
    text = "\n".join(line.strip() for line in text.split("\n"))
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()
