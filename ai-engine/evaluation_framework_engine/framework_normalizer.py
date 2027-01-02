import re

from .schemas import (
    EvaluationCriterion,
    EvaluationFramework,
    EvaluationMode,
    FrameworkInput,
    SourceType
)


# "30", "30%", "12.5 percent", "12,5%", "30 points"
_WEIGHT = re.compile(
    r"(\d+(?:\.\d+|,\d{1,2})?)\s*(?:%|percent|points?|pts?\.?|marks?)?",
    re.IGNORECASE
)


def _clean(text: str | None) -> str | None:

    return " ".join((text or "").split()) or None


def parse_weight(value: float | str | None) -> float | None:
    """Return the number in a weight, or None if it is not clearly one."""

    if value is None or isinstance(value, (int, float)):
        return value

    match = _WEIGHT.fullmatch(value.strip())

    return float(match[1].replace(",", ".")) if match else None


def parse_scale(value: int | str | None) -> int | None:
    """Return the highest score of a scale such as "1-10" or "out of 5"."""

    if value is None or isinstance(value, int):
        return value

    # A decimal such as "4.5" is not a scale that can be read safely
    if re.search(r"\d[.,]\d", value):
        return None

    numbers = sorted({int(number) for number in re.findall(r"\d+", value)})

    if len(numbers) == 1:
        return numbers[0]

    # Either the two ends ("1-5") or every step ("1, 2, 3, 4, 5")
    if numbers and numbers[0] <= 1:
        steps = list(range(numbers[0], numbers[0] + len(numbers)))
        if len(numbers) == 2 or numbers == steps:
            return numbers[-1]

    return None


def _normalize_weights(
    source: FrameworkInput,
    notes: list[str]
) -> list[float | None]:

    weights = []

    for item in source.criteria:
        weight = parse_weight(item.weight)
        if weight is None and _clean(str(item.weight or "")):
            notes.append(
                f"\"{item.name}\": the weight \"{item.weight}\" is not a "
                "clear number. Enter it yourself."
            )
        weights.append(weight)

    # Shares of 1 (0.3, 0.7) mean the same as percentages (30, 70)
    is_share = (
        source.scoring_method == "weighted"
        and bool(weights)
        and all(weight is not None and 0 < weight <= 1 for weight in weights)
        and abs(sum(weights) - 1) < 0.001
        and not any("%" in str(item.weight) for item in source.criteria)
    )

    if is_share:
        notes.append("Weights that add up to 1 were changed to percentages.")
        weights = [round(weight * 100, 4) for weight in weights]

    return weights


def _criterion_ids(source: FrameworkInput) -> list[str]:
    """Keep the ids that were given and generate the others."""

    given = [_clean(item.criterion_id) for item in source.criteria]
    free = (
        candidate
        for number in range(1, 2 * len(given) + 1)
        if (candidate := f"C{number:03}") not in given
    )

    return [criterion_id or next(free) for criterion_id in given]


def normalize_framework(
    source: FrameworkInput,
    *,
    framework_id: str,
    evaluation_mode: EvaluationMode,
    source_type: SourceType,
    framework_version: str = "1.0"
) -> tuple[EvaluationFramework, list[str]]:
    """Convert any input to the standard format, without using AI.

    Returns the framework and notes about what was converted or unclear.
    Missing values stay empty for the validator to report.
    """

    notes = []

    weights = _normalize_weights(source, notes)

    scale = parse_scale(source.scoring_scale)

    if scale is None and _clean(str(source.scoring_scale or "")):
        notes.append(
            f"The scoring scale \"{source.scoring_scale}\" is not clear. "
            "Choose one yourself."
        )
    elif isinstance(source.scoring_scale, str) and re.match(
        r"\s*0\s*\D", source.scoring_scale
    ):
        notes.append(
            f"The source scale starts at 0. Scores will be from 1 to {scale}."
        )

    criteria = [
        EvaluationCriterion(
            criterion_id=criterion_id,
            name=_clean(item.name) or "",
            description=_clean(item.description),
            weight=weight,
            instructions=_clean(item.instructions),
            required=bool(item.required),
            source_reference=item.source_reference
        )
        for item, criterion_id, weight in zip(
            source.criteria, _criterion_ids(source), weights
        )
    ]

    framework = EvaluationFramework(
        framework_id=framework_id,
        framework_name=_clean(source.framework_name) or "",
        framework_version=framework_version,
        evaluation_mode=evaluation_mode,
        source_type=source_type,
        scoring_scale=scale,
        scoring_method=source.scoring_method,
        purpose=_clean(source.purpose),
        final_evaluation_type=source.final_evaluation_type,
        scoring_rules=[
            rule for text in source.scoring_rules if (rule := _clean(text))
        ],
        criteria=criteria
    )

    return framework, notes
