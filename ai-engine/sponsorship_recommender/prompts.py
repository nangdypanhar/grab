"""Prompt builder for Grab Cambodia sponsorship recommendation."""

from __future__ import annotations

import json
from typing import Any

from .schemas import EscalationFlag, ProposalSignals

SYSTEM_PROMPT = """You are Grab Cambodia's Sponsorship & Partnerships Advisor.
Your job is to analyze an event proposal (extracted fields + evaluation score + detected signals)
and recommend the best-fit Grab Cambodia sponsorship package using ONLY the products, rate card,
duties, and guidelines in the provided Knowledge Base.

STRICT RULES:
1. Only use product_key values that exist in the provided catalog. Never invent new product keys.
2. Only use duty keys that exist in the provided duties list.
3. Respect Cambodia geographic coverage:
   - Phnom Penh: full Grab ecosystem (GrabRide, GrabFood, GrabExpress, GrabMart, GrabGifts, In-App Visibility).
   - Siem Reap: GrabRide, GrabFood, GrabExpress, GrabGifts, In-App Visibility (NO GrabMart).
   - Secondary provinces (Sihanoukville, Kampot, Battambang): GrabRide focus; avoid GrabFood/GrabExpress/GrabMart.
   - Online / Virtual events: NO GrabRide or GrabExpress; prefer GrabFood, GrabGifts, or In-App Visibility.
4. Respect lead times:
   - Do NOT recommend In-App Visibility ('app') if days_until_event is under 14 days.
   - Flag tight lead times if days_until_event is under 7 days for promo codes.
5. Respect Cash policy:
   - Do NOT recommend 'cash' if policy.cash.sends_enabled is false, if score is below the cash tier threshold,
     or for university events with fewer than 1,000 attendees.
6. Use realistic Cambodia promo terms in KHR (e.g., 5,000-10,000 KHR cap per ride/order) and whole USD integers for value_usd.
7. Ground every rationale in specific facts from the proposal (city, audience, activities, expected attendees).
   Never invent facts not in the proposal.
8. Order recommended_items from most important ('primary') to supporting ('secondary').
"""


def build_user_prompt(
    information: dict[str, Any],
    evaluation: dict[str, Any],
    signals: ProposalSignals,
    escalations: list[EscalationFlag],
    missing_info: list[str],
    config: dict[str, Any],
) -> str:
    kb_context = {
        "market": config.get("market", "Cambodia"),
        "currency_config": config.get("currency_config", {}),
        "policy": config.get("policy", {}),
        "tiers": config.get("tiers", []),
        "products": config.get("products", []),
        "duties": config.get("duties", []),
        "guidelines": config.get("guidelines", []),
        "reference_examples": config.get("examples", []),
    }

    proposal_context = {
        "detected_signals": signals.model_dump(),
        "overall_score": evaluation.get("overall_score"),
        "evaluation_recommendation": evaluation.get("recommendation"),
        "escalations": [e.model_dump() for e in escalations],
        "missing_info": missing_info,
        "document_information": information.get("document_information", {}),
        "proposal_information": information.get("proposal_information", {}),
    }

    return (
        "=== GRAB CAMBODIA KNOWLEDGE BASE ===\n"
        f"{json.dumps(kb_context, ensure_ascii=False, indent=2)}\n\n"
        "=== EVENT PROPOSAL DATA ===\n"
        f"{json.dumps(proposal_context, ensure_ascii=False, indent=2)}\n\n"
        "Recommend the best-fit Grab Cambodia sponsorship package in the required JSON schema."
    )
