"""Chunking: statutes per section, judgments per paragraph group, with a fallback.

Labels are only ever taken from the document's own numbering ("Section 13", "Paras 12-15").
When a judgment has no paragraph numbers we use "Passage N" so our own counting can never be
mistaken for the court's numbering in a citation.
"""

from __future__ import annotations

import math
import re
from dataclasses import dataclass, field

from config import (
    CASE_CHUNK_MAX_TOKENS,
    CASE_CHUNK_MIN_TOKENS,
    CASE_CHUNK_TARGET_TOKENS,
    CHARS_PER_TOKEN,
    FALLBACK_CHUNK_TOKENS,
    STATUTE_SECTION_MAX_TOKENS,
    STATUTE_SPLIT_TARGET_TOKENS,
)
from manifest import ManifestEntry

DASH = "–"  # en dash for ranges: "Paras 12–15", "Section 13(1)–(4)"


def estimate_tokens(text: str) -> int:
    return max(1, math.ceil(len(text) / CHARS_PER_TOKEN))


@dataclass
class Chunk:
    kind: str  # header | section | paragraphs | schedule | other
    label: str | None
    context: str
    content: str
    token_count: int = 0

    def __post_init__(self) -> None:
        self.content = self.content.strip()
        self.token_count = estimate_tokens(self.embedding_input)

    @property
    def embedding_input(self) -> str:
        return f"{self.context}\n\n{self.content}"


@dataclass
class ChunkResult:
    chunks: list[Chunk]
    strategy: str
    warnings: list[str] = field(default_factory=list)


def chunk_document(entry: ManifestEntry, text: str) -> ChunkResult:
    if entry.is_case:
        return chunk_case(entry, text)
    result = chunk_statute(entry, text)
    if result is None:
        result = chunk_fallback(entry, text)
        result.warnings.insert(
            0, "Could not detect numbered sections; used ~600-token passages on paragraph boundaries."
        )
    return result


# ---------------------------------------------------------------------------
# Shared helpers
# ---------------------------------------------------------------------------

_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?;:])\s+(?=[A-Z(\"'0-9])")


def _split_long_text(text: str, max_tokens: int) -> list[str]:
    """Split text that is too long into pieces on sentence (then word) boundaries."""
    if estimate_tokens(text) <= max_tokens:
        return [text]
    pieces: list[str] = []
    current = ""
    for sentence in _SENTENCE_SPLIT_RE.split(text):
        if estimate_tokens(sentence) > max_tokens:
            words = sentence.split(" ")
            sentence_parts, buf = [], ""
            for word in words:
                if buf and estimate_tokens(buf + " " + word) > max_tokens:
                    sentence_parts.append(buf)
                    buf = word
                else:
                    buf = f"{buf} {word}".strip()
            if buf:
                sentence_parts.append(buf)
        else:
            sentence_parts = [sentence]
        for part in sentence_parts:
            if current and estimate_tokens(current + " " + part) > max_tokens:
                pieces.append(current)
                current = part
            else:
                current = f"{current} {part}".strip()
    if current:
        pieces.append(current)
    return pieces


_PARA_START_RE = re.compile(r"^(?:\[\d{1,3}\]|\d{1,3}[.)])\s")


def split_paragraphs(text: str) -> list[str]:
    """Split text into paragraphs: blank lines first, then reflow hard-wrapped lines (PDF text)."""
    paragraphs: list[str] = []
    for block in re.split(r"\n\s*\n", text):
        lines = [ln.strip() for ln in block.split("\n") if ln.strip()]
        if not lines:
            continue
        longest = max(len(ln) for ln in lines)
        current: list[str] = []
        for i, line in enumerate(lines):
            if current and _PARA_START_RE.match(line):
                paragraphs.append(" ".join(current))
                current = []
            current.append(line)
            is_last = i == len(lines) - 1
            ends_sentence = bool(re.search(r"[.?!:\"']$", line))
            short_line = longest >= 50 and len(line) < 0.7 * longest
            next_starts_upper = not is_last and bool(re.match(r"[A-Z0-9(\[\"']", lines[i + 1]))
            if not is_last and ends_sentence and short_line and next_starts_upper:
                paragraphs.append(" ".join(current))
                current = []
        if current:
            paragraphs.append(" ".join(current))
    return [p for p in paragraphs if p.strip()]


def _group_passages(
    paragraphs: list[str], target: int, maximum: int, minimum: int, overlap: bool
) -> list[list[int]]:
    """Group paragraph indices into chunks of about `target` tokens (never above `maximum` unless one
    paragraph alone is larger). With overlap, each chunk starts with the previous chunk's last paragraph."""
    groups: list[list[int]] = []
    current: list[int] = []
    tokens = 0
    for i, para in enumerate(paragraphs):
        size = estimate_tokens(para)
        if current and (tokens + size > maximum and tokens >= minimum or tokens >= target):
            groups.append(current)
            last = current[-1]
            if overlap and estimate_tokens(paragraphs[last]) <= maximum // 2:
                current, tokens = [last], estimate_tokens(paragraphs[last])
            else:
                current, tokens = [], 0
        current.append(i)
        tokens += size
    if current and (not groups or current != groups[-1][-1:]):
        groups.append(current)
    return groups


def chunk_fallback(entry: ManifestEntry, text: str, context: str | None = None) -> ChunkResult:
    context = context or entry.title
    paragraphs: list[str] = []
    for para in split_paragraphs(text):
        paragraphs.extend(_split_long_text(para, FALLBACK_CHUNK_TOKENS))
    groups = _group_passages(
        paragraphs, FALLBACK_CHUNK_TOKENS, int(FALLBACK_CHUNK_TOKENS * 1.3), FALLBACK_CHUNK_TOKENS // 2, False
    )
    chunks = [
        Chunk("other", f"Passage {n}", context, "\n\n".join(paragraphs[i] for i in group))
        for n, group in enumerate(groups, start=1)
    ]
    return ChunkResult(chunks, "fallback")


# ---------------------------------------------------------------------------
# Statutes, constitution, regulations
# ---------------------------------------------------------------------------

_SECTION_RE = re.compile(r"^(\d{1,3})([A-Z]{0,2})\s?\.\s*(?:[—–-]\s*)?(.*)$")
_PART_RE = re.compile(r"^(PART|Part)\s+([IVXLC]+|\d{1,2}[A-Z]?)\b(?!\s+of\b)\s*[:.—–-]?\s*(.*)$")
_CHAPTER_RE = re.compile(r"^(CHAPTER|Chapter)\s+([IVXLC]+|\d{1,2})\b(?!\s+of\b)\s*[:.—–-]?\s*(.*)$")
_SCHEDULE_RE = re.compile(
    r"^(?:THE\s+)?(?:(?:FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|\d{1,2}(?:ST|ND|RD|TH)?)\s+)?"
    r"SCHEDULES?\b.*$"
    r"|^(?:(?:First|Second|Third|Fourth|Fifth|Sixth|Seventh|Eighth|Ninth|Tenth)\s+)?Schedules?\s*$"
)
_TOC_HEADING_RE = re.compile(r"^(arrangement of (sections|chapters|parts)|table of contents|contents)\b", re.I)
_SUBSECTION_RE = re.compile(r"^(?:\d{1,3}[A-Z]{0,2}\s?\.\s*(?:[—–-]\s*)?)?\((\d{1,3}[A-Z]?)\)")


@dataclass
class _SectionStart:
    line: int
    number: int
    suffix: str
    rest: str

    @property
    def label_number(self) -> str:
        return f"{self.number}{self.suffix}"


def _heading_title(text: str) -> str:
    text = text.strip(" .:-–—")
    if text.isupper():
        text = text.capitalize()
    return text


def _is_short_heading(line: str) -> bool:
    return bool(line) and len(line) <= 100


def _looks_like_heading(line: str) -> bool:
    """A marginal note / section heading: short, capitalised, no closing punctuation."""
    return (
        0 < len(line) <= 70
        and line[0].isupper()
        and not re.search(r"[.;:,]$", line)
        and not _SECTION_RE.match(line)
        and not _PART_RE.match(line)
        and not _CHAPTER_RE.match(line)
    )


def _find_section_runs(lines: list[str]) -> list[list[_SectionStart]]:
    """Find increasing runs of numbered section starts (1, 2, 3, 3A, 5 ...).

    Runs stay open in parallel: a numbered list inside a section ("1. ...", "2. ...") starts its
    own run without cutting off the real sections that follow it.
    """
    runs: list[list[_SectionStart]] = []
    for i, line in enumerate(lines):
        m = _SECTION_RE.match(line)
        if not m:
            continue
        start = _SectionStart(i, int(m.group(1)), m.group(2), m.group(3))
        fitting = [
            run for run in runs
            if (start.number == run[-1].number and start.suffix > run[-1].suffix)
            or run[-1].number < start.number <= run[-1].number + 3
        ]
        if fitting:
            # Prefer the run that continued most recently.
            max(fitting, key=lambda run: run[-1].line).append(start)
        elif start.number <= 2 and not start.suffix:
            runs.append([start])
    return runs


def _span_chars(lines: list[str], run: list[_SectionStart]) -> int:
    return sum(len(ln) for ln in lines[run[0].line : run[-1].line + 1])


def chunk_statute(entry: ManifestEntry, text: str) -> ChunkResult | None:
    lines = [ln.strip() for ln in text.split("\n")]
    runs = _find_section_runs(lines)
    if not runs:
        return None

    # The body is the run covering the most text; a table of contents is a short run before
    # it, and numbered lists inside sections or schedules are short runs within or after it.
    body = max(runs, key=lambda run: (_span_chars(lines, run), len(run)))
    if len(body) < 2:
        return None
    toc_runs = [run for run in runs if run is not body and run[-1].line < body[0].line]

    warnings: list[str] = []
    title = entry.title
    body_start = body[0].line

    # Schedules start at the first schedule heading after the last section start.
    schedule_starts = [
        i for i in range(body[-1].line + 1, len(lines))
        if lines[i] and len(lines[i]) <= 80 and _SCHEDULE_RE.match(lines[i])
    ]
    body_end = schedule_starts[0] if schedule_starts else len(lines)

    chunks: list[Chunk] = []

    # Header: long title, enactment words and commencement (text before section 1),
    # excluding any table of contents ("Arrangement of Sections").
    toc_start = None
    for i in range(body_start):
        if _TOC_HEADING_RE.match(lines[i]):
            toc_start = i
            break
    if toc_start is None and toc_runs:
        toc_start = toc_runs[0][0].line
    if toc_start is not None:
        toc_end = toc_start
        for i in range(toc_start, body_start):
            line = lines[i]
            if not line:
                continue
            if (
                _SECTION_RE.match(line)
                or _PART_RE.match(line)
                or _CHAPTER_RE.match(line)
                or _SCHEDULE_RE.match(line)
                or _TOC_HEADING_RE.match(line)
                or len(line) <= 60
            ):
                toc_end = i + 1
            else:
                break
        preamble_idx = list(range(toc_start)) + list(range(toc_end, body_start))
        warnings.append(f"Skipped table of contents ({toc_end - toc_start} lines) when chunking.")
    else:
        preamble_idx = list(range(body_start))

    def structure_from(i: int) -> tuple[str | None, bool]:
        """Return a structure label for a Part/Chapter line at i, and whether i+1 is its title line."""
        for regex, word in ((_CHAPTER_RE, "Chapter"), (_PART_RE, "Part")):
            m = regex.match(lines[i]) if _is_short_heading(lines[i]) else None
            if m:
                name = f"{word} {m.group(2)}"
                inline_title = _heading_title(m.group(3))
                next_line = lines[i + 1] if i + 1 < len(lines) else ""
                uses_next = (
                    not inline_title
                    and bool(next_line)
                    and len(next_line) <= 80
                    and next_line.isupper()
                    and not _SECTION_RE.match(next_line)
                )
                heading_title = inline_title or (_heading_title(next_line) if uses_next else "")
                return (f"{name} — {heading_title}" if heading_title else name), uses_next
        return None, False

    # Header chunk from the preamble; Part/Chapter headings before section 1 set the structure.
    chapter: str | None = None
    part: str | None = None
    kept: list[str] = []
    skip: set[int] = set()
    for i in preamble_idx:
        if i in skip:
            continue
        label, uses_next = structure_from(i)
        if label:
            if label.startswith("Chapter"):
                chapter, part = label, None
            else:
                part = label
            if uses_next:
                skip.add(i + 1)
            continue
        kept.append(lines[i])

    # A marginal note just before section 1 ("Short title") belongs to section 1.
    carried_heading: str | None = None
    non_empty = [ln for ln in kept if ln]
    if len(non_empty) >= 2 and _looks_like_heading(non_empty[-1]) and re.search(r"[.;:]$", non_empty[-2]):
        carried_heading = non_empty[-1]
        idx = len(kept) - 1 - kept[::-1].index(carried_heading)
        kept = kept[:idx]
    preamble = "\n".join(kept).strip()
    if len(preamble) >= 40:
        chunks.append(Chunk("header", "Long title and commencement", title, preamble))

    for n, start in enumerate(body):
        end = body[n + 1].line if n + 1 < len(body) else body_end
        content_lines: list[str] = []
        next_chapter, next_part = chapter, part
        skip_next = False
        for i in range(start.line, end):
            if skip_next:
                skip_next = False
                continue
            label, uses_next = structure_from(i) if i > start.line else (None, False)
            if label:
                if label.startswith("Chapter"):
                    next_chapter, next_part = label, None
                else:
                    next_part = label
                skip_next = uses_next
                continue
            content_lines.append(lines[i])

        # A short trailing line after a complete sentence is usually the next section's
        # marginal note ("Notice to quit"), so move it forward.
        trailing_heading = None
        non_empty = [ln for ln in content_lines if ln]
        if n + 1 < len(body) and len(non_empty) >= 2:
            last, before = non_empty[-1], non_empty[-2]
            if _looks_like_heading(last) and re.search(r"[.;:]$", before):
                trailing_heading = last
                idx = len(content_lines) - 1 - content_lines[::-1].index(last)
                content_lines = content_lines[:idx]

        section_text = "\n".join(content_lines).strip()
        if carried_heading:
            section_text = f"{carried_heading}\n{section_text}"
        carried_heading = trailing_heading

        label = f"Section {start.label_number}"
        context = " · ".join(x for x in (title, chapter, part, label) if x)
        chunks.extend(_section_chunks(start.label_number, label, context, section_text, title, chapter, part))
        chapter, part = next_chapter, next_part

    # Schedules
    for n, s_start in enumerate(schedule_starts):
        s_end = schedule_starts[n + 1] if n + 1 < len(schedule_starts) else len(lines)
        heading = _heading_title(lines[s_start]).split(" — ")[0]
        heading = re.sub(r"\s*[—–-].*$", "", heading) or "Schedule"
        heading = heading.title()
        schedule_text = "\n".join(lines[s_start:s_end]).strip()
        pieces = _split_long_text_by_paragraphs(schedule_text, STATUTE_SPLIT_TARGET_TOKENS)
        for k, piece in enumerate(pieces, start=1):
            label = heading if len(pieces) == 1 else f"{heading} (part {k} of {len(pieces)})"
            chunks.append(Chunk("schedule", label, f"{title} · {heading}", piece))

    return ChunkResult(chunks, "statute", warnings)


def _split_long_text_by_paragraphs(text: str, target: int) -> list[str]:
    paragraphs: list[str] = []
    for para in re.split(r"\n\s*\n|\n(?=\(\w{1,4}\)\s)", text):
        paragraphs.extend(_split_long_text(para.strip(), target))
    paragraphs = [p for p in paragraphs if p]
    groups = _group_passages(paragraphs, target, int(target * 1.4), target // 2, False)
    return ["\n".join(paragraphs[i] for i in g) for g in groups] or [text]


def _section_chunks(
    number: str, label: str, context: str, text: str, title: str, chapter: str | None, part: str | None
) -> list[Chunk]:
    if estimate_tokens(text) <= STATUTE_SECTION_MAX_TOKENS:
        return [Chunk("section", label, context, text)]

    # Split at subsection boundaries: "(1)", "(2)" ... at line starts.
    lines = text.split("\n")
    groups: list[tuple[str | None, list[str]]] = []
    for line in lines:
        m = _SUBSECTION_RE.match(line)
        if m or not groups:
            groups.append((m.group(1) if m else None, [line]))
        else:
            groups[-1][1].append(line)

    numbered = [g for g in groups if g[0]]
    chunks: list[Chunk] = []
    if len(numbered) >= 2:
        current: list[tuple[str | None, list[str]]] = []
        tokens = 0
        batches: list[list[tuple[str | None, list[str]]]] = []
        for group in groups:
            size = estimate_tokens("\n".join(group[1]))
            if current and tokens + size > STATUTE_SPLIT_TARGET_TOKENS * 1.4:
                batches.append(current)
                current, tokens = [], 0
            current.append(group)
            tokens += size
        if current:
            batches.append(current)
        for batch in batches:
            subs = [g[0] for g in batch if g[0]]
            if not subs:
                sub_label = label
            elif len(subs) == 1:
                sub_label = f"Section {number}({subs[0]})"
            else:
                sub_label = f"Section {number}({subs[0]}){DASH}({subs[-1]})"
            batch_text = "\n".join(line for g in batch for line in g[1])
            for piece in _split_long_text_by_paragraphs(batch_text, STATUTE_SECTION_MAX_TOKENS):
                sub_context = " · ".join(x for x in (title, chapter, part, sub_label) if x)
                chunks.append(Chunk("section", sub_label, sub_context, piece))
        return chunks

    pieces = _split_long_text_by_paragraphs(text, STATUTE_SPLIT_TARGET_TOKENS)
    for k, piece in enumerate(pieces, start=1):
        part_label = f"{label} (part {k} of {len(pieces)})"
        sub_context = " · ".join(x for x in (title, chapter, part, part_label) if x)
        chunks.append(Chunk("section", part_label, sub_context, piece))
    return chunks


# ---------------------------------------------------------------------------
# Judgments
# ---------------------------------------------------------------------------

_PARA_NUMBER_RE = re.compile(r"^(?:\[(\d{1,3})\]|(\d{1,3})[.)])\s+")
# Start of a (new) judicial opinion: "SAMPLE, JSC:", "Okoro JCA:", "JUDGMENT (Delivered by ...)".
_OPINION_START_RE = re.compile(
    r"^(?:[A-Z][A-Za-z.'\- ]{1,60},?\s+(?:JSC|JCA|CJN|PCA|CJ|JJ|J)\b\s*[:(-]"
    r"|(?:LEAD\s+|CONCURRING\s+|DISSENTING\s+)?(?:JUDGMENT|RULING|OPINION)\b)",
)


def _case_context(entry: ManifestEntry) -> str:
    year = str(entry.year) if entry.year else None
    return " · ".join(x for x in (entry.title, entry.court, year) if x)


def _case_header(entry: ManifestEntry) -> str:
    date = entry.decision_date
    fields = [
        ("Case", entry.title),
        ("Court", entry.court),
        ("Date of decision", f"{date.day} {date:%B %Y}" if date else None),
        ("Suit number", entry.suit_number),
        ("Judges", ", ".join(entry.judges) if entry.judges else None),
        ("Citation", entry.citation),
    ]
    return "\n".join(f"{name}: {value}" for name, value in fields if value)


def chunk_case(entry: ManifestEntry, text: str) -> ChunkResult:
    context = _case_context(entry)
    warnings: list[str] = []
    chunks = [Chunk("header", "Case details", context, _case_header(entry))]

    raw_paragraphs = split_paragraphs(text)
    if not raw_paragraphs:
        warnings.append("No text found in the judgment body.")
        return ChunkResult(chunks, "case", warnings)

    # Detect the court's own paragraph numbering (1, 2, 3 ... at paragraph starts).
    numbers: list[int | None] = []
    expected, found = 1, 0
    for para in raw_paragraphs:
        m = _PARA_NUMBER_RE.match(para)
        value = int(m.group(1) or m.group(2)) if m else None
        if value is not None and expected <= value <= expected + 1:
            numbers.append(value)
            expected, found = value + 1, found + 1
        else:
            numbers.append(None)
    numbered = found >= 3 and found >= 0.3 * len(raw_paragraphs)

    # Unnumbered paragraphs after a numbered one continue it (e.g. a quoted passage), until a new
    # opinion starts ("DEMONSTRATION, JSC: I agree..."), which the court's numbering does not cover.
    para_numbers: list[int | None] = []
    current_number: int | None = None
    for para, value in zip(raw_paragraphs, numbers):
        if value is None and _OPINION_START_RE.match(para):
            current_number = None
        elif numbered and value is not None:
            current_number = value
        para_numbers.append(current_number if numbered else None)

    paragraphs: list[str] = []
    numbers_for: list[int | None] = []
    for para, number in zip(raw_paragraphs, para_numbers):
        for piece in _split_long_text(para, CASE_CHUNK_MAX_TOKENS):
            paragraphs.append(piece)
            numbers_for.append(number)

    groups = _group_passages(
        paragraphs, CASE_CHUNK_TARGET_TOKENS, CASE_CHUNK_MAX_TOKENS, CASE_CHUNK_MIN_TOKENS, overlap=True
    )
    for n, group in enumerate(groups, start=1):
        nums = sorted({numbers_for[i] for i in group if numbers_for[i] is not None})
        if nums:
            label = f"Para {nums[0]}" if len(nums) == 1 else f"Paras {nums[0]}{DASH}{nums[-1]}"
        else:
            label = f"Passage {n}"
        chunks.append(Chunk("paragraphs", label, context, "\n\n".join(paragraphs[i] for i in group)))

    if not numbered:
        warnings.append("No paragraph numbering detected; passages are labelled 'Passage N'.")
    return ChunkResult(chunks, "case", warnings)
