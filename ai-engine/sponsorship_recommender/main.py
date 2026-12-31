"""Public entry point and CLI for Engine 4 (Sponsorship Recommender)."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Literal, Optional

from .recommender import generate_recommendation
from .schemas import CompanyConfigOverride


def recommend_sponsorship(
    information: dict[str, Any],
    evaluation: Optional[dict[str, Any]] = None,
    company_config: Optional[dict[str, Any] | CompanyConfigOverride] = None,
    mode: Literal["hybrid", "rules_only"] = "hybrid",
    reference_date: Optional[str] = None,
) -> dict[str, Any]:
    """Recommend a policy-compliant Grab Cambodia sponsorship package.

    Args:
        information: Output of Engine 2 (information_extractor.process_information).
        evaluation: Output of Engine 3 (proposal_evaluator.evaluate_proposal).
        company_config: Optional live CompanyConfig dict or model from the backend.
        mode: 'hybrid' (Gemini + guardrails, auto-falls back to rules_only)
              or 'rules_only' (pure deterministic calculator).
        reference_date: Optional YYYY-MM-DD override for lead-time checks.
    """
    override = None
    if isinstance(company_config, CompanyConfigOverride):
        override = company_config
    elif isinstance(company_config, dict):
        override = CompanyConfigOverride.model_validate(company_config)

    result = generate_recommendation(
        information=information,
        evaluation=evaluation or {},
        company_config=override,
        mode=mode,
        reference_date=reference_date,
    )
    return result.model_dump()


def _cli() -> None:
    parser = argparse.ArgumentParser(
        description="Run Grab Cambodia AI Sponsorship Recommender on extracted proposal JSON."
    )
    parser.add_argument(
        "information_json",
        type=Path,
        help="Path to proposal_information.json (output of Engine 2).",
    )
    parser.add_argument(
        "evaluation_json",
        type=Path,
        nargs="?",
        default=None,
        help="Optional path to proposal_evaluation.json (output of Engine 3).",
    )
    parser.add_argument(
        "--mode",
        choices=["hybrid", "rules_only"],
        default="hybrid",
        help="Recommendation mode (default: hybrid).",
    )
    parser.add_argument(
        "--reference-date",
        default=None,
        help="Optional YYYY-MM-DD reference date for lead-time checks.",
    )
    args = parser.parse_args()

    if not args.information_json.exists():
        sys.exit(f"File not found: {args.information_json}")

    information = json.loads(args.information_json.read_text(encoding="utf-8"))
    evaluation = (
        json.loads(args.evaluation_json.read_text(encoding="utf-8"))
        if args.evaluation_json and args.evaluation_json.exists()
        else {}
    )

    result = recommend_sponsorship(
        information=information,
        evaluation=evaluation,
        mode=args.mode,
        reference_date=args.reference_date,
    )
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    _cli()
