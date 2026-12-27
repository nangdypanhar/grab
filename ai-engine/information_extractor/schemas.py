
from typing import Optional, Literal
from pydantic import BaseModel, Field


class Evidence(BaseModel):
    page: Optional[int] = None
    text: str = ""


class ExtractedField(BaseModel):
    # Keep this to concrete types: the Gemini Developer API rejects
    # open-ended ``dict`` schemas (additionalProperties).
    value: Optional[str | list[str]] = None

    status: Literal[
        "found",
        "missing",
        "partial",
        "unclear"
    ] = "missing"

    confidence: float = Field(default=0.0, ge=0, le=1)

    evidence: list[Evidence] = Field(default_factory=list)


class DocumentInformation(BaseModel):
    event_title: ExtractedField
    organizer: ExtractedField
    event_date: ExtractedField
    event_location: ExtractedField


class ProposalInformation(BaseModel):
    background: ExtractedField
    justification: ExtractedField
    objectives: ExtractedField
    target_audience: ExtractedField
    activities: ExtractedField
    timeline: ExtractedField
    budget: ExtractedField
    expected_outcomes: ExtractedField
    risk_management: ExtractedField
    innovation: ExtractedField
    sustainability: ExtractedField


class ValidationResult(BaseModel):
    overall_status: Literal[
        "complete",
        "incomplete"
    ]

    missing_fields: list[str] = Field(default_factory=list)
    partial_fields: list[str] = Field(default_factory=list)
    unclear_fields: list[str] = Field(default_factory=list)

    warnings: list[str] = Field(default_factory=list)

    ready_for_evaluation: bool = False


class ExtractionResponse(BaseModel):
    document_information: DocumentInformation
    proposal_information: ProposalInformation