"""Extraction, storage and approval through the HTTP API."""

import pytest

from document_reader import upload
from evaluation_framework_engine.schemas import (
    ExtractedCriterion,
    FrameworkExtractionResult
)
from information_extractor import extractor
from information_extractor.schemas import Evidence


URL = "/api/v1/frameworks"

GUIDELINE = "Score each criterion 1-10. Objectives 60%. Budget 40%."


def extraction(page, **changes):

    values = {
        "framework_name": "Guideline",
        "scoring_scale": "1-10",
        "scoring_method": "weighted",
        "scoring_rules": [],
        "ambiguities": ["No pass mark is given."],
        "criteria": [
            ExtractedCriterion(
                name=name,
                weight=weight,
                source_reference=Evidence(page=page, text=f"{name} {weight}")
            )
            for name, weight in [("Objectives", "60%"), ("Budget", "40%")]
        ]
    }

    return FrameworkExtractionResult(**{**values, **changes})


def create(http, manual):

    response = http.post(f"{URL}/manual", json=manual)
    assert response.status_code == 201

    return response.json()["framework"]["framework_id"]


def test_default_framework(http):
    body = http.get(f"{URL}/default").json()

    assert body["validation"] == {"valid": True, "errors": [], "warnings": []}
    assert body["framework"]["status"] == "approved"
    assert body["framework"]["total_weight"] == 100
    assert len(body["framework"]["criteria"]) == 5


def test_extract_from_pdf(http, groq, monkeypatch):
    read = []

    def read_document(path):
        read.append(path)
        return {
            "text_content": [{"page": 2, "text": GUIDELINE}], "tables": []
        }

    monkeypatch.setattr(upload, "read_document", read_document)
    groq.answers[FrameworkExtractionResult] = extraction(page=2)

    response = http.post(
        f"{URL}/extract", files={"file": ("guide.pdf", b"%PDF-test")}
    )
    body = response.json()

    assert response.status_code == 201
    assert read[0].endswith(".pdf")
    assert body["framework"]["source_type"] == "uploaded_document"
    assert body["framework"]["status"] == "pending_review"
    assert body["framework"]["criteria"][0]["source_reference"] == {
        "page": 2, "text": "Objectives 60%", "verified": True
    }
    assert body["notes"] == ["No pass mark is given."]
    assert GUIDELINE in groq.calls[0][1]


def test_extract_from_text(http, groq):
    groq.answers[FrameworkExtractionResult] = extraction(
        page=1, framework_name=None
    )

    body = http.post(f"{URL}/extract", data={
        "instructions": GUIDELINE, "framework_name": "My rules"
    }).json()

    assert body["framework"]["framework_name"] == "My rules"
    assert body["framework"]["source_type"] == "text_instructions"
    assert body["framework"]["criteria"][1]["source_reference"] == {
        "page": None, "text": "Budget 40%", "verified": True
    }


def test_incomplete_extraction_is_a_draft_with_notes(http, groq):
    result = extraction(page=1, scoring_scale=None)
    result.criteria[0].source_reference.text = "made up"
    result.criteria[1].weight = None
    groq.answers[FrameworkExtractionResult] = result

    body = http.post(
        f"{URL}/extract", data={"instructions": GUIDELINE}
    ).json()

    assert body["framework"]["status"] == "draft"
    assert body["framework"]["scoring_scale"] is None
    assert body["framework"]["criteria"][1]["weight"] is None
    assert len(body["validation"]["errors"]) == 2
    assert any("could not be found" in note for note in body["notes"])


def test_extract_errors(http, groq, monkeypatch):
    def post(**request):
        return http.post(f"{URL}/extract", **request).status_code

    guide = {"file": ("guide.pdf", b"x")}

    assert post() == 400
    assert post(files=guide, data={"instructions": "x"}) == 400
    assert post(files={"file": ("guide.exe", b"x")}) == 400
    assert post(data={"instructions": "   "}) == 422

    def broken(contents, seed):
        raise ValueError("bad answer")

    groq.answers[FrameworkExtractionResult] = broken
    assert post(data={"instructions": "x"}) == 502

    monkeypatch.setattr(extractor, "client", None)
    assert post(data={"instructions": "x"}) == 503


def test_manual_framework_does_not_use_groq(http, groq, manual):
    framework_id = create(http, manual)
    body = http.get(f"{URL}/{framework_id}").json()

    assert body["framework"]["source_type"] == "manual"
    assert body["framework"]["status"] == "pending_review"
    assert groq.calls == []


def test_unknown_fields_are_refused(http, manual):
    manual["status"] = "approved"
    assert http.post(f"{URL}/manual", json=manual).status_code == 422


@pytest.mark.parametrize("framework_id", ["FW-NONE", "..%2F..", "FW-..", "x"])
def test_unknown_framework(http, framework_id):
    assert http.get(f"{URL}/{framework_id}").status_code == 404


def test_approval(http, service, manual):
    framework_id = create(http, manual)

    response = http.post(f"{URL}/{framework_id}/approve")

    assert response.status_code == 200
    assert response.json()["status"] == "approved"
    assert service.select("custom", framework_id).status == "approved"
    assert http.post(f"{URL}/{framework_id}/approve").status_code == 409


def test_invalid_framework_cannot_be_approved(http, manual):
    manual["criteria"][0]["weight"] = 10
    framework_id = create(http, manual)

    assert not http.post(f"{URL}/{framework_id}/validate").json()["valid"]
    response = http.post(f"{URL}/{framework_id}/approve")

    assert response.status_code == 422
    assert "add up to 35" in response.json()["detail"]
    status = http.get(f"{URL}/{framework_id}").json()["framework"]["status"]
    assert status == "draft"


def test_rejected_framework_can_be_edited_and_approved(http, manual):
    url = f"{URL}/{create(http, manual)}"

    assert http.post(f"{url}/reject").json()["status"] == "rejected"
    assert http.post(f"{url}/approve").status_code == 409

    edited = http.put(url, json=manual).json()["framework"]
    assert edited["status"] == "pending_review"
    assert edited["framework_version"] == "1.0"
    assert http.post(f"{url}/approve").status_code == 200


def test_editing_an_approved_framework_starts_a_version(http, service, manual):
    framework_id = create(http, manual)
    url = f"{URL}/{framework_id}"
    http.post(f"{url}/approve")

    manual["framework_name"] = "Changed"
    edited = http.put(url, json=manual).json()["framework"]
    assert edited["framework_version"] == "1.1"

    # The approved version stays in use until the new one is approved
    assert service.select("custom", framework_id).framework_version == "1.0"

    http.post(f"{url}/approve")
    assert service.select("custom", framework_id).framework_name == "Changed"
    assert [item.status for item in service.storage.versions(framework_id)] == [
        "archived", "approved"
    ]


def test_default_framework_can_be_updated(http, manual):
    http.put(f"{URL}/FW-DEFAULT", json=manual)
    before = http.get(f"{URL}/default").json()["framework"]
    http.post(f"{URL}/FW-DEFAULT/approve")
    after = http.get(f"{URL}/default").json()["framework"]

    assert before["framework_version"] == "1.1"
    assert after["framework_version"] == "1.2"
    assert after["framework_name"] == "Sponsorship review"
    assert after["evaluation_mode"] == "default"
