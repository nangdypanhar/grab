from statistics import median

from evaluation_framework_engine.schemas import EvaluationFramework
from information_extractor.evidence import is_quoted, text_by_page
from information_extractor.schemas import Evidence

from .evaluator import check_ids
from .schemas import Criterion, EvaluationResponse, ScoringResponse


# Lowest overall score (out of 100) for each recommendation
RECOMMENDATIONS = [
    (75, "recommended"),
    (50, "needs_revision"),
    (0, "not_recommended")
]

# Scores for one criterion that differ by more than this share of the scale
# are reported as inconsistent
MAX_SPREAD = 0.2


def _recommendation(overall: float) -> str:

    return next(
        label for minimum, label in RECOMMENDATIONS if overall >= minimum
    )


def _verify(evidence: list[Evidence], pages: dict) -> list[dict]:
    """Check that each quote really appears on the page it cites."""

    return [
        {
            **quote.model_dump(),
            "verified": is_quoted(quote.text, quote.page, pages)
        }
        for quote in evidence
    ]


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
    """Turn Groq's yes/no answers into a score calculated in Python."""

    pages = text_by_page(document_data)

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

            evidence = _verify(item.evidence, pages)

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


def _framework_total(
    scores: dict[str, float], framework: EvaluationFramework
) -> float:
    """Weighted total out of 100, from the score of each criterion."""

    weights = _weights(framework)
    points = sum(
        weights[criterion_id] * score / framework.scoring_scale
        for criterion_id, score in scores.items()
    )

    return round(points / sum(weights.values()) * 100, 1)


def _weights(framework: EvaluationFramework) -> dict[str, float]:

    return {
        item.criterion_id: (
            1 if framework.scoring_method == "average" else item.weight
        )
        for item in framework.criteria
    }


def build_framework_report(
    assessments: list[ScoringResponse],
    framework: EvaluationFramework,
    document_data: dict
) -> dict:
    """Turn Groq's scores per criterion into a total calculated in Python."""

    pages = text_by_page(document_data)
    scale = framework.scoring_scale
    weights = _weights(framework)
    total_weight = sum(weights.values())

    passes = [
        {item.criterion_id: item for item in assessment.criteria}
        for assessment in assessments
    ]

    results = []
    warnings = []
    final = {}

    for criterion in framework.criteria:

        criterion_id = criterion.criterion_id
        answers = [answered[criterion_id] for answered in passes]
        scores = [item.score for item in answers]

        score = median(scores)
        final[criterion_id] = score

        # Explain the result with the pass that is closest to it
        item = min(answers, key=lambda answer: abs(answer.score - score))
        evidence = _verify(item.evidence, pages)

        if max(scores) - min(scores) > MAX_SPREAD * scale:
            warnings.append(
                f"{criterion.name}: the AI was not consistent, with scores "
                f"from {min(scores)} to {max(scores)} out of {scale}. "
                "Please check it yourself."
            )

        if score > 1 and not any(quote["verified"] for quote in evidence):
            warnings.append(
                f"{criterion.name}: no quote could be confirmed for this "
                "score. Please check it yourself."
            )

        if criterion.required and not item.addressed:
            warnings.append(
                f"{criterion.name}: this criterion is required, but the "
                "proposal does not address it."
            )

        share = weights[criterion_id] / total_weight * 100

        results.append({
            "id": criterion_id,
            "name": criterion.name,
            "weight": criterion.weight,
            "required": criterion.required,
            "addressed": item.addressed,
            "score": score,
            "max_score": scale,
            "pass_scores": scores,
            # Points out of 100 that this criterion adds to the total
            "weighted_score": round(share * score / scale, 2),
            "reason": item.reason,
            "evidence": evidence,
            "missing_information": item.missing_information
        })

    overall = _framework_total(final, framework)

    pass_totals = [
        _framework_total(
            {key: item.score for key, item in answered.items()}, framework
        )
        for answered in passes
    ]
    lowest = min(overall, *pass_totals)
    highest = max(overall, *pass_totals)

    if _recommendation(lowest) != _recommendation(highest):
        warnings.append(
            f"The total was between {lowest} and {highest} when the AI scored "
            "the proposal several times, which changes the recommendation."
        )

    return {
        "overall_score": overall,
        "score_range": [lowest, highest],
        "recommendation": _recommendation(overall),
        "criteria": results,
        "warnings": warnings,
        # What was used, so that the result can be explained later
        "framework": framework.model_dump(
            include={
                "framework_id",
                "framework_name",
                "framework_version",
                "evaluation_mode",
                "scoring_scale",
                "scoring_method",
                "final_evaluation_type"
            }
        )
    }
