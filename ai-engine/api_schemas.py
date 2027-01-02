"""What the API returns. FastAPI builds /docs and /openapi.json from these."""

from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel

from evaluation_framework_engine.schemas import (
    EvaluationMode,
    FinalEvaluationType,
    ScoringMethod
)
from information_extractor.schemas import (
    Evidence,
    ExtractionResponse,
    PartnershipInformation,
    ValidationResult
)


Recommendation = Literal["recommended", "needs_revision", "not_recommended"]


class ErrorBody(BaseModel):
    # A string, or a list of field errors when the request is malformed
    detail: str | list

    # Always one sentence that can be shown to the user
    message: str


class TextBlock(BaseModel):
    page: int
    text: str


class Table(BaseModel):
    table_id: str
    page: int
    data: list[list[str]]


class DocumentContent(BaseModel):
    text_content: list[TextBlock]
    tables: list[Table]


class Alert(BaseModel):
    type: Literal["error", "warning"]
    field: Optional[str]
    message: str


class Information(ExtractionResponse):
    # None when it could not be read, and in older evaluations
    partnership_information: Optional[PartnershipInformation] = None

    validation: ValidationResult
    alerts: list[Alert]


class VerifiedEvidence(Evidence):
    # Whether the quote was found on the page it cites
    verified: bool


class Check(BaseModel):
    check: str
    met: bool
    yes_votes: int
    total_votes: int
    reason: str
    evidence: list[VerifiedEvidence]
    improvement: str


class CheckedCriterion(BaseModel):
    id: str
    name: str
    weight: float
    checks_met: int
    checks_total: int
    checks: list[Check]


class ChecksReport(BaseModel):
    """Result of the built-in yes/no checks (no evaluation_mode)."""

    overall_score: float
    score_range: tuple[float, float]
    recommendation: Recommendation
    criteria: list[CheckedCriterion]
    warnings: list[str]


class ScoredCriterion(BaseModel):
    id: str
    name: str
    weight: Optional[float]
    required: bool
    addressed: bool
    score: float
    max_score: int
    pass_scores: list[int]

    # Points out of 100 that this criterion adds to overall_score
    weighted_score: float

    reason: str
    evidence: list[VerifiedEvidence]
    missing_information: list[str]


class UsedFramework(BaseModel):
    framework_id: str
    framework_name: str
    framework_version: str
    evaluation_mode: EvaluationMode
    scoring_scale: int
    scoring_method: ScoringMethod
    final_evaluation_type: FinalEvaluationType


class FrameworkReport(BaseModel):
    """Result of scoring with a framework (evaluation_mode was sent)."""

    overall_score: float
    score_range: tuple[float, float]
    recommendation: Recommendation
    criteria: list[ScoredCriterion]
    warnings: list[str]
    framework: UsedFramework


class EvaluationResult(BaseModel):
    information: Information
    evaluation: FrameworkReport | ChecksReport


class EvaluationJob(BaseModel):
    """Same fields as the backend's GET /proposal-evaluations/:id."""

    id: str
    fileName: str
    status: Literal["processing", "completed", "failed"]
    information: Optional[Information] = None
    evaluation: Optional[FrameworkReport | ChecksReport] = None

    # Why it failed, safe to show to the user
    error: Optional[str] = None

    createdAt: datetime
    finishedAt: Optional[datetime] = None
