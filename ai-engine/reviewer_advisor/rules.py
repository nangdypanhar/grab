"""Grab's partnership rules, from docs/partnership-schemes.md. The frontend
has the same limits in features/offers/model.js: change them together."""

from .schemas import CaseProfile


# Lowest fit score, and the most cash that needs no approval
CASH_TIERS = [(75, 5000), (55, 3000), (0, 0)]

LEADERSHIP_BUDGET = 50_000

SPECIAL_REQUESTS = {
    "merchandise": "Merchandise: confirm the quantity and cost with the "
    "brand team.",
    "recruitment_booth": "Recruitment: involve HR.",
    "venue_training_catering": "Venue, training or catering: agree a fixed "
    "cap, or offer vouchers instead.",
    "logistics": "Logistics: offer GrabExpress credits, or quote separately.",
    "merchant_partnership": "Merchant or vendor partnerships: introduce the "
    "organizer to the merchant team."
}


def cash_limit(fit_score: float | None) -> float:

    if fit_score is None:
        return 0

    return next(limit for lowest, limit in CASH_TIERS if fit_score >= lowest)


def approvals(
    cash: float, fit_score: float | None, profile: CaseProfile
) -> list[str]:

    reasons = []
    limit = cash_limit(fit_score)

    if cash > limit:
        reasons.append(
            "There is no fit score yet, so any cash needs approval."
            if fit_score is None
            else f"Cash is above the limit of ${limit:,.0f} for a fit score "
            f"of {fit_score:g}."
        )

    if (profile.event_budget or 0) >= LEADERSHIP_BUDGET:
        reasons.append(f"The event budget is ${LEADERSHIP_BUDGET:,} or more.")

    return reasons


def special_requests(profile: CaseProfile) -> list[str]:

    return [
        message for request, message in SPECIAL_REQUESTS.items()
        if request in profile.requested_support
    ]
