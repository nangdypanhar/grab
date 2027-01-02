import json
from concurrent.futures import ThreadPoolExecutor

from google.genai import errors, types

from information_extractor.extractor import MODEL, client

from .prompts import EVALUATION_PROMPT
from .schemas import Criterion, EvaluationResponse


# The checks are answered several times and the majority answer is used.
# Each pass is one API request. Keep PASSES odd to avoid ties.
PASSES = 5
MIN_PASSES = 3


def check_ids(criterion: Criterion) -> list[str]:

    return [
        f"{criterion.id}.{number}"
        for number in range(1, len(criterion.checks) + 1)
    ]


def assess_repeatedly(
    document_text: str,
    criteria: list[Criterion]
) -> list[EvaluationResponse]:
    """Answer the checks several times, tolerating a few failed passes."""

    with ThreadPoolExecutor(PASSES) as pool:
        futures = [
            pool.submit(answer_checks, document_text, criteria, seed)
            for seed in range(PASSES)
        ]

    results = []
    failures = []

    for future in futures:
        try:
            results.append(future.result())
        # ValueError covers empty, malformed or incomplete responses
        except (errors.APIError, ValueError) as error:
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
    """Ask Gemini to answer every check once."""

    if client is None:
        raise RuntimeError(
            "Gemini API key is not configured. "
            "Set the GEMINI_API_KEY environment variable."
        )

    checks = {
        check_id: check
        for criterion in criteria
        for check_id, check in zip(check_ids(criterion), criterion.checks)
    }

    response = client.models.generate_content(

        model=MODEL,

        contents=[
            f"CHECKS:\n{json.dumps(checks, ensure_ascii=False, indent=1)}",
            f"PROPOSAL TEXT:\n{document_text}"
        ],

        config=types.GenerateContentConfig(

            system_instruction=EVALUATION_PROMPT,

            response_mime_type="application/json",

            response_schema=EvaluationResponse,

            temperature=0,

            seed=seed,

            # Wait and retry when Gemini is busy or rate limited. The waits add up to
            # about two minutes, because the free tier limit is counted per minute
            http_options=types.HttpOptions(
                retry_options=types.HttpRetryOptions(
                    attempts=6,
                    initial_delay=4
                )
            )
        )
    )

    if not response.text:
        raise ValueError("Gemini returned an empty response.")

    result = EvaluationResponse.model_validate_json(response.text)

    # Every check must be answered exactly once, or the total is wrong
    returned = sorted(item.check_id for item in result.checks)

    if returned != sorted(checks):
        raise ValueError(
            "Gemini did not answer each check exactly once. "
            f"Expected {sorted(checks)}, got {returned}."
        )

    return result
