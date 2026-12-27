
from pydantic import BaseModel
from typing import Any, Optional


class ExtractedTable(BaseModel):
    table_id: str
    page_number: Optional[int] = None
    caption: Optional[str] = None
    columns: list[str] = []
    rows: list[list[str]] = []
    markdown: Optional[str] = None


class DocumentExtraction(BaseModel):
    document_id: str
    filename: str
    file_type: str
    status: str

    page_count: Optional[int] = None

    text: str
    markdown: str

    tables: list[ExtractedTable] = []

    # Preserve the original Docling structure
    raw_structure: dict[str, Any] = {}
