import os

from google import genai
from google.genai import types
from dotenv import load_dotenv

from .prompts import SYSTEM_PROMPT
from .schemas import ExtractionResponse


load_dotenv()

_GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

client = genai.Client(api_key=_GEMINI_API_KEY) if _GEMINI_API_KEY else None

MODEL = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.5-flash-lite"
)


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

    if client is None:
        raise RuntimeError(
            "Gemini API key is not configured. "
            "Set the GEMINI_API_KEY environment variable."
        )

    document_text = prepare_document(document_data)

    if not document_text.strip():
        raise ValueError("No document content available.")

    response = client.models.generate_content(

        model=MODEL,

        contents=[
            SYSTEM_PROMPT,
            "Extract information from this proposal:",
            document_text
        ],

        config=types.GenerateContentConfig(

            response_mime_type="application/json",

            response_schema=ExtractionResponse,

            temperature=0.1,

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

    # Validate response with Pydantic
    result = ExtractionResponse.model_validate_json(
        response.text
    )

    return result.model_dump()