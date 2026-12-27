
from pathlib import Path

from document_reader.schemas import (
    DocumentExtraction,
    ExtractedTable
)

from document_reader.table_extractor import extract_tables


def normalize_document(document_id, filename, extraction):

    document = extraction["document"]

    # Extract tables
    tables_data = extract_tables(document)

    # Convert tables into Pydantic models
    tables = [
        ExtractedTable(**table)
        for table in tables_data
    ]

    # Count pages
    page_count = len(document.pages)

    # Build standardized response
    result = DocumentExtraction(
        document_id=document_id,
        filename=filename,
        file_type=Path(filename).suffix.lower(),
        status=extraction["status"],
        page_count=page_count,
        text=extraction["text"],
        markdown=extraction["markdown"],
        tables=tables,
        raw_structure=extraction["raw_structure"]
    )

    return result
