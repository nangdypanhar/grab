from evaluation_framework_engine.schemas import EvaluationFramework
from information_extractor.extractor import prepare_document

from .criteria import DEFAULT_CRITERIA
from .evaluator import answer_checks, ask_repeatedly, score_criteria
from .schemas import Criterion
from .scoring import build_framework_report, build_report


def evaluate_proposal(
    document_data: dict,
    criteria: list[Criterion] | None = None,
    framework: EvaluationFramework | None = None
) -> dict:
    """Evaluate a proposal and return the report.

    document_data: output of Engine 1 (read_document)
    criteria:      yes/no checks; the built-in ones if not given
    framework:     score each criterion of this approved framework instead of
                   answering yes/no checks (see evaluation_framework_engine)

    Only the original text is used. The output of Engine 2 is reworded on
    every run, which would make the score change for the same proposal.
    """

    if criteria and framework:
        raise ValueError("Use either criteria or a framework, not both.")

    if framework and framework.status != "approved":
        raise ValueError("The framework is not approved.")

    document_text = prepare_document(document_data)

    if not document_text.strip():
        raise ValueError("No document content available.")

    # In both cases: ask the AI several times, then calculate the score and
    # check the quoted evidence in Python
    if framework:
        assessments = ask_repeatedly(
            lambda seed: score_criteria(document_text, framework, seed)
        )
        return build_framework_report(assessments, framework, document_data)

    criteria = criteria or DEFAULT_CRITERIA

    assessments = ask_repeatedly(
        lambda seed: answer_checks(document_text, criteria, seed)
    )
    return build_report(assessments, criteria, document_data)
