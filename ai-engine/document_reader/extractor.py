
from pathlib import Path

from document_reader.ocr import create_converter


# Initialize once instead of loading models for every request
_converter = None


def get_converter():

    global _converter

    if _converter is None:
        _converter = create_converter()

    return _converter


def extract_document(file_path: str):

    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(
            f"Document not found: {file_path}"
        )

    converter = get_converter()

    # Process document
    result = converter.convert(str(path))

    # Get structured document
    document = result.document

    return {
        "document": document,
        "status": str(result.status),
        "text": document.export_to_text(),
        "markdown": document.export_to_markdown(),
        "raw_structure": document.export_to_dict()
    }
