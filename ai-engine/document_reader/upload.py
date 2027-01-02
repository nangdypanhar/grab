"""Read an uploaded file, shared by every endpoint that accepts a document."""

import logging
import tempfile
from pathlib import Path
from threading import Lock

from fastapi import HTTPException, UploadFile

from document_reader.main import (
    ALLOWED_EXTENSIONS,
    MAX_FILE_SIZE,
    read_document
)


logger = logging.getLogger("uvicorn.error")

# Docling uses a lot of CPU and memory, so read one document at a time
_reader_lock = Lock()


def upload_extension(file: UploadFile) -> str:

    extension = Path(file.filename or "").suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, "Unsupported document format.")

    return extension


def upload_content(file: UploadFile) -> bytes:

    content = file.file.read(MAX_FILE_SIZE + 1)

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(413, "The file is larger than 50 MB.")

    if not content:
        raise HTTPException(422, "The file is empty.")

    return content


def read_content(content: bytes, extension: str) -> dict:
    """Return the text and tables of a document (see read_document)."""

    try:
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / f"document{extension}"
            path.write_bytes(content)
            with _reader_lock:
                return read_document(str(path))
    except Exception as error:
        logger.exception("Could not read the document")
        raise HTTPException(
            422, "The document could not be read. Check that it opens."
        ) from error


def read_upload(file: UploadFile) -> dict:

    extension = upload_extension(file)

    return read_content(upload_content(file), extension)
