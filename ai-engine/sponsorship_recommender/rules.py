"""Deterministic rules engine, signal extractor, and guardrails for Grab Cambodia."""

from __future__ import annotations

import copy
import json
import re
from datetime import date, datetime
from pathlib import Path
from typing import Any, Optional

from dateutil import parser as date_parser

from .schemas import (
    CompanyConfigOverride,
    EscalationFlag,
    LLMRecommendationResponse,
    OfferDraft,
    OfferLabels,
    OfferPart,
    ProposalSignals,
    RecommendedProduct,
    SponsorshipRecommendation,
)

KB_PATH = Path(__file__).parent / "knowledge_base.json"

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "university": [
        "university",
        "college",
        "student",
        "campus",
        "youth",
        "club",
        "rupp",
        "itc",
        "cadt",
        "aupp",
        "paragon",
        "camtech",
        "num",
        "setec",
        "freshmen",
        "alumni",
    ],
    "hackathon_competition": [
        "hackathon",
        "competition",
        "contest",
        "pitch",
        "challenge",
        "award",
        "prize",
        "winner",
        "case competition",
        "olympiad",
        "tournament",
        "esports",
    ],
    "festival_concert": [
        "festival",
        "concert",
        "music",
        "live show",
        "carnival",
        "gala",
        "celebration",
        "party",
        "night market",
        "lifestyle",
    ],
    "marathon_sports": [
        "marathon",
        "fun run",
        "half marathon",
        "running",
        "race kit",
        "cycling",
        "football",
        "badminton",
        "sport",
        "tournament",
        "fitness",
    ],
    "conference_summit": [
        "conference",
        "summit",
        "forum",
        "symposium",
        "seminar",
        "workshop",
        "bootcamp",
        "speaker",
        "panel",
        "tech talk",
    ],
    "exhibition_market": [
        "expo",
        "exhibition",
        "trade show",
        "fair",
        "pop-up",
        "booth",
        "exhibitor",
        "marketplace",
        "bazaar",
    ],
    "community_charity": [
        "charity",
        "ngo",
        "community",
        "volunteer",
        "sustainability",
        "environment",
        "clean-up",
        "donation",
        "fundraiser",
        "wellness",
        "family",
    ],
    "online_virtual": [
        "online",
        "virtual",
        "webinar",
        "zoom",
        "livestream",
        "google meet",
        "ms teams",
    ],
}

LOGISTICS_KEYWORDS = [
    "race kit",
    "delivery",
    "shipping",
    "courier",
    "parcel",
    "exhibitor",
    "invitation",
    "goodie bag",
    "merchandise distribution",
    "logistics",
    "equipment",
]

FOOD_KEYWORDS = [
    "food",
    "meal",
    "lunch",
    "dinner",
    "snack",
    "coffee",
    "refreshment",
    "hackathon",
    "all-day",
    "full-day",
    "2-day",
    "two-day",
    "student",
    "youth",
    "festival",
    "f&b",
]

MART_KEYWORDS = [
    "snack",
    "refreshment",
    "beverage",
    "grocery",
    "wellness",
    "family",
    "community",
    "picnic",
    "sustainability",
    "essentials",
    "water",
]

GIFTS_KEYWORDS = [
    "prize",
    "winner",
    "award",
    "lucky draw",
    "raffle",
    "giveaway",
    "speaker",
    "vip",
    "judge",
    "hackathon",
    "competition",
    "pitch",
    "contest",
    "quiz",
]


def load_knowledge_base(kb_path: Optional[Path] = None) -> dict[str, Any]:
    path = kb_path or KB_PATH
    with open(path, "r", encoding="utf-8") as handle:
        return json.load(handle)


def merge_company_config(
    kb: dict[str, Any],
    company_config: Optional[CompanyConfigOverride] = None,
) -> dict[str, Any]:
    """Overlay live backend CompanyConfig onto the Grab Cambodia KB."""
    merged = copy.deepcopy(kb)
    if company_config is None:
        return merged

    if company_config.products is not None:
        kb_by_key = {p["key"]: p for p in merged["products"]}
        updated_products = []
        for item in company_config.products:
            base = copy.deepcopy(kb_by_key.get(item.key, {}))
            base["key"] = item.key
            base["name"] = item.name
            base["default_value_usd"] = item.default_value
            if item.default_terms:
                base["default_terms"] = item.default_terms
            base.setdefault("category", "cash" if item.key == "cash" else "in_kind")
            base.setdefault("description", item.name)
            base.setdefault("best_for", [])
            base.setdefault(
                "supported_coverage_tiers",
                ["full", "core", "limited", "digital_only"],
            )
            base.setdefault("min_lead_days", 7)
            base.setdefault("min_value_usd", 1)
            base.setdefault("max_value_usd", max(item.default_value * 3, 5000))
            base.setdefault("rate_card", {})
            updated_products.append(base)
        merged["products"] = updated_products

    if company_config.duties is not None:
        merged["duties"] = [
            {"key": d.key, "text": d.text} for d in company_config.duties
        ]

    if company_config.policy is not None:
        merged["policy"]["currency"] = company_config.policy.currency
        merged["policy"]["max_value"] = company_config.policy.max_value
        if company_config.policy.cash is not None:
            merged["policy"]["cash"]["sends_enabled"] = (
                company_config.policy.cash.sends_enabled
            )
            if company_config.policy.cash.tiers:
                merged["policy"]["cash"]["tiers"] = [
                    {
                        "min_score": t.min_score,
                        "max_score": t.max_score,
                        "limit": t.limit,
                    }
                    for t in company_config.policy.cash.tiers
                ]

    return merged


# ---- Signal extraction helpers ----

def _field_text(container: dict[str, Any], key: str) -> Optional[str]:
    raw = container.get(key)
    if raw is None:
        return None
    if isinstance(raw, dict):
        status = raw.get("status")
        val = raw.get("value")
        if status == "missing" or val is None:
            return None
        if isinstance(val, list):
            joined = "; ".join(str(x).strip() for x in val if str(x).strip())
            return joined or None
        text = str(val).strip()
        return text or None
    if isinstance(raw, list):
        joined = "; ".join(str(x).strip() for x in raw if str(x).strip())
        return joined or None
    text = str(raw).strip()
    return text or None


def _field_status(container: dict[str, Any], key: str) -> str:
    raw = container.get(key)
    if isinstance(raw, dict):
        return str(raw.get("status", "missing"))
    return "found" if raw else "missing"


def _parse_reference_date(reference_date: Optional[str]) -> date:
    if not reference_date:
        return date.today()
    return date_parser.parse(reference_date).date()


def _parse_event_date(raw_date: Optional[str]) -> Optional[date]:
    if not raw_date:
        return None
    text = raw_date.strip()
    # Fast path for exact ISO dates like "2026-05-06"
    iso_match = re.search(r"\b(\d{4}-\d{2}-\d{2})\b", text)
    if iso_match:
        try:
            return date.fromisoformat(iso_match.group(1))
        except ValueError:
            pass
    # Handle day ranges like "15-17 May 2026" or "May 15–17, 2026" by taking start day
    cleaned = re.sub(
        r"\b(\d{1,2})\s*(?:[-–]|to)\s*\d{1,2}\b(?=\s*,?\s*(?:[A-Za-z]+|\d{4}))",
        r"\1",
        text,
        flags=re.I,
    )
    try:
        # Reject if no year was actually present in the string
        if not re.search(r"\b20\d{2}\b", text):
            return None
        parsed = date_parser.parse(cleaned, fuzzy=True, default=datetime(2026, 1, 1))
        return parsed.date()
    except (ValueError, OverflowError):
        return None


def _parse_attendees(text: str) -> Optional[int]:
    if not text:
        return None
    patterns = [
        r"(?:over|about|around|approximately|up to|estimated|expecting|target(?:ing)?)?\s*"
        r"(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?\s*[kK]|\d{2,6})\s*\+?\s*"
        r"(?:attendees|participants|guests|students|runners|people|visitors|delegates|registrants|youth|pax|audience|spectators)",
        r"(?:attendees|participants|guests|audience|pax|capacity|crowd)\s*(?:of|:|-)?\s*"
        r"(?:over|about|around|up to)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?\s*[kK]|\d{2,6})",
    ]
    candidates: list[int] = []
    for pattern in patterns:
        for match in re.finditer(pattern, text, flags=re.IGNORECASE):
            token = match.group(1).replace(",", "").strip().lower()
            try:
                if token.endswith("k"):
                    num = int(float(token[:-1]) * 1000)
                else:
                    num = int(float(token))
                if 10 <= num <= 500_000:
                    candidates.append(num)
            except ValueError:
                continue
    return max(candidates) if candidates else None


def _parse_budget_usd(text: str, khr_per_usd: int = 4100) -> Optional[int]:
    if not text:
        return None
    amounts: list[int] = []

    # USD patterns: $50,000 | USD 12,000 | 15,000 USD | $50k
    usd_patterns = [
        r"\$\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?\s*[kK]|\d+)",
        r"(?:USD|US\$)\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?\s*[kK]|\d+)",
        r"(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?\s*[kK]|\d+)\s*(?:USD|US dollars|dollars)",
    ]
    for pattern in usd_patterns:
        for match in re.finditer(pattern, text, flags=re.IGNORECASE):
            token = match.group(1).replace(",", "").strip().lower()
            try:
                val = float(token[:-1]) * 1000 if token.endswith("k") else float(token)
                if val >= 50:
                    amounts.append(int(round(val)))
            except ValueError:
                continue

    # KHR patterns: KHR 20,000,000 | 20,000,000 KHR | 20,000,000 riel
    khr_patterns = [
        r"(?:KHR|riel|riels)\s*(\d{1,3}(?:,\d{3})+|\d+)",
        r"(\d{1,3}(?:,\d{3})+|\d+)\s*(?:KHR|riel|riels)",
    ]
    for pattern in khr_patterns:
        for match in re.finditer(pattern, text, flags=re.IGNORECASE):
            token = match.group(1).replace(",", "").strip()
            try:
                val_usd = int(round(float(token) / khr_per_usd))
                if val_usd >= 50:
                    amounts.append(val_usd)
            except ValueError:
                continue

    return max(amounts) if amounts else None


def _detect_city(
    location_text: Optional[str],
    full_text: str,
    cities: dict[str, Any],
) -> tuple[str, str, str]:
    # Check explicit location field first, then fall back to full text
    for haystack in (location_text or "", full_text):
        lower = haystack.lower()
        if not lower.strip():
            continue
        for city_id, meta in cities.items():
            for alias in meta.get("aliases", []):
                if re.search(rf"\b{re.escape(alias.lower())}\b", lower):
                    return city_id, meta["label"], meta["coverage_tier"]
    return "unknown", "Unknown", "unknown"


def _detect_categories(full_text: str) -> list[str]:
    lower = full_text.lower()
    matched = []
    for category, keywords in CATEGORY_KEYWORDS.items():
        if any(re.search(rf"\b{re.escape(kw)}\b", lower) for kw in keywords):
            matched.append(category)
    return matched


def _detect_escalations(
    full_text: str,
    budget_usd: Optional[int],
    special_cases: list[dict[str, Any]],
) -> list[EscalationFlag]:
    lower = full_text.lower()
    flags: list[EscalationFlag] = []

    for case in special_cases:
        matched = [
            kw
            for kw in case.get("keywords", [])
            if re.search(rf"\b{re.escape(kw.lower())}\b", lower)
        ]
        if matched:
            flags.append(
                EscalationFlag(
                    id=case["id"],
                    route_to=case["route_to"],
                    severity=case["severity"],
                    matched_terms=matched,
                    message=case["message"],
                )
            )

    if budget_usd is not None and budget_usd >= 50_000:
        flags.append(
            EscalationFlag(
                id="high_budget",
                route_to="Finance & Leadership",
                severity="escalation",
                matched_terms=[f"${budget_usd:,}"],
                message=(
                    f"Event budget (${budget_usd:,}) is $50,000 or above; "
                    "loop in Finance & Leadership if strategic/cash support is considered."
                ),
            )
        )

    return flags


def extract_signals(
    information: dict[str, Any],
    evaluation: dict[str, Any],
    config: dict[str, Any],
    reference_date: Optional[str] = None,
) -> tuple[ProposalSignals, list[EscalationFlag], list[str], str]:
    """Extract structured signals, escalations, missing info, and combined text."""
    doc_info = information.get("document_information", {}) or {}
    prop_info = information.get("proposal_information", {}) or {}

    event_title = _field_text(doc_info, "event_title")
    organizer = _field_text(doc_info, "organizer")
    raw_date = _field_text(doc_info, "event_date")
    raw_location = _field_text(doc_info, "event_location")

    text_parts = [
        event_title,
        organizer,
        raw_location,
        raw_date,
        _field_text(prop_info, "background"),
        _field_text(prop_info, "justification"),
        _field_text(prop_info, "objectives"),
        _field_text(prop_info, "target_audience"),
        _field_text(prop_info, "activities"),
        _field_text(prop_info, "timeline"),
        _field_text(prop_info, "budget"),
        _field_text(prop_info, "expected_outcomes"),
        _field_text(prop_info, "innovation"),
        _field_text(prop_info, "sustainability"),
    ]
    full_text = "\n".join(part for part in text_parts if part)

    ref_date = _parse_reference_date(reference_date)
    parsed_date = _parse_event_date(raw_date)
    days_until = (parsed_date - ref_date).days if parsed_date else None

    city_id, city_label, coverage_tier = _detect_city(
        raw_location, full_text, config.get("cities", {})
    )

    audience_text = "\n".join(
        part
        for part in [
            _field_text(prop_info, "target_audience"),
            _field_text(prop_info, "expected_outcomes"),
            _field_text(prop_info, "background"),
            full_text,
        ]
        if part
    )
    estimated_attendees = _parse_attendees(audience_text)

    budget_text = _field_text(prop_info, "budget") or ""
    khr_per_usd = config.get("currency_config", {}).get("khr_per_usd", 4100)
    estimated_budget_usd = _parse_budget_usd(budget_text, khr_per_usd)

    categories = _detect_categories(full_text)
    if coverage_tier == "digital_only" and "online_virtual" not in categories:
        categories.append("online_virtual")

    escalations = _detect_escalations(
        full_text, estimated_budget_usd, config.get("special_cases", [])
    )

    missing_info: list[str] = []
    if not raw_location or city_id == "unknown":
        missing_info.append(
            "Event city/venue in Cambodia is missing or unclear (needed to verify Grab service coverage)."
        )
    if parsed_date is None:
        missing_info.append(
            "Exact event date is missing or unclear (needed to verify promo code 7-day and in-app banner 14-day lead times)."
        )
    if estimated_attendees is None:
        missing_info.append(
            "Expected attendee count is missing (needed to size promo redemption volume)."
        )
    if _field_status(prop_info, "budget") == "missing":
        missing_info.append("Event budget breakdown is missing.")

    signals = ProposalSignals(
        event_title=event_title,
        organizer=organizer,
        raw_location=raw_location,
        city_id=city_id,
        city_label=city_label,
        coverage_tier=coverage_tier,
        event_date=parsed_date.isoformat() if parsed_date else None,
        days_until_event=days_until,
        estimated_attendees=estimated_attendees,
        estimated_budget_usd=estimated_budget_usd,
        event_categories=categories,
    )

    return signals, escalations, missing_info, full_text


# ---- Policy & Tier helpers ----

def resolve_score(evaluation: dict[str, Any]) -> Optional[float]:
    score = evaluation.get("overall_score")
    if score is None:
        return None
    try:
        return float(score)
    except (TypeError, ValueError):
        return None


def resolve_tier(score: Optional[float], config: dict[str, Any]) -> dict[str, Any]:
    tiers = config.get("tiers", [])
    if score is None:
        # Default to basic when score wasn't supplied yet, with warning
        for tier in tiers:
            if tier["id"] == "basic":
                return tier
        return tiers[0]
    for tier in tiers:
        if tier["min_score"] <= score <= tier["max_score"]:
            return tier
    return tiers[-1]


def cash_limit_for_score(
    score: Optional[float],
    config: dict[str, Any],
    signals: ProposalSignals,
) -> tuple[int, Optional[str]]:
    policy = config.get("policy", {})
    cash_policy = policy.get("cash", {})
    if not cash_policy.get("sends_enabled", False):
        return 0, "Cash sponsorship is disabled in current policy (sends_enabled=false)."
    if score is None:
        return 0, "Cash sponsorship requires an evaluation score."

    uni_min = cash_policy.get("university_min_attendees_for_cash", 1000)
    if "university" in signals.event_categories and (
        signals.estimated_attendees is None or signals.estimated_attendees < uni_min
    ):
        return (
            0,
            f"University events under {uni_min:,} attendees default to in-kind Grab products rather than Cash.",
        )

    for tier in cash_policy.get("tiers", []):
        if tier["min_score"] <= score <= tier["max_score"]:
            limit = int(tier["limit"])
            if limit == 0:
                return 0, f"Score ({score:.0f}) is below the cash eligibility threshold."
            return limit, None
    return 0, "Score falls outside configured cash policy tiers."


def _is_product_supported_in_city(
    product: dict[str, Any],
    coverage_tier: str,
) -> bool:
    if coverage_tier == "unknown":
        # Allow core products conservatively if city is unknown; warning will be added
        return product["key"] != "mart"
    return coverage_tier in product.get("supported_coverage_tiers", [])


def _build_offer_draft(
    recommended: list[RecommendedProduct],
    duties: list[str],
    note: str,
    config: dict[str, Any],
) -> OfferDraft:
    product_names = {p["key"]: p["name"] for p in config.get("products", [])}
    duty_texts = {d["key"]: d["text"] for d in config.get("duties", [])}

    parts = {
        item.key: OfferPart(value=item.value, terms=item.terms.strip())
        for item in recommended
    }
    valid_duties = [d for d in dict.fromkeys(duties) if d in duty_texts]
    total = sum(part.value for part in parts.values())

    return OfferDraft(
        parts=parts,
        duties=valid_duties,
        note=note.strip(),
        total=total,
        currency=config.get("policy", {}).get("currency", "USD"),
        labels=OfferLabels(
            products={k: product_names.get(k, k) for k in parts},
            duties={d: duty_texts[d] for d in valid_duties},
        ),
    )


# ---- Deterministic Rules-Only Calculator (Zero-Hallucination Fallback) ----

def _calculate_product_terms_and_value(
    product: dict[str, Any],
    tier_id: str,
    signals: ProposalSignals,
    config: dict[str, Any],
) -> tuple[int, str]:
    key = product["key"]
    rate = product.get("rate_card", {})
    khr_per_usd = config.get("currency_config", {}).get("khr_per_usd", 4100)
    attendees = signals.estimated_attendees or 300
    min_val = int(product.get("min_value_usd", 50))
    max_val = int(product.get("max_value_usd", 3000))

    if key == "ride":
        cap_khr = 8000 if tier_id == "premium" else int(rate.get("default_cap_khr", 6000))
        discount_pct = 50 if tier_id == "premium" else int(rate.get("default_discount_pct", 30))
        tier_default_redemptions = rate.get("redemptions_by_tier", {}).get(tier_id, 300)
        redemptions = min(max(int(attendees * 0.4), 100), max(tier_default_redemptions, 150))
        # Round to nearest 50
        redemptions = max(50, int(round(redemptions / 50.0) * 50))
        # Conservative est. USD value (~60% redemption utilization * cap_khr)
        est_usd = int(round((redemptions * cap_khr * 0.6) / khr_per_usd))
        value = max(min_val, min(max_val, est_usd))
        terms = (
            f"{redemptions} rides at {discount_pct}% off\n"
            f"Max KHR {cap_khr:,} per ride\n"
            f"1 ride per person"
        )
        return value, terms

    if key == "food":
        cap_khr = 8000 if tier_id == "premium" else int(rate.get("default_cap_khr", 6000))
        discount_pct = int(rate.get("default_discount_pct", 30))
        tier_default_redemptions = rate.get("redemptions_by_tier", {}).get(tier_id, 250)
        redemptions = min(max(int(attendees * 0.35), 80), max(tier_default_redemptions, 120))
        redemptions = max(50, int(round(redemptions / 50.0) * 50))
        est_usd = int(round((redemptions * cap_khr * 0.55) / khr_per_usd))
        value = max(min_val, min(max_val, est_usd))
        terms = (
            f"{redemptions} GrabFood orders at {discount_pct}% off\n"
            f"Max KHR {cap_khr:,} per order\n"
            f"3 days around the event"
        )
        return value, terms

    if key == "express":
        cap_khr = int(rate.get("default_cap_khr", 8000))
        discount_pct = int(rate.get("default_discount_pct", 50))
        redemptions = int(rate.get("redemptions_by_tier", {}).get(tier_id, 150))
        est_usd = int(round((redemptions * cap_khr * 0.7) / khr_per_usd))
        value = max(min_val, min(max_val, est_usd))
        terms = (
            f"{redemptions} GrabExpress deliveries at {discount_pct}% off\n"
            f"Max KHR {cap_khr:,} per delivery"
        )
        return value, terms

    if key == "mart":
        cap_khr = int(rate.get("default_cap_khr", 8000))
        discount_pct = int(rate.get("default_discount_pct", 25))
        redemptions = int(rate.get("redemptions_by_tier", {}).get(tier_id, 120))
        est_usd = int(round((redemptions * cap_khr * 0.55) / khr_per_usd))
        value = max(min_val, min(max_val, est_usd))
        terms = (
            f"{redemptions} GrabMart orders at {discount_pct}% off\n"
            f"Max KHR {cap_khr:,} per order\n"
            f"Phnom Penh only, 3 days around the event"
        )
        return value, terms

    if key == "gifts":
        denom = int(rate.get("default_denomination_usd", 10))
        count = int(rate.get("vouchers_by_tier", {}).get(tier_id, 20))
        value = max(min_val, min(max_val, count * denom))
        terms = (
            f"{count} GrabGifts digital vouchers at ${denom} each\n"
            f"Valid for GrabRide and GrabFood\n"
            f"For winners, VIP speakers, or lucky draw"
        )
        return value, terms

    if key == "app":
        usd_per_day = int(rate.get("usd_per_day", 500))
        days = int(rate.get("days_by_tier", {}).get(tier_id, 2))
        value = max(min_val, min(max_val, days * usd_per_day))
        terms = f"Banner in the Grab Cambodia app, {days} day{'s' if days > 1 else ''}"
        return value, terms

    # Cash or custom product
    value = max(min_val, min(max_val, int(product.get("default_value_usd", 500))))
    terms = product.get("default_terms") or "Standard partnership terms apply"
    return value, terms


def build_rules_only_recommendation(
    signals: ProposalSignals,
    score: Optional[float],
    escalations: list[EscalationFlag],
    missing_info: list[str],
    full_text: str,
    config: dict[str, Any],
    fallback_reason: Optional[str] = None,
) -> SponsorshipRecommendation:
    """100% deterministic Cambodia sponsorship calculator (no LLM required)."""
    tier = resolve_tier(score, config)
    tier_id = tier["id"]
    warnings: list[str] = []
    guardrails_applied: list[str] = []
    lower_text = full_text.lower()

    if score is None:
        warnings.append(
            "No evaluation score was provided; defaulted conservatively to Basic Partnership tier."
        )

    has_disqualifier = any(e.severity == "disqualifier" for e in escalations)
    if has_disqualifier:
        warnings.append(
            "A compliance or competitor-exclusivity disqualifier was detected; manual review required before sending any offer."
        )

    if signals.days_until_event is not None and signals.days_until_event < 0:
        warnings.append(
            f"Event date ({signals.event_date}) is in the past ({signals.days_until_event} days)."
        )

    # Decline if score is below minimum threshold
    min_score = config.get("policy", {}).get("min_score_for_offer", 45)
    if score is not None and score < min_score:
        return SponsorshipRecommendation(
            kb_version=config["kb_version"],
            mode_used="rules_only",
            fallback_reason=fallback_reason,
            status="not_recommended",
            tier=tier_id,
            overall_score=score,
            confidence=0.85,
            summary=(
                f"Proposal score ({score:.0f}/100) is below the minimum threshold ({min_score}) "
                "for a Grab Cambodia sponsorship offer."
            ),
            detected_signals=signals,
            recommended_types=[],
            offer_draft=_build_offer_draft([], [], "", config),
            escalations=escalations,
            missing_info=missing_info,
            warnings=warnings,
            guardrails_applied=[
                f"Blocked offer generation because score ({score:.0f}) < min_score_for_offer ({min_score})."
            ],
        )

    # Score every allowed product deterministically
    scored_candidates: list[tuple[int, dict[str, Any], str]] = []
    attendees = signals.estimated_attendees or 0
    is_online = signals.coverage_tier == "digital_only" or "online_virtual" in signals.event_categories

    for product in config.get("products", []):
        key = product["key"]

        # Skip cash unless policy explicitly allows it
        if key == "cash":
            limit, reason = cash_limit_for_score(score, config, signals)
            if limit <= 0:
                if reason:
                    guardrails_applied.append(f"Excluded Cash: {reason}")
                continue

        # City coverage check
        if not _is_product_supported_in_city(product, signals.coverage_tier):
            guardrails_applied.append(
                f"Excluded {product['name']}: not supported for '{signals.city_label}' ({signals.coverage_tier} coverage)."
            )
            continue

        # Lead-time check
        min_lead = int(product.get("min_lead_days", 7))
        if signals.days_until_event is not None and signals.days_until_event < min_lead:
            if key == "app":
                guardrails_applied.append(
                    f"Excluded In-App Visibility: requires {min_lead} days lead time, only {signals.days_until_event} days left."
                )
                continue
            warnings.append(
                f"{product['name']} normally requires {min_lead} days lead time (event is {signals.days_until_event} days away); fast-track approval needed."
            )

        # Deterministic fit scoring per product
        fit = 40
        reasons: list[str] = []

        if key == "ride":
            if is_online:
                guardrails_applied.append("Excluded GrabRide: virtual/online event has no venue transport demand.")
                continue
            fit = 78
            reasons.append(f"In-person event in {signals.city_label} creates direct attendee ride demand")
            if any(c in signals.event_categories for c in ("festival_concert", "marathon_sports", "exhibition_market", "conference_summit")):
                fit += 15
                reasons.append("high-traffic venue/event format suits GrabRide promo codes")
            if attendees >= 500:
                fit += 5

        elif key == "food":
            fit = 65
            if any(kw in lower_text for kw in FOOD_KEYWORDS) or any(
                c in signals.event_categories for c in ("university", "hackathon_competition", "festival_concert")
            ):
                fit += 22
                reasons.append("strong youth/student or all-day event food demand fits GrabFood")
            elif is_online:
                fit += 18
                reasons.append("GrabFood vouchers work well for virtual attendees in Grab-covered cities")
            else:
                reasons.append("GrabFood promo codes provide practical value for attendees")

        elif key == "express":
            if is_online:
                continue
            if any(kw in lower_text for kw in LOGISTICS_KEYWORDS) or any(
                c in signals.event_categories for c in ("marathon_sports", "exhibition_market")
            ):
                fit = 82
                reasons.append("event logistics (race kits, exhibitor supplies, or deliveries) match GrabExpress")
            else:
                fit = 38
                reasons.append("optional logistics support via GrabExpress")

        elif key == "mart":
            if any(kw in lower_text for kw in MART_KEYWORDS) or "community_charity" in signals.event_categories:
                fit = 74
                reasons.append("Phnom Penh event with snacks/essentials/community focus fits GrabMart")
            else:
                fit = 35
                reasons.append("optional Phnom Penh GrabMart essentials vouchers")

        elif key == "gifts":
            if any(kw in lower_text for kw in GIFTS_KEYWORDS) or any(
                c in signals.event_categories for c in ("hackathon_competition", "conference_summit", "online_virtual")
            ):
                fit = 80
                reasons.append("competitions, prizes, speakers, or lucky draws are an ideal fit for GrabGifts")
            else:
                fit = 50
                reasons.append("flexible digital GrabGifts vouchers for VIPs or giveaways")

        elif key == "app":
            if attendees >= 1000 or tier_id == "premium":
                fit = 84
                reasons.append("large public audience justifies GrabAds In-App Visibility")
            elif attendees >= 500 or tier_id == "standard":
                fit = 68
                reasons.append("meaningful reach supports short-run In-App Visibility")
            else:
                fit = 42
                reasons.append("smaller audience makes In-App Visibility lower priority")

        elif key == "cash":
            fit = 62 if (score and score >= 75 and attendees >= 1000) else 45
            reasons.append("eligible for capped post-event cash sponsorship under policy")

        scored_candidates.append((min(fit, 100), product, "; ".join(reasons) + "."))

    # Sort highest fit first and pick within tier product count
    scored_candidates.sort(key=lambda item: item[0], reverse=True)
    max_products = tier.get("recommended_product_count", [1, 3])[1]
    selected = [c for c in scored_candidates if c[0] >= 55][:max_products]
    if not selected and scored_candidates:
        selected = scored_candidates[:1]

    recommended: list[RecommendedProduct] = []
    max_in_kind = int(tier.get("max_total_in_kind_usd", 2500))
    running_in_kind = 0

    for idx, (fit_score, product, rationale) in enumerate(selected):
        value, terms = _calculate_product_terms_and_value(product, tier_id, signals, config)
        if product["key"] == "cash":
            limit, _ = cash_limit_for_score(score, config, signals)
            value = min(value, limit)
        else:
            remaining = max_in_kind - running_in_kind
            if remaining < int(product.get("min_value_usd", 50)) and recommended:
                guardrails_applied.append(
                    f"Skipped {product['name']} to stay within {tier['name']} in-kind budget cap (${max_in_kind:,})."
                )
                continue
            if value > remaining > 0:
                value = max(int(product.get("min_value_usd", 50)), remaining)
                guardrails_applied.append(
                    f"Capped {product['name']} to ${value:,} to fit {tier['name']} budget (${max_in_kind:,})."
                )
            running_in_kind += value

        recommended.append(
            RecommendedProduct(
                key=product["key"],
                name=product["name"],
                category=product.get("category", "in_kind"),
                priority="primary" if idx == 0 else "secondary",
                fit_score=fit_score,
                value=value,
                terms=terms,
                rationale=rationale,
            )
        )

    duties = list(tier.get("default_duties", ["logo", "social", "codes", "report"]))
    if any(r.key == "ride" for r in recommended) and tier_id in ("standard", "premium"):
        if "only" not in duties:
            duties.append("only")

    note = (
        f"Recommended {tier['name']} package for "
        f"{signals.event_title or 'this event'} ({signals.city_label}). "
        "Please review quantities, KHR caps, and organizer deliverables before sending."
    )
    offer_draft = _build_offer_draft(recommended, duties, note, config)

    status: str = "recommended"
    if has_disqualifier:
        status = "escalate_review"
    elif len(missing_info) >= 3 and not recommended:
        status = "need_info"

    confidence = 0.8 if not missing_info else max(0.45, 0.8 - 0.1 * len(missing_info))
    product_names = ", ".join(r.name for r in recommended) or "none"
    summary = (
        f"{tier['name']} ({signals.city_label}): recommended {product_names} "
        f"with estimated total value ${offer_draft.total:,}."
    )

    return SponsorshipRecommendation(
        kb_version=config["kb_version"],
        mode_used="rules_only",
        fallback_reason=fallback_reason,
        status=status,
        tier=tier_id,
        overall_score=score,
        confidence=round(confidence, 2),
        summary=summary,
        detected_signals=signals,
        recommended_types=recommended,
        offer_draft=offer_draft,
        escalations=escalations,
        missing_info=missing_info,
        warnings=warnings,
        guardrails_applied=guardrails_applied,
    )


# ---- Post-LLM Deterministic Guardrails ----

def apply_guardrails(
    llm_response: LLMRecommendationResponse,
    signals: ProposalSignals,
    score: Optional[float],
    escalations: list[EscalationFlag],
    missing_info: list[str],
    full_text: str,
    config: dict[str, Any],
) -> SponsorshipRecommendation:
    """Validate and enforce hard Grab Cambodia policy rules on top of LLM output."""
    tier = resolve_tier(score, config)
    tier_id = tier["id"]
    warnings = list(llm_response.additional_warnings)
    guardrails_applied: list[str] = []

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

    products_by_key = {p["key"]: p for p in config.get("products", [])}
    policy_max = int(config.get("policy", {}).get("max_value", 1_000_000))
    is_online = signals.coverage_tier == "digital_only" or "online_virtual" in signals.event_categories
    seen_keys: set[str] = set()
    validated: list[RecommendedProduct] = []

    for item in llm_response.recommended_items:
        key = item.product_key.strip().lower()
        if key in seen_keys:
            continue
        if key not in products_by_key:
            guardrails_applied.append(
                f"Removed unknown product '{item.product_key}' not in active company catalog."
            )
            continue

        product = products_by_key[key]

        # Online event cannot use physical transport
        if is_online and key in ("ride", "express"):
            guardrails_applied.append(
                f"Removed {product['name']}: virtual/online event has no physical transport demand."
            )
            continue

        # City coverage check
        if not _is_product_supported_in_city(product, signals.coverage_tier):
            guardrails_applied.append(
                f"Removed {product['name']}: not supported in {signals.city_label} ({signals.coverage_tier} coverage)."
            )
            continue

        # Lead-time check
        min_lead = int(product.get("min_lead_days", 7))
        if signals.days_until_event is not None and signals.days_until_event < min_lead:
            if key == "app":
                guardrails_applied.append(
                    f"Removed In-App Visibility: requires {min_lead} days lead time, only {signals.days_until_event} days left."
                )
                continue
            warnings.append(
                f"{product['name']} normally requires {min_lead} days lead time (event is {signals.days_until_event} days away)."
            )

        value = int(round(item.value_usd))

        # Cash policy enforcement
        if key == "cash":
            limit, reason = cash_limit_for_score(score, config, signals)
            if limit <= 0:
                guardrails_applied.append(f"Removed Cash: {reason}")
                continue
            if value > limit:
                guardrails_applied.append(
                    f"Capped Cash from ${value:,} to policy limit ${limit:,}."
                )
                value = limit

        # Value bounds enforcement
        prod_min = int(product.get("min_value_usd", 1))
        prod_max = min(int(product.get("max_value_usd", policy_max)), policy_max)
        if value < prod_min:
            guardrails_applied.append(
                f"Raised {product['name']} from ${value:,} to minimum ${prod_min:,}."
            )
            value = prod_min
        elif value > prod_max:
            guardrails_applied.append(
                f"Capped {product['name']} from ${value:,} to maximum ${prod_max:,}."
            )
            value = prod_max

        seen_keys.add(key)
        validated.append(
            RecommendedProduct(
                key=key,
                name=product["name"],
                category=product.get("category", "in_kind"),
                priority=item.priority,
                fit_score=item.fit_score,
                value=value,
                terms=item.terms.strip() or product.get("default_terms", ""),
                rationale=item.rationale.strip(),
            )
        )

    # If guardrails stripped everything on an eligible proposal, fall back to deterministic selection
    if not validated:
        fallback = build_rules_only_recommendation(
            signals=signals,
            score=score,
            escalations=escalations,
            missing_info=missing_info,
            full_text=full_text,
            config=config,
            fallback_reason="All LLM-selected products were disqualified by hard policy guardrails.",
        )
        fallback.guardrails_applied = guardrails_applied + fallback.guardrails_applied
        return fallback

    # Ensure exactly at least one primary item
    if not any(v.priority == "primary" for v in validated):
        validated[0].priority = "primary"

    valid_duty_keys = {d["key"] for d in config.get("duties", [])}
    cleaned_duties = [d for d in llm_response.duties if d in valid_duty_keys]
    removed_duties = [d for d in llm_response.duties if d not in valid_duty_keys]
    if removed_duties:
        guardrails_applied.append(
            f"Removed unknown duties not in company config: {', '.join(removed_duties)}."
        )
    if not cleaned_duties:
        cleaned_duties = [
            d for d in tier.get("default_duties", []) if d in valid_duty_keys
        ]

    has_disqualifier = any(e.severity == "disqualifier" for e in escalations)
    if has_disqualifier:
        warnings.append(
            "A compliance or competitor-exclusivity disqualifier was detected; manual review required before sending."
        )

    offer_draft = _build_offer_draft(
        validated, cleaned_duties, llm_response.offer_note, config
    )

    status: str = "escalate_review" if has_disqualifier else "recommended"

    return SponsorshipRecommendation(
        kb_version=config["kb_version"],
        mode_used="hybrid",
        fallback_reason=None,
        status=status,
        tier=tier_id,
        overall_score=score,
        confidence=round(llm_response.confidence, 2),
        summary=llm_response.summary.strip(),
        detected_signals=signals,
        recommended_types=validated,
        offer_draft=offer_draft,
        escalations=escalations,
        missing_info=missing_info,
        warnings=warnings,
        guardrails_applied=guardrails_applied,
    )
