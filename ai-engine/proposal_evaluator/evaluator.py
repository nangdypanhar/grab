import json
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor

import groq

from evaluation_framework_engine.schemas import EvaluationFramework
from information_extractor.extractor import ask_groq

from .prompts import EVALUATION_PROMPT, FRAMEWORK_SCORING_PROMPT
from .schemas import Criterion, EvaluationResponse, ScoringResponse


# Groq is asked several times and the answers are combined: the majority
# for yes/no checks, the median for scores.
# Each pass is one API request. Keep PASSES odd to avoid ties.
PASSES = 5
MIN_PASSES = 3


def check_ids(criterion: Criterion) -> list[str]:

    return [
        f"{criterion.id}.{number}"
        for number in range(1, len(criterion.checks) + 1)
    ]


def ask_repeatedly[Response](
    ask: Callable[[int], Response]
) -> list[Response]:
    """Call ask with a different seed several times, tolerating a few failures."""

    with ThreadPoolExecutor(PASSES) as pool:
        futures = [pool.submit(ask, seed) for seed in range(PASSES)]

    results = []
    failures = []

    for future in futures:
        try:
            results.append(future.result())
        # ValueError covers empty, malformed or incomplete responses
        except (groq.APIError, ValueError) as error:
            failures.append(error)

    if len(results) < MIN_PASSES:
        raise RuntimeError(
            f"Only {len(results)} of {PASSES} evaluation passes succeeded, "
            f"at least {MIN_PASSES} are needed. Last error: {failures[-1]}"
        ) from failures[-1]

    return results


def answer_checks(
    document_text: str,
    criteria: list[Criterion],
    seed: int
) -> EvaluationResponse:
    """Ask Groq to answer every check once."""

    checks = {
        check_id: check
        for criterion in criteria
        for check_id, check in zip(check_ids(criterion), criterion.checks)
    }

    result = ask_groq(
        system_instruction=EVALUATION_PROMPT,
        contents=[
            f"CHECKS:\n{json.dumps(checks, ensure_ascii=False, indent=1)}",
            f"PROPOSAL TEXT:\n{document_text}"
        ],
        schema=EvaluationResponse,
        seed=seed
    )

    # Every check must be answered exactly once, or the total is wrong
    _require_each_once(
        "check", list(checks), [item.check_id for item in result.checks]
    )

    return result


def score_criteria(
    document_text: str,
    framework: EvaluationFramework,
    seed: int
) -> ScoringResponse:
    """Ask Groq to score every criterion of the framework once."""

    # Weights are left out so that they cannot influence the scores
    rules = {
        "lowest_score": 1,
        "highest_score": framework.scoring_scale,
        "purpose": framework.purpose,
        "general_rules": framework.scoring_rules,
        "criteria": [
            item.model_dump(
                include={"criterion_id", "name", "description", "instructions"}
            )
            for item in framework.criteria
        ]
    }

    result = ask_groq(
        system_instruction=FRAMEWORK_SCORING_PROMPT,
        contents=[
            f"FRAMEWORK:\n{json.dumps(rules, ensure_ascii=False, indent=1)}",
            f"PROPOSAL TEXT:\n{document_text}"
        ],
        schema=ScoringResponse,
        seed=seed
    )

    _require_each_once(
        "criterion",
        [item.criterion_id for item in framework.criteria],
        [item.criterion_id for item in result.criteria]
    )

    for item in result.criteria:
        if not 1 <= item.score <= framework.scoring_scale:
            raise ValueError(
                f"Groq gave {item.criterion_id} a score of {item.score}, "
                f"outside 1 to {framework.scoring_scale}."
            )

    return result


def _require_each_once(
    kind: str, expected: list[str], returned: list[str]
) -> None:

    if sorted(returned) != sorted(expected):
        raise ValueError(
            f"Groq did not answer each {kind} exactly once. "
            f"Expected {sorted(expected)}, got {sorted(returned)}."
        )
