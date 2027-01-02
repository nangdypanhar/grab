import os
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from threading import Lock
from uuid import uuid4

from .advisor import advise
from .errors import NotEnoughInformationError
from .learning import build_learning_report
from .profile import build_profile, event_title
from .schemas import Action, Case, Decision, DecisionInput, LearningReport
from .similarity import find_similar
from .storage import CaseStorage


class AdviceService:
    """Everything the API can do with advice."""

    def __init__(self, storage: CaseStorage):
        self.storage = storage
        self._lock = Lock()

    def create(
        self,
        proposal_id: str,
        information: dict,
        evaluation: dict,
        fit_score: float | None = None,
        first_call: Action | None = None
    ) -> Case:

        if not information["partnership_information"]:
            raise NotEnoughInformationError(
                "This evaluation has no partnership details. "
                "Evaluate the proposal again."
            )

        profile = build_profile(information)

        if not (
            profile.expected_attendance
            or profile.requested_support
            or profile.benefits_for_grab
        ):
            raise NotEnoughInformationError(
                "No request, audience size or benefit for Grab was found. "
                "Check that this document is a partnership proposal."
            )

        similar = find_similar(profile, proposal_id, self.storage.all())

        case = Case(
            case_id=f"CASE-{uuid4().hex[:12].upper()}",
            proposal_id=proposal_id,
            event_title=event_title(information),
            created_at=datetime.now(timezone.utc),
            profile=profile,
            quality_score=evaluation["overall_score"],
            fit_score=fit_score,
            first_call=first_call,
            advice=advise(profile, evaluation, fit_score, similar)
        )
        self.storage.save(case)

        return case

    def get(self, case_id: str) -> Case:

        return self.storage.get(case_id)

    def decide(self, case_id: str, decision: DecisionInput) -> Case:
        """Save the decision. The next advice can use it at once."""

        with self._lock:
            case = self.storage.get(case_id)
            case.decision = Decision(
                **decision.model_dump(), decided_at=datetime.now(timezone.utc)
            )
            self.storage.save(case)

        return case

    def learning(self) -> LearningReport:

        return build_learning_report(self.storage.all())


@lru_cache
def get_advice_service() -> AdviceService:

    default = Path(__file__).parents[1] / "data" / "advice"

    return AdviceService(CaseStorage(Path(os.getenv("ADVICE_DIR") or default)))
