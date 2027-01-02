"""Advice endpoints, for reviewers only. api.py adds them to the web API."""

from contextlib import contextmanager
from typing import Annotated, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from api_schemas import ChecksReport, FrameworkReport, Information
from information_extractor import extractor

from .errors import (
    AdviceError,
    AdviceGenerationError,
    CaseNotFoundError,
    NotEnoughInformationError
)
from .schemas import Action, Case, DecisionInput, LearningReport
from .service import AdviceService, get_advice_service


_STATUS_CODES = {
    CaseNotFoundError: 404,
    NotEnoughInformationError: 422,
    AdviceGenerationError: 502
}

Service = Annotated[AdviceService, Depends(get_advice_service)]

router = APIRouter(prefix="/api/v1/advice", tags=["Advice"])


class AdviceRequest(BaseModel):
    proposal_id: str = Field(min_length=1, max_length=200)

    # Both as returned by an evaluation
    information: Information
    evaluation: FrameworkReport | ChecksReport

    # Fit with Grab, which sets the cash limit. Not evaluation.overall_score
    fit_score: Optional[float] = Field(default=None, ge=0, le=100)

    # Ask the reviewer before showing the advice, to see how much it sways them
    first_call: Optional[Action] = None


@contextmanager
def http_errors():

    try:
        yield
    except AdviceError as error:
        raise HTTPException(_STATUS_CODES[type(error)], str(error)) from error


@router.post("", status_code=201)
def create_advice(request: AdviceRequest, service: Service) -> Case:
    """Advise on an evaluated proposal, using similar past decisions."""

    if extractor.client is None:
        raise HTTPException(503, "The Groq API key is not configured.")

    with http_errors():
        return service.create(
            request.proposal_id,
            request.information.model_dump(),
            request.evaluation.model_dump(),
            request.fit_score,
            request.first_call
        )


# Before /{case_id}, which would match it too
@router.get("/learning")
def get_learning(service: Service) -> LearningReport:
    """How often the advice matches the decisions, and repeated patterns."""

    return service.learning()


@router.get("/{case_id}")
def get_advice(case_id: str, service: Service) -> Case:

    with http_errors():
        return service.get(case_id)


@router.put("/{case_id}/decision")
def save_decision(
    case_id: str, decision: DecisionInput, service: Service
) -> Case:
    """Save or correct the reviewer's decision. Later advice learns from it."""

    with http_errors():
        return service.decide(case_id, decision)
