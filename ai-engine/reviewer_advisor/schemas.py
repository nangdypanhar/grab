from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from information_extractor.schemas import EventType, SupportType


# The frontend uses the same names for these three: see
# features/analysis/schema.js and features/offers/model.js
Action = Literal["offer", "counter", "decline"]
OfferPart = Literal["ride", "food", "express", "app"]
Duty = Literal["logo", "social", "booth", "mc", "only", "codes", "report"]

Reason = Literal[
    "good_fit",
    "cash_too_high",
    "budget_unrealistic",
    "wrong_audience",
    "audience_too_small",
    "poor_brand_fit",
    "low_benefit_for_grab",
    "missing_information",
    "bad_timing",
    "wants_exclusivity",
    "other"
]


class CaseProfile(BaseModel):
    """What cases are compared by. Has no organizer name or contact."""

    event_type: EventType
    expected_attendance: Optional[float] = None
    cash_requested: Optional[float] = None
    event_budget: Optional[float] = None
    requested_support: list[SupportType] = Field(default_factory=list)
    benefits_for_grab: list[str] = Field(default_factory=list)
    target_audience: str = ""
    location: str = ""


# ---- What the reviewer enters ----

class DecisionInput(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)

    action: Action
    cash_amount: float = Field(default=0, ge=0)
    parts: list[OfferPart] = Field(default_factory=list)
    duties: list[Duty] = Field(default_factory=list)
    reasons: list[Reason] = Field(min_length=1)

    # Sent to Groq with later proposals, so it must not name people
    note: str = Field(default="", max_length=1000)

    @model_validator(mode="after")
    def check_consistency(self):

        if self.action == "decline" and (
            self.cash_amount or self.parts or self.duties
        ):
            raise ValueError("A declined proposal cannot have an offer.")

        if "other" in self.reasons and not self.note.strip():
            raise ValueError("Explain the reason \"other\" in the note.")

        return self


class Decision(DecisionInput):
    decided_at: datetime


# ---- What Groq returns ----

class CaseLesson(BaseModel):
    case_id: str

    # What this decision suggests for the new proposal
    lesson: str


class AdviceDraft(BaseModel):
    # Before the action so that the model works through them first
    lessons: list[CaseLesson]
    strengths: list[str]
    risks: list[str]
    questions_for_organizer: list[str]
    reason: str

    action: Action
    cash_amount: float
    parts: list[OfferPart]
    duties: list[Duty]


# ---- Results ----

class SimilarCase(BaseModel):
    case_id: str
    event_title: str

    # From 0 to 1
    similarity: float
    profile: CaseProfile
    decision: Decision


class Advice(AdviceDraft):
    # rules_only: no past decision was used
    based_on: Literal["past_decisions", "rules_only"]
    similar_cases: list[SimilarCase]

    # Most cash the reviewer may offer alone; 0 without a fit score
    cash_limit: float

    # Why the suggested offer needs approval from leadership
    approvals: list[str]

    # Requests that another team has to handle
    special_requests: list[str]
    warnings: list[str]


class Case(BaseModel):
    """One proposal: what the AI advised and what the reviewer decided."""

    case_id: str
    proposal_id: str
    event_title: str
    created_at: datetime
    profile: CaseProfile

    # Quality of the proposal, from proposal_evaluator
    quality_score: float

    # Fit with Grab. Only this score sets the cash limit
    fit_score: Optional[float] = None

    # What the reviewer thought before seeing the advice
    first_call: Optional[Action] = None

    advice: Advice
    decision: Optional[Decision] = None


class Pattern(BaseModel):
    event_type: EventType
    message: str
    matching: int
    total: int


class LearningReport(BaseModel):
    decided: int

    # Share of decisions with the same action as the advice; None without any
    match_rate: Optional[float]
    recent_match_rate: Optional[float]

    # Share when always guessing the most common action. Advice that does not
    # beat this is not useful yet
    baseline_rate: Optional[float]
    patterns: list[Pattern]
