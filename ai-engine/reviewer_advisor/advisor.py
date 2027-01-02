import json
import logging

import groq

from information_extractor.extractor import ask_groq

from .errors import AdviceGenerationError
from .prompts import ADVICE_PROMPT
from .rules import approvals, cash_limit, special_requests
from .schemas import Advice, AdviceDraft, CaseProfile, SimilarCase


logger = logging.getLogger("uvicorn.error")


def _weak_points(evaluation: dict) -> list[str]:
    """What the evaluation found missing, for either kind of report."""

    points = []

    for criterion in evaluation["criteria"]:
        points += criterion.get("missing_information", [])
        points += [
            f"Not met: {item['check']}"
            for item in criterion.get("checks", []) if not item["met"]
        ]

    return points


def _past_decision(case: SimilarCase) -> dict:
    """The event title is left out, because it can name the organizer."""

    return {
        "case_id": case.case_id,
        "similarity": case.similarity,
        "proposal": case.profile.model_dump(),
        "decision": case.decision.model_dump(mode="json")
    }


def advise(
    profile: CaseProfile,
    evaluation: dict,
    fit_score: float | None,
    similar: list[SimilarCase]
) -> Advice:

    data = {
        "proposal": profile.model_dump(),
        "evaluation": {
            "quality_score": evaluation["overall_score"],
            "weak_points": _weak_points(evaluation)
        },
        "rules": {
            "cash_limit": (
                "unknown, any cash needs approval" if fit_score is None
                else cash_limit(fit_score)
            ),
            "special_requests": special_requests(profile)
        },
        "past_decisions": [_past_decision(case) for case in similar]
    }

    try:
        draft = ask_groq(
            system_instruction=ADVICE_PROMPT,
            contents=[json.dumps(data, ensure_ascii=False, indent=1)],
            schema=AdviceDraft,
            seed=0
        )
    # ValueError covers empty, malformed and too long requests
    except (groq.APIError, ValueError) as error:
        logger.exception("Could not write the advice")
        raise AdviceGenerationError(
            "The AI service could not write the advice. Try again."
        ) from error

    return _check(draft, profile, fit_score, similar)


def _check(
    draft: AdviceDraft,
    profile: CaseProfile,
    fit_score: float | None,
    similar: list[SimilarCase]
) -> Advice:
    """Correct what breaks a rule, and tell the reviewer about it."""

    warnings = []
    known = {case.case_id for case in similar}
    lessons = [item for item in draft.lessons if item.case_id in known]

    if len(lessons) < len(draft.lessons):
        warnings.append(
            "The AI referred to a past decision that does not exist. "
            "It was removed, so check the reason."
        )

    cash = max(draft.cash_amount, 0)
    parts = list(dict.fromkeys(draft.parts))
    duties = list(dict.fromkeys(draft.duties))

    if draft.action == "decline":
        cash, parts, duties = 0, [], []
    elif profile.cash_requested is not None:
        if cash > profile.cash_requested:
            cash = profile.cash_requested
            warnings.append(
                "The AI suggested more cash than the organizer asks for. "
                "It was lowered to the amount they ask for."
            )
    elif cash and "cash" not in profile.requested_support:
        cash = 0
        warnings.append(
            "The AI suggested cash that the organizer does not ask for. "
            "It was removed."
        )

    return Advice(
        **draft.model_dump(
            exclude={"lessons", "cash_amount", "parts", "duties"}
        ),
        lessons=lessons,
        cash_amount=cash,
        parts=parts,
        duties=duties,
        based_on="past_decisions" if lessons else "rules_only",
        similar_cases=similar,
        cash_limit=cash_limit(fit_score),
        approvals=(
            [] if draft.action == "decline"
            else approvals(cash, fit_score, profile)
        ),
        special_requests=special_requests(profile),
        warnings=warnings
    )
