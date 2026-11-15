"""Pipeline configuration. Keep EMBEDDING_MODEL / EMBEDDING_DIM in sync with src/config/embeddings.ts."""

from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = REPO_ROOT / "data"
DEFAULT_MANIFEST = DATA_DIR / "manifest.yaml"
PREVIEW_DIR = DATA_DIR / "preview"

# Embeddings (Voyage AI). Stored on every chunk so the library can be re-embedded later.
EMBEDDING_MODEL = "voyage-4"
EMBEDDING_DIM = 1024
EMBED_BATCH_SIZE = 64  # texts per Voyage request
EMBED_BATCH_MAX_TOKENS = 100_000  # estimated tokens per Voyage request (well under API limits)

# Database writes
DB_BATCH_SIZE = 100  # chunk rows per insert

# Chunk size targets, in estimated tokens (about 4 characters per token for legal English).
CHARS_PER_TOKEN = 4
STATUTE_SECTION_MAX_TOKENS = 1000  # longer sections are split at subsection boundaries
STATUTE_SPLIT_TARGET_TOKENS = 700
CASE_CHUNK_MIN_TOKENS = 400
CASE_CHUNK_TARGET_TOKENS = 600
CASE_CHUNK_MAX_TOKENS = 800
FALLBACK_CHUNK_TOKENS = 600

# Extraction
SCANNED_PDF_MIN_CHARS_PER_PAGE = 100  # below this average, a PDF is treated as scanned (needs OCR)
SUPPORTED_EXTENSIONS = {".pdf", ".html", ".htm", ".docx", ".txt"}

# Bump when extraction/cleaning/chunking logic changes, so unchanged files are re-chunked.
PIPELINE_VERSION = 1
