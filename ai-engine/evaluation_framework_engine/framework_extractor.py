import logging

import groq

from information_extractor.evidence import is_quoted, text_by_page
from information_extractor.extractor import (
    DocumentTooLongError,
    ask_groq,
    prepare_document
)

from .errors import FrameworkExtractionError, FrameworkSourceError
from .prompts.framework_extraction_prompt import FRAMEWORK_EXTRACTION_PROMPT
from .schemas import FrameworkExtractionResult, FrameworkInput


logger = logging.getLogger("uvicorn.error")


def extract_from_document(
    document_data: dict
) -> tuple[FrameworkInput, list[str]]:
    """Extract a framework from a guideline read by Engine 1 (read_document).

    Returns the framework as stated in the source, and notes for the user.
    """

    source = prepare_document(document_data)

    if not source.strip():
        raise FrameworkSourceError("No text was found in the guideline.")

    result = _ask(source)

    return _to_input(result, text_by_page(document_data))


def extract_from_text(instructions: str) -> tuple[FrameworkInput, list[str]]:
    """Extract a framework from instructions typed by the user."""

    if not instructions.strip():
        raise FrameworkSourceError("The evaluation instructions are empty.")

    result = _ask(instructions)

    # Typed text has no pages
    for item in result.criteria:
        item.source_reference.page = None

    pages = text_by_page(
        {"text_content": [{"page": None, "text": instructions}]}
    )

    return _to_input(result, pages)


def _ask(source: str) -> FrameworkExtractionResult:

    try:
        return ask_groq(
            system_instruction=FRAMEWORK_EXTRACTION_PROMPT,
            contents=[f"GUIDELINE:\n{source}"],
            schema=FrameworkExtractionResult
        )
    except DocumentTooLongError as error:
        raise FrameworkSourceError(str(error)) from error
    # ValueError covers empty and malformed responses
    except (groq.APIError, ValueError) as error:
        logger.exception("Could not extract the framework")
        raise FrameworkExtractionError(
            "The AI service could not read the guideline. Try again."
        ) from error


def _to_input(
    result: FrameworkExtractionResult,
    pages: dict
) -> tuple[FrameworkInput, list[str]]:

    data = result.model_dump(exclude={"ambiguities"})
    notes = list(result.ambiguities)

    # A criterion whose quote is not in the source may be invented
    for item in data["criteria"]:
        reference = item["source_reference"]
        reference["verified"] = is_quoted(
            reference["text"], reference["page"], pages
        )
        if not reference["verified"]:
            notes.append(
                f"\"{item['name']}\": its source text could not be found in "
                "the guideline. Check that this criterion is correct."
            )

    try:
        return FrameworkInput.model_validate(data), notes
    except ValueError as error:
        logger.exception("The extracted framework is not usable")
        raise FrameworkExtractionError(
            "The guideline could not be turned into a framework."
        ) from error
