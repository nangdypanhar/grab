"""Check that text quoted by the AI really appears in the document."""


def normalize_text(text: str) -> str:
    """Keep only letters and digits, so spacing and punctuation don't matter."""

    return "".join(char for char in text.lower() if char.isalnum())


def text_by_page(document_data: dict) -> dict:

    pages = {}

    for item in document_data.get("text_content", []):
        pages.setdefault(item["page"], []).append(item["text"])

    for table in document_data.get("tables", []):
        for row in table["data"]:
            pages.setdefault(table["page"], []).extend(row)

    return {
        page: normalize_text("".join(parts))
        for page, parts in pages.items()
    }


def is_quoted(text: str, page: int | None, pages: dict) -> bool:
    """Whether the page contains the text. pages: output of text_by_page."""

    quote = normalize_text(text)

    return bool(quote) and quote in pages.get(page, "")
