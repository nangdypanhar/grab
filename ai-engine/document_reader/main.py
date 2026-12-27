from pathlib import Path
import uuid

from fastapi import FastAPI, UploadFile, File, HTTPException

from document_reader.extractor import extract_document
from document_reader.normalizer import normalize_document
from document_reader.table_extractor import extract_tables


def split_by_page(text_node: dict) -> list[dict]:
    """Return a text node as {"page", "text"} blocks, one per page.

    Docling joins a paragraph that continues onto the next page into a
    single node; ``charspan`` tells which characters came from which page.
    """

    prov = text_node.get("prov", [])
    text = text_node.get("orig") or text_node.get("text") or ""

    if len({item["page_no"] for item in prov}) <= 1:
        return [{"page": item["page_no"], "text": text} for item in prov[:1]]

    blocks = []
    for index, item in enumerate(prov):
        # Slice up to the next span so that no characters are lost
        start = item["charspan"][0] if index else 0
        end = (
            prov[index + 1]["charspan"][0]
            if index + 1 < len(prov)
            else len(text)
        )
        part = text[start:end].strip()
        if part:
            blocks.append({"page": item["page_no"], "text": part})

    return blocks


def read_document(file_path: str) -> dict:
    """Read a document file and return it in the format expected by
    ``information_extractor.process_information`` (text_content + tables).

    The result dict contains:
        text_content: list of {"page": int, "text": str}
        tables:       list of {"table_id": str, "page": int, "data": list[list[str]]}
    """

    # Run document extraction (docling pipeline)
    extraction = extract_document(file_path)

    # Build text_content: per-page text blocks from the raw structure
    text_content = []
    for text_node in extraction["raw_structure"].get("texts", []):
        text_content.extend(split_by_page(text_node))

    # Fallback: whole document text on page 1 if nothing page-specific
    if not text_content and extraction["text"].strip():
        text_content.append({"page": 1, "text": extraction["text"]})

    # Build tables from the extracted document
    tables = []
    for table in extract_tables(extraction["document"]):
        columns = table["columns"]
        rows = table["rows"]

        # Keep the header row, unless the names are just the 0..n-1
        # defaults used when a table has no detected header
        if columns != [str(i) for i in range(len(columns))]:
            rows = [columns, *rows]

        tables.append(
            {
                "table_id": table["table_id"],
                "page": table["page_number"] or 1,
                "data": rows,
            }
        )

    return {
        "text_content": text_content,
        "tables": tables,
    }


app = FastAPI(
    title="Universal Document Extraction Engine",
    description="Extract text and tables from documents",
    version="1.0.0"
)


# Storage directories
UPLOAD_DIR = Path("uploads")
OUTPUT_DIR = Path("outputs")

UPLOAD_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)


# Supported file extensions
ALLOWED_EXTENSIONS = {
    ".pdf",
    ".docx",
    ".pptx",
    ".xlsx",
    ".html",
    ".htm",
    ".txt",
    ".csv",
    ".png",
    ".jpg",
    ".jpeg",
    ".tiff",
    ".bmp"
}

MAX_FILE_SIZE = 50 * 1024 * 1024  # 50 MB


@app.get("/")
def home():

    return {
        "message": "Document Extraction Engine is running",
        "version": "1.0.0"
    }


@app.get("/health")
def health():

    return {"status": "healthy"}


@app.post("/extract")
def extract(file: UploadFile = File(...)):

    # Validate file extension
    extension = Path(file.filename or "").suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported document format"
        )

    # Read and validate upload size
    content = file.file.read(MAX_FILE_SIZE + 1)

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File exceeds 50 MB limit"
        )

    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty"
        )

    # Generate safe unique filename
    document_id = str(uuid.uuid4())

    input_path = UPLOAD_DIR / f"{document_id}{extension}"

    try:

        # Save uploaded document
        input_path.write_bytes(content)

        # Run extraction
        extraction = extract_document(str(input_path))

        # Normalize extracted data, reporting the original file name
        # rather than the temporary storage name
        result = normalize_document(
            document_id,
            Path(file.filename).name,
            extraction
        )

        # Save JSON output
        output_path = OUTPUT_DIR / f"{document_id}.json"

        output_path.write_text(
            result.model_dump_json(indent=2),
            encoding="utf-8"
        )

        # Return structured JSON
        return result

    except Exception as error:

        raise HTTPException(
            status_code=500,
            detail=f"Document processing failed: {str(error)}"
        )

    finally:

        # Remove temporary uploaded document
        if input_path.exists():
            input_path.unlink()
