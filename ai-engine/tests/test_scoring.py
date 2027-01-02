"""The scoring engine with yes/no checks and with frameworks."""

import json

import pytest

import api
from document_reader import upload
from evaluation_framework_engine.schemas import FrameworkInput
from information_extractor.schemas import Evidence
from samples import INFORMATION
from proposal_evaluator import evaluate_proposal
from proposal_evaluator.schemas import (
    CheckAnswer,
    CriterionScore,
    EvaluationResponse,
    ScoringResponse
)


DOCUMENT = {
    "text_content": [{"page": 1, "text": "The total cost is $5,000."}],
    "tables": []
}


def sent_json(contents, label):
    """The JSON at the start of a request, before the proposal text."""

    text = contents.removeprefix(f"{label}:\n")

    return json.JSONDecoder().raw_decode(text)[0]


def scorer(score_for, **changes):
    """Answer every criterion Groq is asked about. score_for: (index, seed)"""

    def answer(contents, seed):
        rules = sent_json(contents, "FRAMEWORK")
        return ScoringResponse(criteria=[
            CriterionScore(**{
                "criterion_id": item["criterion_id"],
                "evidence": [Evidence(page=1, text="total cost is $5,000")],
                "missing_information": ["A timeline"],
                "addressed": True,
                "reason": f"Pass {seed}",
                "score": score_for(index, seed),
                **changes
            })
            for index, item in enumerate(rules["criteria"])
        ])

    return answer


@pytest.fixture
def approved(service, manual):

    def create(**changes):
        source = FrameworkInput.model_validate({**manual, **changes})
        framework_id = service.create_manual(source).framework.framework_id
        return service.approve(framework_id)

    return create


@pytest.fixture
def evaluate(http, monkeypatch):

    monkeypatch.setattr(upload, "read_document", lambda path: DOCUMENT)
    monkeypatch.setattr(
        api, "process_information", lambda document: INFORMATION
    )

    def post(**data):
        return http.post(
            "/evaluate", files={"file": ("p.pdf", b"%PDF")}, data=data
        )

    return post


def test_default_framework_evaluation(evaluate, groq):
    groq.answers[ScoringResponse] = scorer(lambda index, seed: 8)

    report = evaluate(evaluation_mode="default").json()["evaluation"]

    assert report["overall_score"] == 80
    assert report["recommendation"] == "recommended"
    assert report["warnings"] == []
    assert report["framework"]["framework_id"] == "FW-DEFAULT"
    assert len(report["criteria"]) == 5
    assert report["criteria"][0]["weighted_score"] == 16
    assert report["criteria"][0]["evidence"][0]["verified"]
    assert len(groq.calls) == 5


def test_custom_framework_evaluation(evaluate, groq, approved):
    framework = approved()
    # 75% * 4/5 + 25% * 2/5
    groq.answers[ScoringResponse] = scorer(lambda index, seed: [4, 2][index])

    report = evaluate(
        evaluation_mode="custom", framework_id=framework.framework_id
    ).json()["evaluation"]

    assert report["overall_score"] == 70
    assert report["recommendation"] == "needs_revision"
    assert report["framework"]["scoring_scale"] == 5
    assert "weight" not in groq.calls[0][1]


def test_unapproved_framework_is_refused(evaluate, groq, service, manual):
    created = service.create_manual(FrameworkInput.model_validate(manual))
    framework = created.framework

    response = evaluate(
        evaluation_mode="custom", framework_id=framework.framework_id
    )

    assert response.status_code == 409
    assert "must be approved" in response.json()["detail"]
    with pytest.raises(ValueError, match="not approved"):
        evaluate_proposal(DOCUMENT, framework=framework)
    assert groq.calls == []


def test_wrong_selection_is_refused(evaluate):
    assert evaluate(evaluation_mode="custom").status_code == 400
    assert evaluate(framework_id="FW-1").status_code == 400
    assert evaluate(evaluation_mode="other").status_code == 422
    assert evaluate(
        evaluation_mode="default", framework_id="FW-1"
    ).status_code == 400
    assert evaluate(
        evaluation_mode="custom", framework_id="FW-NONE"
    ).status_code == 404


def test_points_and_average_totals(groq, approved):
    groq.answers[ScoringResponse] = scorer(lambda index, seed: [5, 1][index])
    criteria = [{"name": "Fit", "weight": 30}, {"name": "Cost", "weight": 10}]

    points = approved(scoring_method="points", criteria=criteria)
    average = approved(scoring_method="average", criteria=criteria)

    # (30 * 5/5 + 10 * 1/5) / 40, and (5/5 + 1/5) / 2
    assert evaluate_proposal(DOCUMENT, framework=points)["overall_score"] == 80
    assert evaluate_proposal(DOCUMENT, framework=average)["overall_score"] == 60


def test_median_and_inconsistency(groq, approved):
    groq.answers[ScoringResponse] = scorer(
        lambda index, seed: [1, 4, 4, 5, 5][seed]
    )
    report = evaluate_proposal(DOCUMENT, framework=approved())

    assert report["criteria"][0]["score"] == 4
    assert report["criteria"][0]["pass_scores"] == [1, 4, 4, 5, 5]
    assert report["criteria"][0]["reason"] == "Pass 1"
    assert report["score_range"] == [20, 100]
    assert any("not consistent" in text for text in report["warnings"])
    assert any("changes the recomm" in text for text in report["warnings"])


def test_unconfirmed_and_missing_required(groq, approved):
    groq.answers[ScoringResponse] = scorer(
        lambda index, seed: 2,
        addressed=False,
        evidence=[Evidence(page=1, text="not in the proposal")]
    )
    warnings = evaluate_proposal(DOCUMENT, framework=approved())["warnings"]

    assert sum("no quote could be" in text for text in warnings) == 2
    assert [text for text in warnings if "is required" in text] == [
        "Budget: this criterion is required, but the proposal does not "
        "address it."
    ]


def test_scores_outside_the_scale_fail_the_pass(groq, approved):
    framework = approved()

    # Two unusable passes are tolerated, three are not
    groq.answers[ScoringResponse] = scorer(
        lambda index, seed: 6 if seed < 2 else 3
    )
    report = evaluate_proposal(DOCUMENT, framework=framework)
    assert report["criteria"][0]["pass_scores"] == [3, 3, 3]

    groq.answers[ScoringResponse] = scorer(
        lambda index, seed: 0 if seed < 3 else 3
    )
    with pytest.raises(RuntimeError, match="Only 2 of 5"):
        evaluate_proposal(DOCUMENT, framework=framework)


def test_yes_no_checks_still_work_without_a_framework(evaluate, groq):
    def answer(contents, seed):
        checks = sent_json(contents, "CHECKS")
        return EvaluationResponse(checks=[
            CheckAnswer(
                check_id=check_id,
                evidence=[Evidence(page=1, text="total cost")],
                reason="",
                answer="yes" if check_id.startswith("budget") else "no",
                improvement=""
            )
            for check_id in checks
        ])

    groq.answers[EvaluationResponse] = answer
    report = evaluate().json()["evaluation"]

    assert report["overall_score"] == 15
    assert set(report) == {
        "overall_score", "score_range", "recommendation", "criteria",
        "warnings"
    }
    assert set(report["criteria"][0]) == {
        "id", "name", "weight", "checks_met", "checks_total", "checks"
    }
