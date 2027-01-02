"""Asking again for basic details that the first reading missed."""

from information_extractor import process_information
from information_extractor.schemas import (
    DocumentInformation,
    Evidence,
    ExtractedField,
    ExtractionResponse
)
from samples import EXTRACTION


DOCUMENT = {
    "text_content": [
        {"page": 1, "text": "Retail Meets Mobility"},
        {"page": 1, "text": "CHIPMONG"}
    ]
}


def field(value, quote):

    return ExtractedField(
        value=value, status="found", confidence=0.9,
        evidence=[Evidence(page=1, text=quote)]
    )


def details(**found):

    return DocumentInformation(**{
        **dict(EXTRACTION.document_information), **found
    })


def first_reading(**found):

    return EXTRACTION.model_copy(
        update={"document_information": details(**found)}
    )


def test_missing_details_are_found_again(groq):
    groq.answers[ExtractionResponse] = EXTRACTION
    groq.answers[DocumentInformation] = details(
        event_title=field("Retail Meets Mobility", "Retail Meets Mobility"),
        organizer=field("Invented Ltd", "Invented Ltd")
    )
    found = process_information(DOCUMENT)

    assert found["document_information"]["event_title"]["value"] == (
        "Retail Meets Mobility"
    )
    # Not in the document, so it is not trusted
    assert found["document_information"]["organizer"]["value"] is None
    assert "event_title" not in found["validation"]["missing_fields"]


def test_nothing_is_asked_twice_without_need(groq):
    groq.answers[ExtractionResponse] = first_reading(
        event_title=field("A", "Retail"), organizer=field("B", "CHIPMONG")
    )
    found = process_information(DOCUMENT)

    assert found["document_information"]["event_title"]["value"] == "A"
    assert "DocumentInformation" not in [name for name, _ in groq.calls]


def test_failing_to_ask_again_keeps_the_first_answer(groq):
    def broken(contents, seed):
        raise ValueError("malformed")

    groq.answers[ExtractionResponse] = first_reading(
        event_title=field("A", "Retail")
    )
    groq.answers[DocumentInformation] = broken
    found = process_information(DOCUMENT)

    assert found["document_information"]["event_title"]["value"] == "A"
