"""Finds past decisions on similar proposals. Calculated without AI, so that
the same proposal always gets the same cases."""

import re

from .schemas import Case, CaseProfile, SimilarCase


MAX_CASES = 5
MIN_SIMILARITY = 0.5

# Share of the weights below that must be known to compare two cases
MIN_KNOWN = 0.5

WEIGHTS = {
    "event_type": 0.35,
    "attendance": 0.2,
    "cash": 0.2,
    "support": 0.15,
    "audience": 0.1
}


def _amounts(first: float | None, second: float | None) -> float | None:
    """1 when equal, 0.5 when one is twice the other."""

    if not first or not second:
        return None

    return min(first, second) / max(first, second)


def _overlap(first: set, second: set) -> float | None:

    if not first or not second:
        return None

    return len(first & second) / len(first | second)


def _asks_cash(profile: CaseProfile) -> bool:

    return bool(profile.cash_requested) or "cash" in profile.requested_support


def _cash(first: CaseProfile, second: CaseProfile) -> float | None:

    if _asks_cash(first) != _asks_cash(second):
        return 0

    if not _asks_cash(first):
        return 1

    # Both ask for cash without saying how much
    if not first.cash_requested and not second.cash_requested:
        return 1

    return _amounts(first.cash_requested, second.cash_requested)


def _words(text: str) -> set[str]:

    return {word for word in re.findall(r"\w+", text.lower()) if len(word) > 2}


def similarity(first: CaseProfile, second: CaseProfile) -> float:
    """From 0 to 1. Anything unknown in either case is left out."""

    parts = {
        "event_type": (
            None if "other" in (first.event_type, second.event_type)
            else float(first.event_type == second.event_type)
        ),
        "attendance": _amounts(
            first.expected_attendance, second.expected_attendance
        ),
        "cash": _cash(first, second),
        "support": _overlap(
            set(first.requested_support) - {"other"},
            set(second.requested_support) - {"other"}
        ),
        "audience": _overlap(
            _words(first.target_audience), _words(second.target_audience)
        )
    }
    known = {key: value for key, value in parts.items() if value is not None}
    weight = sum(WEIGHTS[key] for key in known)

    if weight < MIN_KNOWN:
        return 0

    return round(
        sum(WEIGHTS[key] * value for key, value in known.items()) / weight, 2
    )


def find_similar(
    profile: CaseProfile, proposal_id: str, cases: list[Case]
) -> list[SimilarCase]:
    """The most similar decided cases, best first and newest first in a tie."""

    newest_first = sorted(
        # A proposal that is sent again must not count as its own example
        (
            case for case in cases
            if case.decision and case.proposal_id != proposal_id
        ),
        key=lambda case: case.decision.decided_at,
        reverse=True
    )
    found = [
        SimilarCase(
            case_id=case.case_id,
            event_title=case.event_title,
            similarity=similarity(profile, case.profile),
            profile=case.profile,
            decision=case.decision
        )
        for case in newest_first
    ]
    found = [item for item in found if item.similarity >= MIN_SIMILARITY]

    return sorted(found, key=lambda item: -item.similarity)[:MAX_CASES]
