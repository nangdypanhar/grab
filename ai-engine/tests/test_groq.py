"""The request that every engine sends to Groq."""

from types import SimpleNamespace

import groq
import httpx
import pytest

from evaluation_framework_engine.schemas import FrameworkExtractionResult
from information_extractor import extractor
from information_extractor.schemas import (
    DocumentInformation,
    ExtractionResponse,
    PartnershipInformation
)
from proposal_evaluator.schemas import EvaluationResponse, ScoringResponse
from reviewer_advisor.schemas import AdviceDraft


SCHEMAS = [
    ExtractionResponse, EvaluationResponse, ScoringResponse,
    FrameworkExtractionResult, PartnershipInformation, AdviceDraft,
    DocumentInformation
]


def objects(node):
    """Every object schema inside a schema."""

    if isinstance(node, dict):
        if "properties" in node:
            yield node
        node = list(node.values())
    if isinstance(node, list):
        for item in node:
            yield from objects(item)


@pytest.mark.parametrize("schema", SCHEMAS)
def test_schema_is_strict(schema):
    found = list(objects(extractor.strict_schema(schema)))

    assert found
    for item in found:
        assert item["required"] == list(item["properties"])
        assert item["additionalProperties"] is False
        assert not any("default" in field for field in item["properties"].values())


def reply_with(monkeypatch, create):

    monkeypatch.setattr(extractor, "client", SimpleNamespace(
        chat=SimpleNamespace(completions=SimpleNamespace(create=create))
    ))


def status_error(code):

    request = httpx.Request("POST", "https://groq.test")

    return groq.APIStatusError(
        "refused", response=httpx.Response(code, request=request), body=None
    )


def test_empty_answer(monkeypatch):
    message = SimpleNamespace(content=None)
    reply_with(monkeypatch, lambda **_: SimpleNamespace(
        choices=[SimpleNamespace(message=message)]
    ))
    with pytest.raises(ValueError, match="empty"):
        extractor.ask_groq("", [""], ScoringResponse)


def test_too_long_document_is_explained(monkeypatch, http):
    def create(**_):
        raise status_error(413)

    reply_with(monkeypatch, create)
    response = http.post(
        "/api/v1/frameworks/extract", data={"instructions": "x"}
    )

    assert response.status_code == 422
    assert "too long" in response.json()["detail"]


def test_missing_key(monkeypatch):
    monkeypatch.setattr(extractor, "client", None)
    with pytest.raises(RuntimeError, match="GROQ_API_KEY"):
        extractor.ask_groq("", [""], ScoringResponse)
