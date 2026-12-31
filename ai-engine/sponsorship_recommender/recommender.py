"""Hybrid LLM + Deterministic Guardrails sponsorship recommender."""

from __future__ import annotations

import logging
from typing import Any, Literal, Optional

from google.genai import errors, types

from information_extractor.extractor import MODEL, client

from .prompts import SYSTEM_PROMPT, build_user_prompt
from .rules import (
    apply_guardrails,
    build_rules_only_recommendation,
    extract_signals,
    load_knowledge_base,
    merge_company_config,
    resolve_score,
)
from .schemas import (
    CompanyConfigOverride,
    LLMRecommendationResponse,
    SponsorshipRecommendation,
)

logger = logging.getLogger(__name__)


def _call_gemini(
    user_prompt: str,
) -> LLMRecommendationResponse:
    if client is None:
        raise RuntimeError(
            "Gemini API key is not configured. "
            "Set the GEMINI_API_KEY environment variable."
        )

    response = client.models.generate_content(
        model=MODEL,
        contents=[user_prompt],
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json",
            response_schema=LLMRecommendationResponse,
            temperature=0.1,
            http_options=types.HttpOptions(
                retry_options=types.HttpRetryOptions(
                    attempts=4,
                    initial_delay=4,
                )
            ),
        ),
    )

    if not response.text:
        raise ValueError("Gemini returned an empty recommendation response.")

    return LLMRecommendationResponse.model_validate_json(response.text)


def generate_recommendation(
    information: dict[str, Any],
    evaluation: Optional[dict[str, Any]] = None,
    company_config: Optional[CompanyConfigOverride] = None,
    mode: Literal["hybrid", "rules_only"] = "hybrid",
    reference_date: Optional[str] = None,
) -> SponsorshipRecommendation:
    """Run Engine 4: hybrid (Gemini + hard guardrails) with rules-only fallback."""
    evaluation = evaluation or {}
    kb = load_knowledge_base()
    config = merge_company_config(kb, company_config)

    signals, escalations, missing_info, full_text = extract_signals(
        information=information,
        evaluation=evaluation,
        config=config,
        reference_date=reference_date,
    )
    score = resolve_score(evaluation)

    # Fast-path: deterministic decline if below minimum score threshold (saves LLM cost)
    min_score = config.get("policy", {}).get("min_score_for_offer", 45)
    if score is not None and score < min_score:
        return build_rules_only_recommendation(
            signals=signals,
            score=score,
            escalations=escalations,
            missing_info=missing_info,
            full_text=full_text,
            config=config,
            fallback_reason=None,
        )

    # Explicit deterministic rules-only mode
    if mode == "rules_only":
        return build_rules_only_recommendation(
            signals=signals,
            score=score,
            escalations=escalations,
            missing_info=missing_info,
            full_text=full_text,
            config=config,
            fallback_reason=None,
        )

    # Hybrid mode: Gemini structured reasoning + hard deterministic guardrails
    user_prompt = build_user_prompt(
        information=information,
        evaluation=evaluation,
        signals=signals,
        escalations=escalations,
        missing_info=missing_info,
        config=config,
    )

    try:
        llm_response = _call_gemini(user_prompt)
    except (RuntimeError, errors.APIError, ValueError) as exc:
        logger.warning(
            "Falling back to deterministic rules_only recommender: %s", exc
        )
        return build_rules_only_recommendation(
            signals=signals,
            score=score,
            escalations=escalations,
            missing_info=missing_info,
            full_text=full_text,
            config=config,
            fallback_reason=f"LLM unavailable or invalid response ({exc}); used deterministic rules fallback.",
        )

    return apply_guardrails(
        llm_response=llm_response,
        signals=signals,
        score=score,
        escalations=escalations,
        missing_info=missing_info,
        full_text=full_text,
        config=config,
    )
