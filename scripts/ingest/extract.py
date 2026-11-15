"""Text extraction from PDF, HTML, DOCX and TXT files."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from config import SCANNED_PDF_MIN_CHARS_PER_PAGE


class ExtractionError(Exception):
    """The file could not be read."""


class NeedsOcr(ExtractionError):
    """The PDF has (almost) no text layer: probably scanned."""


@dataclass
class Extracted:
    text: str
    pages: list[str] | None  # PDF pages, used to remove repeated headers/footers
    fmt: str


def extract(path: Path) -> Extracted:
    suffix = path.suffix.lower()
    if suffix == ".pdf":
        return _extract_pdf(path)
    if suffix in (".html", ".htm"):
        return Extracted(_extract_html(path.read_bytes()), None, "html")
    if suffix == ".docx":
        return Extracted(_extract_docx(path), None, "docx")
    if suffix == ".txt":
        return Extracted(_read_text(path), None, "txt")
    raise ExtractionError(f"Unsupported file type: {suffix}")


def _read_text(path: Path) -> str:
    data = path.read_bytes()
    for encoding in ("utf-8-sig", "cp1252", "latin-1"):
        try:
            return data.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise ExtractionError("Could not decode text file")


def _extract_pdf(path: Path) -> Extracted:
    from pypdf import PdfReader
    from pypdf.errors import PdfReadError

    try:
        reader = PdfReader(str(path))
        if reader.is_encrypted and not reader.decrypt(""):
            raise ExtractionError("PDF is password-protected")
        pages = [(page.extract_text() or "") for page in reader.pages]
    except PdfReadError as exc:
        raise ExtractionError(f"Could not read PDF: {exc}") from exc

    if not pages:
        raise ExtractionError("PDF has no pages")
    chars = sum(len(re.sub(r"\s+", "", p)) for p in pages)
    if chars / len(pages) < SCANNED_PDF_MIN_CHARS_PER_PAGE:
        raise NeedsOcr(
            f"PDF has almost no text ({chars} characters over {len(pages)} pages): "
            "it is probably scanned and needs OCR. Skipped."
        )
    return Extracted("\n".join(pages), pages, "pdf")


# Elements that never contain document content.
_DROP_TAGS = [
    "script", "style", "noscript", "template", "nav", "header", "footer", "aside",
    "form", "button", "svg", "iframe", "select", "input", "menu", "dialog",
]
_DROP_ROLES = {"navigation", "banner", "contentinfo", "search", "complementary", "dialog"}
_DROP_CLASS_RE = re.compile(
    r"(^|[\s_-])(nav|navbar|menu|breadcrumb|footer|header|sidebar|cookie|banner|share|social|skip)([\s_-]|$)",
    re.I,
)
_BLOCK_TAGS = [
    "p", "div", "section", "article", "main", "li", "ul", "ol", "dl", "dt", "dd", "table",
    "tr", "blockquote", "pre", "h1", "h2", "h3", "h4", "h5", "h6", "hr", "figure", "figcaption",
]


def _extract_html(data: bytes) -> str:
    from bs4 import BeautifulSoup

    soup = BeautifulSoup(data, "lxml")
    for tag in soup.find_all(_DROP_TAGS):
        tag.decompose()
    for tag in soup.find_all(attrs={"role": True}):
        if tag.attrs is not None and str(tag.get("role", "")).lower() in _DROP_ROLES:
            tag.decompose()
    for tag in soup.find_all(True):
        if tag.attrs is None:
            continue
        class_list = tag.get("class") or []
        if any(c.startswith("akn") for c in class_list):
            continue  # Akoma Ntoso markup (NigeriaLII / Laws.Africa) is document content
        classes = " ".join(class_list) + " " + str(tag.get("id") or "")
        if tag.name not in ("body", "html", "main", "article") and _DROP_CLASS_RE.search(classes):
            tag.decompose()

    root = (
        soup.find("main")
        or soup.find(attrs={"role": "main"})
        or soup.find("article")
        or soup.find(class_=re.compile(r"akn-akomaNtoso|content__html|judgment|document-content", re.I))
        or soup.body
        or soup
    )

    # Keep inline text together; put line breaks only around block elements.
    for br in root.find_all("br"):
        br.replace_with("\n")
    for tag in root.find_all(_BLOCK_TAGS):
        tag.insert_before("\n\n")
        tag.insert_after("\n\n")
    for cell in root.find_all(["td", "th"]):
        cell.insert_after(" | ")
    return root.get_text()


def _extract_docx(path: Path) -> str:
    from docx import Document
    from docx.table import Table
    from docx.text.paragraph import Paragraph

    try:
        document = Document(str(path))
    except Exception as exc:  # python-docx raises several exception types for bad files
        raise ExtractionError(f"Could not read DOCX: {exc}") from exc

    blocks: list[str] = []
    for element in document.element.body.iterchildren():
        tag = element.tag.rsplit("}", 1)[-1]
        if tag == "p":
            blocks.append(Paragraph(element, document).text)
        elif tag == "tbl":
            for row in Table(element, document).rows:
                blocks.append(" | ".join(cell.text.strip() for cell in row.cells))
    return "\n\n".join(blocks)
