from information_extractor.extractor import prepare_document

from .criteria import DEFAULT_CRITERIA
from .evaluator import assess_repeatedly
from .schemas import Criterion
from .scoring import build_report


def evaluate_proposal(
    document_data: dict,
    criteria: list[Criterion] | None = None
) -> dict:
    """Evaluate a proposal and return the report.

    document_data: output of Engine 1 (read_document)
    criteria:      what to judge; the built-in criteria if not given

    Only the original text is used. The output of Engine 2 is reworded on
    every run, which would make the score change for the same proposal.
    """

    criteria = criteria or DEFAULT_CRITERIA

    document_text = prepare_document(document_data)

    if not document_text.strip():
        raise ValueError("No document content available.")

    # Step 1: Answer the yes/no checks using AI, several times
    assessments = assess_repeatedly(document_text, criteria)

    # Step 2: Calculate the score and check the quoted evidence
    return build_report(assessments, criteria, document_data)
