"""Documents, information, background evaluations and errors over HTTP."""

import time

import pytest

import api
from document_reader import upload
from evaluation_jobs import EvaluationJobs
from information_extractor import extractor
from information_extractor.schemas import ExtractionResponse
from proposal_evaluator.schemas import ScoringResponse
from samples import EXTRACTION, INFORMATION
from test_scoring import DOCUMENT, scorer


PDF = {"file": ("សំណើ.pdf", b"%PDF")}


@pytest.fixture(autouse=True)
def reader(monkeypatch):
    monkeypatch.setattr(upload, "read_document", lambda path: DOCUMENT)


def wait_for(http, job_id):

    for _ in range(200):
        job = http.get(f"/api/v1/evaluations/{job_id}").json()
        if job["status"] != "processing":
            return job
        time.sleep(0.01)

    raise AssertionError("The evaluation did not finish")


def test_read_document(http, groq):
    response = http.post("/api/v1/documents/read", files=PDF)
    assert response.status_code == 200
    assert response.json() == DOCUMENT
    assert groq.calls == []


def test_extract_information(http, groq):
    groq.answers[ExtractionResponse] = EXTRACTION
    response = http.post("/api/v1/information/extract", files=PDF)
    assert response.status_code == 200
    assert response.json() == INFORMATION


def test_background_evaluation(http, groq):
    groq.answers[ExtractionResponse] = EXTRACTION
    groq.answers[ScoringResponse] = scorer(lambda index, seed: 8)

    response = http.post(
        "/api/v1/evaluations", files=PDF, data={"evaluation_mode": "default"}
    )
    started = response.json()

    assert response.status_code == 202
    assert started["status"] == "processing"
    assert started["fileName"] == "សំណើ.pdf"

    job = wait_for(http, started["id"])
    assert job["status"] == "completed"
    assert job["evaluation"]["overall_score"] == 80
    assert job["evaluation"]["framework"]["framework_id"] == "FW-DEFAULT"
    assert job["information"] == INFORMATION
    assert job["error"] is None
    assert job["finishedAt"]


def test_failed_evaluation_explains_why(http, monkeypatch):
    monkeypatch.setattr(
        upload, "read_document", lambda path: {"text_content": [], "tables": []}
    )
    started = http.post("/api/v1/evaluations", files=PDF).json()
    job = wait_for(http, started["id"])

    assert job["status"] == "failed"
    assert job["error"] == "No text was found in the document."
    assert job["evaluation"] is None


def test_unexpected_failure_is_hidden(http):
    jobs = EvaluationJobs()

    def broken():
        raise KeyError("secret")

    job = jobs.start("a.pdf", broken)
    jobs._pool.shutdown(wait=True)
    assert jobs.get(job.id).error == "The document could not be evaluated."


def test_evaluation_is_refused_before_it_starts(http, monkeypatch):
    def post(files=PDF, **data):
        return http.post(
            "/api/v1/evaluations", files=files, data=data
        ).status_code

    assert post(files={"file": ("a.exe", b"x")}) == 400
    assert post(files={"file": ("a.pdf", b"")}) == 422
    assert post(framework_id="FW-1") == 400
    assert post(evaluation_mode="custom", framework_id="FW-NONE") == 404
    monkeypatch.setattr(upload, "MAX_FILE_SIZE", 2)
    assert post() == 413
    monkeypatch.setattr(extractor, "client", None)
    assert post() == 503


def test_errors_have_a_message(http):
    unknown = http.get("/api/v1/evaluations/none")
    assert unknown.status_code == 404
    assert unknown.json() == {
        "detail": "Evaluation not found.", "message": "Evaluation not found."
    }

    malformed = http.post(
        "/api/v1/frameworks/manual", json={"criteria": "none"}
    )
    assert malformed.status_code == 422
    assert malformed.json()["message"].startswith("criteria: ")


def test_list_frameworks(http, manual):
    url = "/api/v1/frameworks"
    framework_id = http.post(
        f"{url}/manual", json=manual
    ).json()["framework"]["framework_id"]

    default, created = http.get(url).json()
    assert default["framework_id"] == "FW-DEFAULT"
    assert default["approved_version"] == "1.1"
    assert created["framework_id"] == framework_id
    assert created["approved_version"] is None

    http.post(f"{url}/{framework_id}/approve")
    assert http.get(url).json()[1]["approved_version"] == "1.0"


def test_every_endpoint_is_documented():
    paths = api.app.openapi()["paths"]
    assert {
        "/evaluate", "/health", "/api/v1/documents/read",
        "/api/v1/information/extract", "/api/v1/evaluations",
        "/api/v1/evaluations/{evaluation_id}", "/api/v1/frameworks"
    } <= set(paths)
