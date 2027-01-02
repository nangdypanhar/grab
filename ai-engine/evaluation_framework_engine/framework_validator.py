from collections import Counter
from itertools import combinations

from pydantic import ValidationError

from .schemas import (
    EvaluationCriterion,
    EvaluationFramework,
    FrameworkValidationResult
)


SUPPORTED_SCALES = (3, 4, 5, 10, 100)

# Share of the shorter name's words that two names must have in common
OVERLAP = 0.6

_COMMON_WORDS = {"and", "or", "of", "the", "a", "an", "for", "in", "to", "&"}


def _label(criterion: EvaluationCriterion) -> str:

    return f"\"{criterion.name}\"" if criterion.name else criterion.criterion_id


def _check_weights(
    framework: EvaluationFramework,
    errors: list[str],
    warnings: list[str]
) -> None:

    weights = [item.weight for item in framework.criteria]

    if framework.scoring_method == "average":
        if any(weight is not None for weight in weights):
            warnings.append(
                "Weights are not used when all criteria count equally."
            )
        return

    for item in framework.criteria:
        if item.weight is None:
            errors.append(f"{_label(item)} has no weight.")
        elif item.weight <= 0:
            errors.append(f"The weight of {_label(item)} must be more than 0.")

    if (
        framework.scoring_method == "weighted"
        and weights
        and None not in weights
        and abs(sum(weights) - 100) > 0.01
    ):
        errors.append(
            f"The weights add up to {framework.total_weight:g}, "
            "but they must add up to 100."
        )


def _check_overlap(
    criteria: list[EvaluationCriterion],
    warnings: list[str]
) -> None:

    words = {
        index: set(item.name.lower().split()) - _COMMON_WORDS
        for index, item in enumerate(criteria)
    }

    for first, second in combinations(range(len(criteria)), 2):

        shortest = min(len(words[first]), len(words[second]))
        shared = len(words[first] & words[second])

        if shortest and shared / shortest >= OVERLAP:
            warnings.append(
                f"{_label(criteria[first])} and {_label(criteria[second])} "
                "may overlap, so the same thing could be scored twice."
            )


def validate_framework(
    framework: EvaluationFramework | dict
) -> FrameworkValidationResult:
    """Check a normalized framework. Reports problems and never repairs them."""

    try:
        # Checked again because a model can be changed after it was created
        framework = EvaluationFramework.model_validate(
            framework
            if isinstance(framework, dict)
            else framework.model_dump()
        )
    except ValidationError as error:
        return FrameworkValidationResult(
            valid=False,
            errors=[
                f"{'.'.join(map(str, item['loc']))}: {item['msg']}"
                for item in error.errors()
            ]
        )

    errors = []
    warnings = []

    if not framework.framework_name.strip():
        errors.append("The framework has no name.")

    if framework.scoring_scale is None:
        errors.append("The scoring scale is missing.")
    elif framework.scoring_scale not in SUPPORTED_SCALES:
        errors.append(
            f"A scoring scale of {framework.scoring_scale} is not supported. "
            f"Use one of {', '.join(map(str, SUPPORTED_SCALES))}."
        )

    if framework.scoring_method is None:
        errors.append("The scoring method is missing.")
    else:
        _check_weights(framework, errors, warnings)

    if not framework.criteria:
        errors.append("The framework has no criteria.")

    ids = Counter(item.criterion_id for item in framework.criteria)

    for criterion_id, count in ids.items():
        if not criterion_id.strip():
            errors.append("A criterion has no id.")
        elif count > 1:
            errors.append(
                f"The criterion id {criterion_id} is used {count} times."
            )

    for item in framework.criteria:
        if not item.name.strip():
            errors.append(f"Criterion {item.criterion_id} has no name.")
        if not item.description:
            warnings.append(f"{_label(item)} has no description.")
        if not item.instructions:
            warnings.append(f"{_label(item)} has no scoring instructions.")

    _check_overlap(framework.criteria, warnings)

    return FrameworkValidationResult(
        valid=not errors,
        errors=errors,
        warnings=warnings
    )
