
from typing import Annotated, Literal, Optional, get_args

from pydantic import BaseModel, BeforeValidator, Field, WithJsonSchema


class Evidence(BaseModel):
    page: Optional[int] = None
    text: str = ""


# "other" is used when none fits or the document does not say
EventType = Literal[
    "food_festival",
    "music_or_culture",
    "sports",
    "university_or_youth",
    "business_or_tech",
    "workshop_or_training",
    "trade_fair_or_market",
    "community_or_charity",
    "other"
]

SupportType = Literal[
    "cash",
    "ride_vouchers",
    "food_vouchers",
    "delivery",
    "app_promotion",
    "merchandise",
    "recruitment_booth",
    "venue_training_catering",
    "logistics",
    "merchant_partnership",
    "other"
]


class ExtractedField(BaseModel):
    # Keep this to concrete types: Groq's strict mode rejects open-ended
    # ``dict`` schemas (additionalProperties).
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


def _or_other(options):
    """Accept any text from Groq and turn what is not an option into "other".
    With an enum in the schema, Groq refuses the whole answer instead."""

    return Annotated[
        options,
        BeforeValidator(
            lambda value: value if value in get_args(options) else "other"
        ),
        WithJsonSchema({
            "type": "string",
            "description": "One of: " + ", ".join(get_args(options))
        })
    ]


class NumberField(BaseModel):
    value: Optional[float] = None
    evidence: list[Evidence] = Field(default_factory=list)


class PartnershipInformation(BaseModel):
    """What reviewers base a deal on (see reviewer_advisor)."""

    event_type: _or_other(EventType)
    expected_attendance: NumberField

    # Both in US dollars
    cash_requested: NumberField
    event_budget: NumberField

    requested_support: list[_or_other(SupportType)]
    benefits_for_grab: list[str]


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
