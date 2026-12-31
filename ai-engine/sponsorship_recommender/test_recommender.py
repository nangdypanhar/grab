"""Unit tests and Cambodia benchmark validation for Engine 4 (Sponsorship Recommender)."""

import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from api import app
from sponsorship_recommender import recommend_sponsorship
from sponsorship_recommender.schemas import (
    LLMRecommendationResponse,
    LLMRecommendedItem,
)


def _field(value, status="found"):
    return {"value": value, "status": status, "confidence": 0.95, "evidence": []}


def _make_proposal(
    *,
    title,
    organizer,
    event_date,
    location,
    audience,
    activities,
    budget="Total event budget is $8,000.",
    background="",
    outcomes="",
):
    return {
        "document_information": {
            "event_title": _field(title),
            "organizer": _field(organizer),
            "event_date": _field(event_date),
            "event_location": _field(location),
        },
        "proposal_information": {
            "background": _field(background or title),
            "justification": _field("Supports youth and community engagement in Cambodia."),
            "objectives": _field("Deliver a successful event with measurable reach."),
            "target_audience": _field(audience),
            "activities": _field(activities),
            "timeline": _field(f"Event held on {event_date}."),
            "budget": _field(budget),
            "expected_outcomes": _field(outcomes or audience),
            "risk_management": _field("Venue safety team assigned."),
            "innovation": _field("Digital registration and promo tracking."),
            "sustainability": _field("Post-event community follow-up."),
        },
    }


class TestSponsorshipRecommender(unittest.TestCase):
    REF_DATE = "2026-05-01"

    def test_phnom_penh_university_hackathon(self):
        info = _make_proposal(
            title="CADT Annual Tech Hackathon 2026",
            organizer="CADT Student Club",
            event_date="2026-06-01",
            location="CADT Campus, Phnom Penh",
            audience="300 university students and young developers",
            activities="2-day coding hackathon, mentorship, and prize ceremony for winners",
        )
        result = recommend_sponsorship(
            info,
            {"overall_score": 72},
            mode="rules_only",
            reference_date=self.REF_DATE,
        )
        keys = [item["key"] for item in result["recommended_types"]]
        self.assertEqual(result["status"], "recommended")
        self.assertEqual(result["tier"], "standard")
        self.assertEqual(result["detected_signals"]["city_id"], "phnom_penh")
        self.assertNotIn("cash", keys)
        self.assertTrue(any(k in keys for k in ("food", "ride", "gifts")))
        self.assertEqual(
            result["offer_draft"]["total"],
            sum(p["value"] for p in result["offer_draft"]["parts"].values()),
        )

    def test_koh_pich_festival_premium(self):
        info = _make_proposal(
            title="Phnom Penh Youth Music & Lifestyle Festival",
            organizer="Cambodia Live Events",
            event_date="2026-05-26",
            location="Koh Pich Exhibition Center, Phnom Penh",
            audience="5,000 youth attendees and concertgoers",
            activities="Live music festival, food booths, and cultural performances",
        )
        result = recommend_sponsorship(
            info,
            {"overall_score": 86},
            mode="rules_only",
            reference_date=self.REF_DATE,
        )
        keys = [item["key"] for item in result["recommended_types"]]
        self.assertEqual(result["tier"], "premium")
        self.assertIn("ride", keys)
        self.assertIn("app", keys)
        self.assertIn("only", result["offer_draft"]["duties"])
        self.assertEqual(
            result["offer_draft"]["total"],
            sum(p["value"] for p in result["offer_draft"]["parts"].values()),
        )

    def test_siem_reap_marathon_excludes_mart_includes_express(self):
        info = _make_proposal(
            title="Angkor Charity Half Marathon",
            organizer="Siem Reap Runners",
            event_date="2026-06-10",
            location="Angkor Wat Park, Siem Reap",
            audience="2,000 runners and tourists",
            activities="Half marathon with race kit delivery and charity awards",
        )
        result = recommend_sponsorship(
            info,
            {"overall_score": 82},
            mode="rules_only",
            reference_date=self.REF_DATE,
        )
        keys = [item["key"] for item in result["recommended_types"]]
        self.assertEqual(result["detected_signals"]["city_id"], "siem_reap")
        self.assertEqual(result["detected_signals"]["coverage_tier"], "core")
        self.assertIn("ride", keys)
        self.assertIn("express", keys)
        self.assertNotIn("mart", keys)

    def test_urgent_event_blocks_in_app_banner(self):
        info = _make_proposal(
            title="BKK Startup Pitch Night",
            organizer="Phnom Penh Founders",
            event_date="2026-05-06",
            location="BKK1, Phnom Penh",
            audience="200 founders and investors",
            activities="Startup pitch competition with lucky draw prizes",
        )
        result = recommend_sponsorship(
            info,
            {"overall_score": 70},
            mode="rules_only",
            reference_date=self.REF_DATE,
        )
        keys = [item["key"] for item in result["recommended_types"]]
        self.assertEqual(result["detected_signals"]["days_until_event"], 5)
        self.assertNotIn("app", keys)
        self.assertTrue(
            any("In-App Visibility" in g for g in result["guardrails_applied"])
        )

    def test_online_webinar_excludes_physical_transport(self):
        info = _make_proposal(
            title="Cambodia Digital Marketing Webinar",
            organizer="KH Digital Hub",
            event_date="2026-05-25",
            location="Online via Zoom",
            audience="600 registrants across Cambodia",
            activities="Online webinar, Q&A, and lucky draw prizes",
        )
        result = recommend_sponsorship(
            info,
            {"overall_score": 68},
            mode="rules_only",
            reference_date=self.REF_DATE,
        )
        keys = [item["key"] for item in result["recommended_types"]]
        self.assertEqual(result["detected_signals"]["coverage_tier"], "digital_only")
        self.assertNotIn("ride", keys)
        self.assertNotIn("express", keys)
        self.assertTrue(any(k in keys for k in ("food", "gifts")))

    def test_escalations_and_disqualifier_detection(self):
        info = _make_proposal(
            title="Cambodia Tech Career Fair",
            organizer="Tech Org",
            event_date="2026-06-05",
            location="Phnom Penh",
            audience="1,200 graduates",
            activities="Hiring booth, branded t-shirt merchandise, PassApp exclusive ride partner",
            budget="Total budget USD 60,000",
        )
        result = recommend_sponsorship(
            info,
            {"overall_score": 75},
            mode="rules_only",
            reference_date=self.REF_DATE,
        )
        esc_ids = {e["id"] for e in result["escalations"]}
        self.assertEqual(result["status"], "escalate_review")
        self.assertIn("merch", esc_ids)
        self.assertIn("recruitment", esc_ids)
        self.assertIn("high_budget", esc_ids)
        self.assertIn("competitor_conflict", esc_ids)

    def test_low_score_declined(self):
        info = _make_proposal(
            title="Small Meetup",
            organizer="Club",
            event_date="2026-06-01",
            location="Phnom Penh",
            audience="50 people",
            activities="Networking",
        )
        result = recommend_sponsorship(
            info,
            {"overall_score": 32},
            mode="rules_only",
            reference_date=self.REF_DATE,
        )
        self.assertEqual(result["status"], "not_recommended")
        self.assertEqual(result["recommended_types"], [])
        self.assertEqual(result["offer_draft"]["total"], 0)

    def test_hybrid_guardrails_strip_llm_policy_violations(self):
        info = _make_proposal(
            title="Siem Reap Design Summit",
            organizer="Creative KH",
            event_date="2026-05-06",  # 5 days away (< 14 days for app)
            location="Siem Reap",
            audience="400 designers",
            activities="Design conference and awards",
        )
        fake_llm = LLMRecommendationResponse(
            summary="Recommended package for Siem Reap Design Summit.",
            confidence=0.88,
            recommended_items=[
                LLMRecommendedItem(
                    product_key="grab_helicopter",  # invalid key
                    priority="primary",
                    fit_score=99,
                    value_usd=9999,
                    terms="Free helicopter",
                    rationale="Hallucinated",
                ),
                LLMRecommendedItem(
                    product_key="cash",  # blocked because sends_enabled=False
                    priority="secondary",
                    fit_score=80,
                    value_usd=2000,
                    terms="Cash",
                    rationale="Cash ask",
                ),
                LLMRecommendedItem(
                    product_key="mart",  # blocked in Siem Reap
                    priority="secondary",
                    fit_score=70,
                    value_usd=300,
                    terms="GrabMart",
                    rationale="Snacks",
                ),
                LLMRecommendedItem(
                    product_key="app",  # blocked (<14 days lead time)
                    priority="secondary",
                    fit_score=75,
                    value_usd=1000,
                    terms="Banner 2 days",
                    rationale="Visibility",
                ),
                LLMRecommendedItem(
                    product_key="ride",  # valid
                    priority="primary",
                    fit_score=85,
                    value_usd=600,
                    terms="250 rides at 30% off, max KHR 6,000",
                    rationale="Strong Siem Reap mobility fit",
                ),
            ],
            duties=["logo", "social", "invented_duty"],
            offer_note="Draft offer for Siem Reap Design Summit.",
        )

        with patch(
            "sponsorship_recommender.recommender._call_gemini",
            return_value=fake_llm,
        ):
            result = recommend_sponsorship(
                info,
                {"overall_score": 74},
                mode="hybrid",
                reference_date=self.REF_DATE,
            )

        keys = [item["key"] for item in result["recommended_types"]]
        self.assertEqual(result["mode_used"], "hybrid")
        self.assertEqual(keys, ["ride"])
        self.assertEqual(result["offer_draft"]["total"], 600)
        self.assertEqual(result["offer_draft"]["duties"], ["logo", "social"])
        self.assertGreaterEqual(len(result["guardrails_applied"]), 5)

    def test_live_company_config_override_camel_case(self):
        info = _make_proposal(
            title="Phnom Penh National Tech Expo",
            organizer="KH Tech",
            event_date="2026-06-20",
            location="Koh Pich, Phnom Penh",
            audience="3,000 attendees",
            activities="National technology exhibition and keynote stage",
        )
        backend_config = {
            "products": [
                {
                    "key": "cash",
                    "name": "Cash",
                    "defaultValue": 2000,
                    "defaultTerms": "Paid after event",
                },
                {
                    "key": "ride",
                    "name": "GrabRide",
                    "defaultValue": 1000,
                    "defaultTerms": "500 rides at 50% off",
                },
            ],
            "duties": [
                {"key": "logo", "text": "Show Grab logo"},
                {"key": "report", "text": "Send post-event report"},
            ],
            "policy": {
                "currency": "USD",
                "maxValue": 1000000,
                "cash": {
                    "sendsEnabled": True,
                    "tiers": [
                        {"minScore": 0, "maxScore": 54, "limit": 0},
                        {"minScore": 55, "maxScore": 74, "limit": 3000},
                        {"minScore": 75, "maxScore": 100, "limit": 5000},
                    ],
                },
            },
        }
        result = recommend_sponsorship(
            info,
            {"overall_score": 85},
            company_config=backend_config,
            mode="rules_only",
            reference_date=self.REF_DATE,
        )
        keys = [item["key"] for item in result["recommended_types"]]
        self.assertTrue(set(keys).issubset({"cash", "ride"}))
        self.assertIn("cash", keys)
        self.assertTrue(set(result["offer_draft"]["duties"]).issubset({"logo", "report"}))

    def test_fastapi_endpoint_recommend_sponsorship(self):
        client = TestClient(app)
        info = _make_proposal(
            title="Phnom Penh Food & Youth Fest",
            organizer="Youth KH",
            event_date="2026-06-15",
            location="Phnom Penh",
            audience="1,500 students",
            activities="Music, food festival, and lucky draw",
        )
        response = client.post(
            "/recommend-sponsorship",
            json={
                "information": info,
                "evaluation": {"overall_score": 78},
                "mode": "rules_only",
                "reference_date": self.REF_DATE,
            },
        )
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "recommended")
        self.assertGreater(body["offer_draft"]["total"], 0)
        self.assertIn("recommended_types", body)


if __name__ == "__main__":
    unittest.main()
