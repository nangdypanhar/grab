import os
from threading import Lock

import groq
from dotenv import load_dotenv
from pydantic import BaseModel

from .evidence import is_quoted, text_by_page
from .prompts import PARTNERSHIP_PROMPT, SECOND_LOOK_PROMPT, SYSTEM_PROMPT
from .schemas import (
    DocumentInformation,
    ExtractionResponse,
    PartnershipInformation
)


load_dotenv()

_GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# When a rate limit is reached, the client waits as long as Groq asks and
# tries again. A long document may need several waits.
client = (
    groq.Groq(api_key=_GROQ_API_KEY, max_retries=8, timeout=120)
    if _GROQ_API_KEY
    else None
)

# Must be a model that supports strict structured outputs:
# https://console.groq.com/docs/structured-outputs
MODEL = os.getenv("GROQ_MODEL") or "openai/gpt-oss-120b"

# One request at a time. Requests sent together use up the tokens per minute
# at once, and then only make each other fail.
_request_lock = Lock()


class DocumentTooLongError(ValueError):
    """The text does not fit in one request. The message is safe to show."""


def strict_schema(schema: type[BaseModel]) -> dict:
    """Return the JSON schema in the form that Groq's strict mode needs:
    every field required, no other fields allowed, and no defaults."""

    def convert(node):

        if isinstance(node, list):
            return [convert(item) for item in node]

        if not isinstance(node, dict):
            return node

        # In these two the keys are names of fields and models, not keywords
        result = {
            key: (
                {name: convert(item) for name, item in value.items()}
                if key in ("properties", "$defs")
                else convert(value)
            )
            for key, value in node.items()
            if key not in ("default", "title")
        }

        if "properties" in result:
            result["required"] = list(result["properties"])
            result["additionalProperties"] = False

        return result

    return convert(schema.model_json_schema())


def ask_groq[Response: BaseModel](
    system_instruction: str,
    contents: list[str],
    schema: type[Response],
    seed: int | None = None
) -> Response:
    """Send one request and return the answer checked against the schema.

    Raises ValueError when the answer is empty or malformed.
    """

    if client is None:
        raise RuntimeError(
            "Groq API key is not configured. "
            "Set the GROQ_API_KEY environment variable."
        )

    try:
        with _request_lock:
            response = client.chat.completions.create(

                model=MODEL,

                messages=[
                    {"role": "system", "content": system_instruction},
                    {"role": "user", "content": "\n\n".join(contents)}
                ],

                response_format={
                    "type": "json_schema",
                    "json_schema": {
                        "name": schema.__name__,
                        "strict": True,
                        "schema": strict_schema(schema)
                    }
                },

                temperature=0,

                seed=seed,

                # Reasoning counts towards the token limits
                reasoning_effort="low"
            )
    except groq.APIStatusError as error:
        if error.status_code == 413:
            raise DocumentTooLongError(
                "The document is too long for the token limit of the "
                "Groq account."
            ) from error
        raise

    text = response.choices[0].message.content

    if not text:
        raise ValueError("Groq returned an empty response.")

    return schema.model_validate_json(text)


def prepare_document(document_data: dict) -> str:

    content = []

    # Extract text
    for item in document_data.get("text_content", []):

        page = item.get("page", "Unknown")
        text = item.get("text", "")

        content.append(
            f"\n[PAGE {page}]\n{text}"
        )

    # Extract tables
    for table in document_data.get("tables", []):

        page = table.get("page", "Unknown")

        content.append(
            f"\n[TABLE - PAGE {page}]\n"
            + str(table.get("data", []))
        )

    return "\n".join(content)


def extract_information(document_data: dict) -> dict:

    document_text = prepare_document(document_data)

    if not document_text.strip():
        raise ValueError("No document content available.")

    result = ask_groq(
        system_instruction=SYSTEM_PROMPT,
        contents=["Extract information from this proposal:", document_text],
        schema=ExtractionResponse
    )

    return result.model_dump()


def extract_partnership(document_data: dict) -> dict:
    """A request of its own: together with extract_information, a long
    document would not fit in the token limit."""

    result = ask_groq(
        system_instruction=PARTNERSHIP_PROMPT,
        contents=["PROPOSAL TEXT:", prepare_document(document_data)],
        schema=PartnershipInformation
    )

    return result.model_dump()


def find_missing_details(extracted_data: dict, document_data: dict) -> dict:
    """Ask again when the title or organizer was not found.

    Returns the document information, completed only with details whose quote
    is really in the document.
    """

    details = extracted_data["document_information"]

    if all(details[name]["value"] for name in ("event_title", "organizer")):
        return details

    found = ask_groq(
        system_instruction=SECOND_LOOK_PROMPT,
        contents=["PROPOSAL TEXT:", prepare_document(document_data)],
        schema=DocumentInformation
    ).model_dump()
    pages = text_by_page(document_data)

    return {
        name: (
            found[name]
            if not field["value"] and found[name]["value"] and any(
                is_quoted(quote["text"], quote["page"], pages)
                for quote in found[name]["evidence"]
            )
            else field
        )
        for name, field in details.items()
    }
