"""Framework endpoints. api.py adds them to the engine's web API."""

from contextlib import contextmanager
from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from document_reader.upload import read_upload, upload_extension
from information_extractor import extractor

from .errors import (
    FrameworkError,
    FrameworkExtractionError,
    FrameworkNotFoundError,
    FrameworkSelectionError,
    FrameworkSourceError,
    FrameworkStateError,
    InvalidFrameworkError
)
from .schemas import (
    EvaluationFramework,
    FrameworkInput,
    FrameworkResponse,
    FrameworkSummary,
    FrameworkValidationResult
)
from .services.framework_service import FrameworkService, get_framework_service


_STATUS_CODES = {
    FrameworkSelectionError: 400,
    FrameworkNotFoundError: 404,
    FrameworkStateError: 409,
    FrameworkSourceError: 422,
    InvalidFrameworkError: 422,
    FrameworkExtractionError: 502
}

MAX_INSTRUCTIONS = 50_000

Service = Annotated[FrameworkService, Depends(get_framework_service)]

router = APIRouter(prefix="/api/v1/frameworks", tags=["Frameworks"])


@contextmanager
def http_errors():
    """Turn framework errors into HTTP errors. "detail" is always a string."""

    try:
        yield
    except FrameworkError as error:
        detail = str(error)
        if isinstance(error, InvalidFrameworkError):
            detail = " ".join([detail, *error.validation.errors])
        raise HTTPException(_STATUS_CODES[type(error)], detail) from error


@router.get("")
def list_frameworks(service: Service) -> list[FrameworkSummary]:
    """Those with an approved_version can be used to evaluate."""

    with http_errors():
        return service.list_all()


@router.get("/default")
def get_default(service: Service) -> FrameworkResponse:

    with http_errors():
        return service.get_default()


@router.post("/extract", status_code=201)
def extract_framework(
    service: Service,
    file: Annotated[UploadFile | None, File()] = None,
    instructions: Annotated[
        str | None, Form(max_length=MAX_INSTRUCTIONS)
    ] = None,
    framework_name: Annotated[str | None, Form(max_length=200)] = None
) -> FrameworkResponse:
    """Send either a guideline document or written instructions."""

    if (file is None) == (not instructions):
        raise HTTPException(400, "Send either a file or instructions.")

    if file:
        upload_extension(file)

    # Fail before the slow reading step, not after it
    if extractor.client is None:
        raise HTTPException(503, "The Groq API key is not configured.")

    with http_errors():
        if file:
            return service.extract_from_document(
                read_upload(file), framework_name
            )
        return service.extract_from_text(instructions, framework_name)


@router.post("/manual", status_code=201)
def create_manual(
    source: FrameworkInput, service: Service
) -> FrameworkResponse:

    with http_errors():
        return service.create_manual(source)


@router.get("/{framework_id}")
def get_framework(framework_id: str, service: Service) -> FrameworkResponse:

    with http_errors():
        return service.get(framework_id)


@router.put("/{framework_id}")
def update_framework(
    framework_id: str, source: FrameworkInput, service: Service
) -> FrameworkResponse:

    with http_errors():
        return service.update(framework_id, source)


@router.post("/{framework_id}/validate")
def validate_framework(
    framework_id: str, service: Service
) -> FrameworkValidationResult:

    with http_errors():
        return service.validate(framework_id)


@router.post("/{framework_id}/approve")
def approve_framework(
    framework_id: str, service: Service
) -> EvaluationFramework:

    with http_errors():
        return service.approve(framework_id)


@router.post("/{framework_id}/reject")
def reject_framework(
    framework_id: str, service: Service
) -> EvaluationFramework:

    with http_errors():
        return service.reject(framework_id)
