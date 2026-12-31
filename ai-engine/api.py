"""Web API for the whole pipeline. The NestJS backend calls POST /evaluate."""

import logging
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock

from fastapi import FastAPI, File, HTTPException, UploadFile

from document_reader.main import (
    ALLOWED_EXTENSIONS,
    MAX_FILE_SIZE,
    read_document
)
from information_extractor import process_information
from information_extractor.extractor import client, prepare_document
from proposal_evaluator import evaluate_proposal
from sponsorship_recommender import recommend_sponsorship
from sponsorship_recommender.schemas import RecommendRequest


logger = logging.getLogger("uvicorn.error")

app = FastAPI(title="Proposal AI Engine", version="1.0.0")

# Docling uses a lot of CPU and memory, so read one document at a time
_reader_lock = Lock()


@app.get("/health")
def health():

    return {
        "status": "healthy",
        "gemini_configured": client is not None
    }


@app.post("/evaluate")
def evaluate(file: UploadFile = File(...)):

    extension = Path(file.filename or "").suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, "Unsupported document format.")

    # Fail before the slow reading step, not after it
    if client is None:
        raise HTTPException(503, "The Gemini API key is not configured.")

    content = file.file.read(MAX_FILE_SIZE + 1)

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(413, "The file is larger than 50 MB.")

    try:
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / f"document{extension}"
            path.write_bytes(content)
            with _reader_lock:
                document_data = read_document(str(path))
    except Exception as error:
        logger.exception("Could not read the document")
        raise HTTPException(
            422, "The document could not be read. Check that it opens."
        ) from error

    if not prepare_document(document_data).strip():
        raise HTTPException(422, "No text was found in the document.")

    try:
        # The two steps are independent, so wait for Gemini only once
        with ThreadPoolExecutor(2) as pool:
            information = pool.submit(process_information, document_data)
            evaluation = pool.submit(evaluate_proposal, document_data)
            return {
                "information": information.result(),
                "evaluation": evaluation.result()
            }
    except Exception as error:
        logger.exception("Could not evaluate the document")
        raise HTTPException(
            502, "The AI service could not evaluate the document. Try again."
        ) from error


@app.post("/recommend-sponsorship")
def recommend(request: RecommendRequest):
    """On-demand Grab Cambodia sponsorship recommendation (hybrid + rules fallback)."""
    try:
        return recommend_sponsorship(
            information=request.information,
            evaluation=request.evaluation,
            company_config=request.company_config,
            mode=request.mode,
            reference_date=request.reference_date,
        )
    except ValueError as error:
        raise HTTPException(422, str(error)) from error
    except Exception as error:
        logger.exception("Could not generate sponsorship recommendation")
        raise HTTPException(
            502, "The AI service could not generate a sponsorship recommendation."
        ) from error
