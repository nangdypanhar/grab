"""Advice for reviewers, and learning from their decisions."""

import json
from copy import deepcopy

import pytest

from information_extractor import extractor, process_information
from information_extractor.alerts import number_alerts
from information_extractor.schemas import (
    ExtractionResponse,
    PartnershipInformation
)
from reviewer_advisor.rules import cash_limit
from reviewer_advisor.schemas import AdviceDraft, CaseLesson, CaseProfile
from reviewer_advisor.similarity import similarity
from samples import EXTRACTION, INFORMATION


URL = "/api/v1/advice"

EVALUATION = {
    "overall_score": 72,
    "score_range": [70, 74],
    "recommendation": "needs_revision",
    "criteria": [],
    "warnings": []
}


def request(proposal_id="P1", **changes):

    information = deepcopy(INFORMATION)
    information["document_information"]["event_title"]["value"] = "Secret Fest"
    information["document_information"]["organizer"]["value"] = "Secret Org"
    partnership = {
        "event_type": "food_festival", "attendance": 8000, "cash": 5000,
        "budget": 20000, "support": ["cash"], **changes
    }
    information["partnership_information"] = {
        "event_type": partnership["event_type"],
        "expected_attendance": {
            "value": partnership["attendance"], "evidence": []
        },
        "cash_requested": {"value": partnership["cash"], "evidence": []},
        "event_budget": {"value": partnership["budget"], "evidence": []},
        "requested_support": partnership["support"],
        "benefits_for_grab": ["Booth"]
    }

    return {
        "proposal_id": proposal_id,
        "information": information,
        "evaluation": EVALUATION
    }


def draft(**changes):

    return AdviceDraft(**{
        "lessons": [], "strengths": [], "risks": [],
        "questions_for_organizer": [], "reason": "Because.",
        "action": "counter", "cash_amount": 2000, "parts": ["food"],
        "duties": ["logo"], **changes
    })


def learner(contents, seed):
    """Follows the first past decision, like a model that learns from it."""

    past = json.loads(contents)["past_decisions"]

    if not past:
        return draft()

    return draft(
        lessons=[CaseLesson(case_id=past[0]["case_id"], lesson="Same type")],
        cash_amount=past[0]["decision"]["cash_amount"],
        duties=past[0]["decision"]["duties"]
    )


DECISION = {
    "action": "counter", "cash_amount": 1500, "duties": ["only"],
    "reasons": ["wants_exclusivity"], "note": "Worth more than a logo."
}


def create(http, *args, **changes):

    response = http.post(URL, json=request(*args, **changes))
    assert response.status_code == 201, response.text

    return response.json()


def decide(http, case, **changes):

    return http.put(
        f"{URL}/{case['case_id']}/decision", json={**DECISION, **changes}
    )


def test_a_decision_changes_the_next_advice(http, groq):
    groq.answers[AdviceDraft] = learner

    first = create(http, "P1")
    assert first["advice"]["based_on"] == "rules_only"
    assert first["advice"]["cash_amount"] == 2000
    assert decide(http, first).status_code == 200

    second = create(http, "P2")["advice"]
    assert second["based_on"] == "past_decisions"
    assert second["cash_amount"] == 1500
    assert second["duties"] == ["only"]
    assert second["similar_cases"][0]["case_id"] == first["case_id"]


def test_only_other_decided_and_similar_cases_are_used(http, groq):
    groq.answers[AdviceDraft] = learner

    create(http, "P1")
    assert create(http, "P2")["advice"]["similar_cases"] == []

    decide(http, create(http, "P3"))
    assert create(http, "P3")["advice"]["similar_cases"] == []
    assert create(
        http, "P4", event_type="sports", attendance=100, cash=None, support=[]
    )["advice"]["similar_cases"] == []


def test_names_are_not_sent(http, groq):
    groq.answers[AdviceDraft] = learner
    decide(http, create(http, "P1"))
    create(http, "P2")
    assert "Worth more" in groq.calls[-1][1]
    assert "Secret" not in groq.calls[-1][1]


def test_invented_case_is_removed(http, groq):
    groq.answers[AdviceDraft] = draft(
        lessons=[CaseLesson(case_id="CASE-000000000000", lesson="Invented")]
    )
    advice = create(http)["advice"]
    assert advice["lessons"] == []
    assert advice["based_on"] == "rules_only"
    assert "does not exist" in advice["warnings"][0]


def test_cash_stays_within_the_request(http, groq):
    groq.answers[AdviceDraft] = draft(cash_amount=9000)
    assert create(http)["advice"]["cash_amount"] == 5000
    assert create(
        http, cash=None, support=["ride_vouchers"]
    )["advice"]["cash_amount"] == 0

    groq.answers[AdviceDraft] = draft(action="decline")
    declined = create(http)["advice"]
    assert (declined["cash_amount"], declined["parts"]) == (0, [])
    assert declined["approvals"] == []


def test_approvals_and_special_requests(http, groq):
    groq.answers[AdviceDraft] = draft(cash_amount=4000)
    advice = create(
        http, budget=50000, support=["cash", "merchandise"]
    )["advice"]
    assert "no fit score" in advice["approvals"][0]
    assert "$50,000" in advice["approvals"][1]
    assert "brand team" in advice["special_requests"][0]

    def approvals(score):
        body = {**request(), "fit_score": score}
        return http.post(URL, json=body).json()["advice"]["approvals"]

    assert approvals(80) == []
    assert "$3,000" in approvals(60)[0]


def test_cash_limits():
    assert [cash_limit(score) for score in (None, 54, 55, 74.9, 75)] == [
        0, 0, 3000, 3000, 5000
    ]


def test_similarity():
    food = CaseProfile(
        event_type="food_festival", expected_attendance=8000,
        cash_requested=5000, requested_support=["cash"]
    )
    half = food.model_copy(update={"expected_attendance": 4000})
    assert similarity(food, food) == 1
    assert 0.5 < similarity(food, half) < 1

    # A proposal is similar to itself even when its type and cash are unclear
    vague = CaseProfile(
        event_type="other", expected_attendance=21,
        requested_support=["cash", "other"]
    )
    assert similarity(vague, vague) == 1

    # Too little is known to call these similar
    unknown = CaseProfile(event_type="other")
    assert similarity(unknown, unknown) == 0


def test_learning_report(http, groq):
    assert http.get(f"{URL}/learning").json()["match_rate"] is None

    groq.answers[AdviceDraft] = draft()
    for number in range(5):
        action = "decline" if number == 4 else "counter"
        terms = {"cash_amount": 0, "duties": []} if number == 4 else {}
        decide(
            http, create(http, f"P{number}"), action=action,
            reasons=["cash_too_high"], **terms
        )

    report = http.get(f"{URL}/learning").json()
    assert report["decided"] == 5
    assert report["match_rate"] == report["baseline_rate"] == 0.8
    messages = {item["message"]: item["matching"] for item in report["patterns"]}
    assert messages['The reason was "cash_too_high"'] == 5
    assert messages["Reviewers gave less cash than the AI suggested"] == 5


@pytest.mark.parametrize("changes", [
    {"action": "decline"},
    {"reasons": []},
    {"reasons": ["other"], "note": " "},
    {"cash_amount": -1}
])
def test_invalid_decision(http, groq, changes):
    groq.answers[AdviceDraft] = draft()
    assert decide(http, create(http), **changes).status_code == 422


def test_errors(http, monkeypatch, groq):
    assert http.get(f"{URL}/CASE-000000000000").status_code == 404
    assert http.get(f"{URL}/secret").status_code == 404

    def broken(contents, seed):
        raise ValueError("secret")

    groq.answers[AdviceDraft] = broken
    failed = http.post(URL, json=request())
    assert failed.status_code == 502
    assert "secret" not in failed.text

    monkeypatch.setattr(extractor, "client", None)
    assert http.post(URL, json=request()).status_code == 503


def test_unconfirmed_numbers_are_reported():
    document = {"text_content": [{"page": 1, "text": "We expect 500 guests."}]}
    empty = {"value": None, "evidence": []}

    def alerts(quote):
        number = {"value": 500, "evidence": [{"page": 1, "text": quote}]}
        return number_alerts({
            "expected_attendance": number, "cash_requested": empty,
            "event_budget": empty
        }, document)

    assert alerts("expect 500 guests") == []
    assert alerts("900 guests")[0]["field"] == "expected_attendance"


def test_no_advice_without_facts(http, groq):
    body = request(attendance=None, cash=None, support=[])
    body["information"]["partnership_information"]["benefits_for_grab"] = []
    response = http.post(URL, json=body)
    assert response.status_code == 422
    assert "partnership proposal" in response.json()["message"]
    assert groq.calls == []


def test_unknown_types_become_other():
    empty = {"value": None, "evidence": []}
    found = PartnershipInformation.model_validate({
        "event_type": "mall", "expected_attendance": empty,
        "cash_requested": empty, "event_budget": empty,
        "requested_support": ["cash", "media_network"], "benefits_for_grab": []
    })
    assert found.event_type == "other"
    assert found.requested_support == ["cash", "other"]

    # An enum would make Groq refuse the whole extraction
    schema = json.dumps(extractor.strict_schema(PartnershipInformation))
    assert "enum" not in schema


def test_evaluation_survives_unreadable_partnership_details(http, groq):
    def broken(contents, seed):
        raise ValueError("malformed")

    groq.answers[ExtractionResponse] = EXTRACTION
    groq.answers[PartnershipInformation] = broken
    information = process_information(
        {"text_content": [{"page": 1, "text": "Hello"}]}
    )
    assert information["partnership_information"] is None
    assert information["alerts"][-1]["field"] == "partnership_information"

    body = {**request(), "information": information}
    response = http.post(URL, json=body)
    assert response.status_code == 422
    assert "Evaluate the proposal again" in response.json()["message"]
