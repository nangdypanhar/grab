from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, model_validator

from information_extractor.schemas import Evidence


EvaluationMode = Literal["default", "custom"]

SourceType = Literal[
    "platform_default",
    "uploaded_document",
    "text_instructions",
    "manual"
]

# weighted: weights are percentages and add up to 100
# points:   weights are the maximum points of each criterion, with any total
# average:  every criterion counts the same and weights are not used
ScoringMethod = Literal["weighted", "points", "average"]

FrameworkStatus = Literal[
    "draft",
    "pending_review",
    "approved",
    "rejected",
    "archived"
]

FinalEvaluationType = Literal["score", "recommendation", "both"]

MAX_CRITERIA = 50


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class FrameworkSourceReference(Evidence):
    # Whether the text was found in the source; None when it was not checked
    verified: Optional[bool] = None


# ---- The standardized framework ----

# Values that the source did not state stay None. The validator reports them,
# so an incomplete framework can be saved and edited but never approved.

class EvaluationCriterion(StrictModel):
    criterion_id: str
    name: str
    description: Optional[str] = None
    weight: Optional[float] = None
    instructions: Optional[str] = None
    required: bool = False
    source_reference: Optional[FrameworkSourceReference] = None


class EvaluationFramework(StrictModel):
    framework_id: str
    framework_name: str
    framework_version: str = Field(default="1.0", pattern=r"^\d+\.\d+$")
    evaluation_mode: EvaluationMode
    source_type: SourceType

    # The highest score of a criterion; the lowest is always 1
    scoring_scale: Optional[int] = None
    scoring_method: Optional[ScoringMethod] = None

    # Always calculated from the criteria
    total_weight: Optional[float] = None

    purpose: Optional[str] = None
    final_evaluation_type: FinalEvaluationType = "both"
    status: FrameworkStatus = "draft"

    # Rules that apply to the whole evaluation, not to one criterion
    scoring_rules: list[str] = Field(default_factory=list)

    criteria: list[EvaluationCriterion]

    @model_validator(mode="after")
    def calculate_total_weight(self):

        weights = [
            item.weight for item in self.criteria if item.weight is not None
        ]
        self.total_weight = round(sum(weights), 2) if weights else None

        return self


# ---- What users enter ----

class CriterionInput(StrictModel):
    # Generated when empty
    criterion_id: Optional[str] = None
    name: str = ""
    description: Optional[str] = None

    # A number, or text such as "30%" or "30 points"
    weight: Optional[float | str] = None

    instructions: Optional[str] = None
    required: Optional[bool] = None
    source_reference: Optional[FrameworkSourceReference] = None


class FrameworkInput(StrictModel):
    framework_name: Optional[str] = None
    purpose: Optional[str] = None

    # A number, or text such as "1-10"
    scoring_scale: Optional[int | str] = None
    scoring_method: Optional[ScoringMethod] = None
    final_evaluation_type: FinalEvaluationType = "both"
    scoring_rules: list[str] = Field(default_factory=list)
    criteria: list[CriterionInput] = Field(
        default_factory=list, max_length=MAX_CRITERIA
    )


# ---- What Groq returns ----

class ExtractedCriterion(BaseModel):
    source_reference: Evidence
    name: str
    description: Optional[str] = None

    # As written in the source; Python converts it to a number
    weight: Optional[str] = None

    instructions: Optional[str] = None
    required: Optional[bool] = None


class FrameworkExtractionResult(BaseModel):
    framework_name: Optional[str] = None
    purpose: Optional[str] = None
    scoring_scale: Optional[str] = None
    scoring_method: Optional[ScoringMethod] = None
    scoring_rules: list[str]
    criteria: list[ExtractedCriterion]

    # Anything unclear or contradictory that the user should look at
    ambiguities: list[str]


# ---- Results ----

class FrameworkValidationResult(BaseModel):
    valid: bool
    errors: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class FrameworkSummary(BaseModel):
    """One row in a list of frameworks. Describes the newest version."""

    framework_id: str
    framework_name: str
    framework_version: str
    evaluation_mode: EvaluationMode
    source_type: SourceType
    status: FrameworkStatus

    # The version that evaluations use; None when there is not one yet
    approved_version: Optional[str] = None


class FrameworkResponse(BaseModel):
    framework: EvaluationFramework
    validation: FrameworkValidationResult

    # What was converted, unclear or missing while reading the input
    notes: list[str] = Field(default_factory=list)
