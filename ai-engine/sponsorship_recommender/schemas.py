from typing import Any, Literal, Optional

from pydantic import AliasChoices, BaseModel, ConfigDict, Field


# ---- Optional live CompanyConfig override from NestJS backend ----

class CompanyProductOverride(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    key: str
    name: str
    default_value: int = Field(
        default=500,
        validation_alias=AliasChoices("defaultValue", "default_value", "default_value_usd"),
    )
    default_terms: str = Field(
        default="",
        validation_alias=AliasChoices("defaultTerms", "default_terms"),
    )


class CompanyDutyOverride(BaseModel):
    key: str
    text: str


class CashTierOverride(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    min_score: float = Field(validation_alias=AliasChoices("minScore", "min_score"))
    max_score: float = Field(validation_alias=AliasChoices("maxScore", "max_score"))
    limit: int


class CashPolicyOverride(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    sends_enabled: bool = Field(
        default=False,
        validation_alias=AliasChoices("sendsEnabled", "sends_enabled"),
    )
    tiers: list[CashTierOverride] = Field(default_factory=list)


class CompanyPolicyOverride(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    currency: str = "USD"
    max_value: int = Field(
        default=1_000_000,
        validation_alias=AliasChoices("maxValue", "max_value"),
    )
    cash: Optional[CashPolicyOverride] = None


class CompanyConfigOverride(BaseModel):
    products: Optional[list[CompanyProductOverride]] = None
    duties: Optional[list[CompanyDutyOverride]] = None
    policy: Optional[CompanyPolicyOverride] = None


# ---- API Request ----

class RecommendRequest(BaseModel):
    information: dict[str, Any] = Field(
        description="Output of Engine 2 (information_extractor.process_information)."
    )
    evaluation: dict[str, Any] = Field(
        default_factory=dict,
        description="Output of Engine 3 (proposal_evaluator.evaluate_proposal).",
    )
    company_config: Optional[CompanyConfigOverride] = Field(
        default=None,
        description="Optional live CompanyConfig from backend to override KB defaults.",
    )
    mode: Literal["hybrid", "rules_only"] = Field(
        default="hybrid",
        description="'hybrid' uses Gemini + deterministic guardrails; 'rules_only' uses deterministic calculator.",
    )
    reference_date: Optional[str] = Field(
        default=None,
        description="Optional ISO date (YYYY-MM-DD) used for lead-time checks; defaults to today.",
    )


# ---- Gemini Structured Output Schema (concrete types only, no open dicts) ----

class LLMRecommendedItem(BaseModel):
    product_key: str
    priority: Literal["primary", "secondary"]
    fit_score: int = Field(ge=0, le=100)
    value_usd: int = Field(ge=1)
    terms: str
    rationale: str


class LLMRecommendationResponse(BaseModel):
    summary: str
    confidence: float = Field(ge=0.0, le=1.0)
    recommended_items: list[LLMRecommendedItem]
    duties: list[str]
    offer_note: str
    additional_warnings: list[str] = Field(default_factory=list)


# ---- Final Validated Output Schema ----

class ProposalSignals(BaseModel):
    event_title: Optional[str] = None
    organizer: Optional[str] = None
    raw_location: Optional[str] = None
    city_id: str = "unknown"
    city_label: str = "Unknown"
    coverage_tier: Literal["full", "core", "limited", "digital_only", "unknown"] = "unknown"
    event_date: Optional[str] = None
    days_until_event: Optional[int] = None
    estimated_attendees: Optional[int] = None
    estimated_budget_usd: Optional[int] = None
    event_categories: list[str] = Field(default_factory=list)


class EscalationFlag(BaseModel):
    id: str
    route_to: str
    severity: Literal["escalation", "disqualifier"]
    matched_terms: list[str] = Field(default_factory=list)
    message: str


class RecommendedProduct(BaseModel):
    key: str
    name: str
    category: str
    priority: Literal["primary", "secondary"]
    fit_score: int = Field(ge=0, le=100)
    value: int = Field(ge=1)
    terms: str
    rationale: str


class OfferPart(BaseModel):
    value: int = Field(ge=1)
    terms: str


class OfferLabels(BaseModel):
    products: dict[str, str] = Field(default_factory=dict)
    duties: dict[str, str] = Field(default_factory=dict)


class OfferDraft(BaseModel):
    parts: dict[str, OfferPart] = Field(default_factory=dict)
    duties: list[str] = Field(default_factory=list)
    note: str = ""
    total: int = Field(default=0, ge=0)
    currency: str = "USD"
    labels: OfferLabels = Field(default_factory=OfferLabels)


class SponsorshipRecommendation(BaseModel):
    kb_version: str
    mode_used: Literal["hybrid", "rules_only"]
    fallback_reason: Optional[str] = None
    status: Literal["recommended", "need_info", "not_recommended", "escalate_review"]
    tier: str
    overall_score: Optional[float] = None
    confidence: float = Field(ge=0.0, le=1.0)
    summary: str
    detected_signals: ProposalSignals
    recommended_types: list[RecommendedProduct] = Field(default_factory=list)
    offer_draft: OfferDraft = Field(default_factory=OfferDraft)
    escalations: list[EscalationFlag] = Field(default_factory=list)
    missing_info: list[str] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    guardrails_applied: list[str] = Field(default_factory=list)
