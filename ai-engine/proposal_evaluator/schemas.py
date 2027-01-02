from typing import Literal

from pydantic import BaseModel, Field

from information_extractor.schemas import Evidence


class Criterion(BaseModel):
    id: str
    name: str

    # Relative importance; weights do not have to add up to 100
    weight: float = Field(gt=0)

    # Yes/no statements that can be checked against the proposal text.
    # Each one is worth an equal share of the criterion.
    checks: list[str] = Field(min_length=1)


# ---- What Groq returns ----

class CheckAnswer(BaseModel):
    check_id: str

    # Evidence and reason come before the answer so that the model
    # works through them first
    evidence: list[Evidence]
    reason: str
    answer: Literal["yes", "no"]

    # What the author should add; empty when the answer is yes
    improvement: str


class EvaluationResponse(BaseModel):
    checks: list[CheckAnswer]


class CriterionScore(BaseModel):
    criterion_id: str

    # Before the score for the same reason as above
    evidence: list[Evidence]
    missing_information: list[str]
    addressed: bool
    reason: str
    score: int


class ScoringResponse(BaseModel):
    criteria: list[CriterionScore]
