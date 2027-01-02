"""Web API of the AI engine. See docs/ai-engine-api.md in the project root."""

import logging
import os
from concurrent.futures import ThreadPoolExecutor
from typing import Annotated

from fastapi import APIRouter, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from api_schemas import (
    DocumentContent,
    ErrorBody,
    EvaluationJob,
    EvaluationResult,
    Information
)
from document_reader.upload import (
    read_content,
    read_upload,
    upload_content,
    upload_extension
)
from evaluation_framework_engine.routes import Service, http_errors
from evaluation_framework_engine.routes import router as framework_router
from evaluation_framework_engine.schemas import (
    EvaluationFramework,
    EvaluationMode
)
from evaluation_jobs import jobs
from information_extractor import extractor, process_information
from information_extractor.extractor import (
    DocumentTooLongError,
    prepare_document
)
from proposal_evaluator import evaluate_proposal
from reviewer_advisor.routes import router as advice_router


logger = logging.getLogger("uvicorn.error")

app = FastAPI(
    title="Proposal AI Engine",
    description="Reads event proposals, extracts their details and scores "
    "them. The guide is docs/ai-engine-api.md.",
    version="1.0.0",
    responses={"4XX": {"model": ErrorBody}, "5XX": {"model": ErrorBody}}
)

# Only for development, when a browser calls the engine without the backend
_origins = os.getenv("CORS_ORIGINS", "").replace(" ", "")

if _origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_origins.split(","),
        # The frontend sends credentials: 'include' with every request
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"]
    )


@app.exception_handler(StarletteHTTPException)
def http_error(_request, error: StarletteHTTPException):

    return JSONResponse(
        {"detail": error.detail, "message": error.detail},
        error.status_code,
        headers=error.headers
    )


@app.exception_handler(RequestValidationError)
def malformed_request(_request, error: RequestValidationError):

    # The input is left out: it can be a whole file
    detail = [
        {key: item[key] for key in ("type", "loc", "msg")}
        for item in error.errors()
    ]
    message = "; ".join(
        f"{'.'.join(map(str, item['loc'][1:])) or 'body'}: {item['msg']}"
        for item in detail
    )

    return JSONResponse({"detail": detail, "message": message}, 422)


@app.get("/health", tags=["Health"])
def health():

    return {
        "status": "healthy",
        "groq_configured": extractor.client is not None
    }


def _require_ai() -> None:
    """Fail before the slow reading step, not after it."""

    if extractor.client is None:
        raise HTTPException(503, "The Groq API key is not configured.")


def _require_text(document_data: dict) -> dict:

    if not prepare_document(document_data).strip():
        raise HTTPException(422, "No text was found in the document.")

    return document_data


def _select_framework(
    frameworks: Service,
    evaluation_mode: EvaluationMode | None,
    framework_id: str | None
) -> EvaluationFramework | None:

    if evaluation_mode:
        with http_errors():
            return frameworks.select(evaluation_mode, framework_id)

    if framework_id:
        raise HTTPException(400, "Send evaluation_mode with framework_id.")

    return None


def _evaluate(
    document_data: dict, framework: EvaluationFramework | None
) -> dict:

    _require_text(document_data)

    try:
        # The two steps are independent, so run them together
        with ThreadPoolExecutor(2) as pool:
            information = pool.submit(process_information, document_data)
            evaluation = pool.submit(
                evaluate_proposal, document_data, framework=framework
            )
            return {
                "information": information.result(),
                "evaluation": evaluation.result()
            }
    except DocumentTooLongError as error:
        raise HTTPException(422, str(error)) from error
    except Exception as error:
        logger.exception("Could not evaluate the document")
        raise HTTPException(
            502, "The AI service could not evaluate the document. Try again."
        ) from error


@app.post("/evaluate", tags=["Evaluations"], response_model=EvaluationResult)
def evaluate(
    frameworks: Service,
    file: UploadFile = File(...),
    evaluation_mode: Annotated[EvaluationMode | None, Form()] = None,
    framework_id: Annotated[str | None, Form()] = None
):
    """Evaluate and wait for the result, which takes minutes.

    Used by the NestJS backend, which has its own queue. Without
    evaluation_mode, the built-in yes/no checks are used.
    """

    upload_extension(file)
    framework = _select_framework(frameworks, evaluation_mode, framework_id)
    _require_ai()

    return _evaluate(read_upload(file), framework)


router = APIRouter(prefix="/api/v1")


@router.post(
    "/documents/read", tags=["Documents"], response_model=DocumentContent
)
def read(file: UploadFile):
    """Engine 1: the text and tables of a document, without using AI."""

    return read_upload(file)


@router.post(
    "/information/extract", tags=["Documents"], response_model=Information
)
def extract(file: UploadFile):
    """Engine 2: the organizer, budget, timeline... without a score."""

    upload_extension(file)
    _require_ai()
    document_data = _require_text(read_upload(file))

    try:
        return process_information(document_data)
    except DocumentTooLongError as error:
        raise HTTPException(422, str(error)) from error
    except Exception as error:
        logger.exception("Could not extract the information")
        raise HTTPException(
            502, "The AI service could not read the document. Try again."
        ) from error


@router.post("/evaluations", tags=["Evaluations"], status_code=202)
def start_evaluation(
    frameworks: Service,
    file: UploadFile,
    evaluation_mode: Annotated[EvaluationMode | None, Form()] = None,
    framework_id: Annotated[str | None, Form()] = None
) -> EvaluationJob:
    """Start an evaluation and answer at once. Read it with its id."""

    extension = upload_extension(file)
    framework = _select_framework(frameworks, evaluation_mode, framework_id)
    _require_ai()

    # The upload is closed after this request, so keep its content
    content = upload_content(file)

    return jobs.start(
        file.filename,
        lambda: _evaluate(read_content(content, extension), framework)
    )


@router.get("/evaluations/{evaluation_id}", tags=["Evaluations"])
def get_evaluation(evaluation_id: str) -> EvaluationJob:
    """Ask again every few seconds until status is completed or failed."""

    job = jobs.get(evaluation_id)

    if job is None:
        raise HTTPException(404, "Evaluation not found.")

    return job


app.include_router(router)
app.include_router(framework_router)
app.include_router(advice_router)
