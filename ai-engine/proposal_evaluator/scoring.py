from .evaluator import check_ids
from .schemas import Criterion, EvaluationResponse


# Lowest overall score (out of 100) for each recommendation
RECOMMENDATIONS = [
    (75, "recommended"),
    (50, "needs_revision"),
    (0, "not_recommended")
]


def _normalize(text: str) -> str:
    """Keep only letters and digits, so spacing and punctuation don't matter."""

    return "".join(char for char in text.lower() if char.isalnum())


def _text_by_page(document_data: dict) -> dict:

    pages = {}

    for item in document_data.get("text_content", []):
        pages.setdefault(item["page"], []).append(item["text"])

    for table in document_data.get("tables", []):
        for row in table["data"]:
            pages.setdefault(table["page"], []).extend(row)

    return {
        page: _normalize("".join(parts))
        for page, parts in pages.items()
    }


def _recommendation(overall: float) -> str:

    return next(
        label for minimum, label in RECOMMENDATIONS if overall >= minimum
    )


def _overall_score(met: set, criteria: list[Criterion]) -> float:
    """Weighted total out of 100, from the ids of the checks that are met."""

    total_weight = sum(criterion.weight for criterion in criteria)
    points = sum(
        criterion.weight
        * len(met.intersection(check_ids(criterion)))
        / len(criterion.checks)
        for criterion in criteria
    )

    return round(points / total_weight * 100, 1)


def build_report(
    assessments: list[EvaluationResponse],
    criteria: list[Criterion],
    document_data: dict
) -> dict:
    """Turn Gemini's yes/no answers into a score calculated in Python."""

    pages = _text_by_page(document_data)

    passes = [
        {item.check_id: item for item in assessment.checks}
        for assessment in assessments
    ]

    results = []
    warnings = []
    met = set()
    disputed = set()

    for criterion in criteria:

        checks = []

        for check_id, check in zip(check_ids(criterion), criterion.checks):

            answers = [answered[check_id] for answered in passes]
            yes_votes = sum(item.answer == "yes" for item in answers)

            # A tie counts as not met
            answer = "yes" if yes_votes > len(answers) / 2 else "no"
            item = next(item for item in answers if item.answer == answer)

            if answer == "yes":
                met.add(check_id)

            if 0 < yes_votes < len(answers):
                disputed.add(check_id)
                warnings.append(
                    f"{criterion.name}: the AI was not consistent on "
                    f"\"{check}\" ({yes_votes} of {len(answers)} said yes). "
                    "Please check it yourself."
                )

            # Check that each quote really appears on the page it cites
            evidence = []
            for quote in item.evidence:
                text = _normalize(quote.text)
                evidence.append({
                    **quote.model_dump(),
                    "verified": bool(text) and text in pages.get(quote.page, "")
                })

            if answer == "yes" and not any(q["verified"] for q in evidence):
                warnings.append(
                    f"{criterion.name}: no quote could be confirmed for "
                    f"\"{check}\" Please check it yourself."
                )

            checks.append({
                "check": check,
                "met": answer == "yes",
                "yes_votes": yes_votes,
                "total_votes": len(answers),
                "reason": item.reason,
                "evidence": evidence,
                "improvement": "" if answer == "yes" else item.improvement
            })

        results.append({
            "id": criterion.id,
            "name": criterion.name,
            "weight": criterion.weight,
            "checks_met": sum(item["met"] for item in checks),
            "checks_total": len(checks),
            "checks": checks
        })

    overall = _overall_score(met, criteria)

    # What the score would be if every disputed check went the other way
    lowest = _overall_score(met - disputed, criteria)
    highest = _overall_score(met | disputed, criteria)

    if _recommendation(lowest) != _recommendation(highest):
        warnings.append(
            f"The disputed checks could move the score between {lowest} and "
            f"{highest}, which changes the recommendation."
        )

    return {
        "overall_score": overall,
        "score_range": [lowest, highest],
        "recommendation": _recommendation(overall),
        "criteria": results,
        "warnings": warnings
    }
