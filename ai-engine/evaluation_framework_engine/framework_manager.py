import logging

from .errors import (
    FrameworkSelectionError,
    FrameworkStateError,
    InvalidFrameworkError
)
from .framework_validator import validate_framework
from .schemas import (
    EvaluationFramework,
    EvaluationMode,
    FrameworkStatus,
    FrameworkValidationResult
)
from .services.framework_storage import (
    DEFAULT_FRAMEWORK_ID,
    FrameworkStorage,
    version_key
)


logger = logging.getLogger("uvicorn.error")


class FrameworkManager:
    """Decides which framework may be used, and how its status can change."""

    def __init__(self, storage: FrameworkStorage):
        self.storage = storage

    def select(
        self,
        evaluation_mode: EvaluationMode,
        framework_id: str | None = None
    ) -> EvaluationFramework:
        """Return the approved framework to give to the scoring engine."""

        if evaluation_mode == "default":
            if framework_id not in (None, DEFAULT_FRAMEWORK_ID):
                raise FrameworkSelectionError(
                    "Default evaluation does not take a framework id."
                )
            framework_id = DEFAULT_FRAMEWORK_ID
        elif not framework_id:
            raise FrameworkSelectionError(
                "Custom evaluation needs a framework id."
            )
        elif framework_id == DEFAULT_FRAMEWORK_ID:
            raise FrameworkSelectionError(
                "Use default evaluation for the default framework."
            )

        framework = self.storage.latest_approved(framework_id)

        if framework is None:
            raise FrameworkStateError(
                "The framework must be approved before it can be used."
            )

        # The file could have been edited by hand since it was approved
        self._require_valid(framework)

        return framework

    def save_for_review(
        self,
        framework: EvaluationFramework
    ) -> tuple[EvaluationFramework, FrameworkValidationResult]:
        """Save new or edited content: ready for review, or a draft."""

        validation = validate_framework(framework)

        saved = self._save_as(
            framework, "pending_review" if validation.valid else "draft"
        )

        return saved, validation

    def version_for_edit(self, current: EvaluationFramework) -> str:
        """Approved versions stay unchanged, so editing one starts a new one."""

        if current.status not in ("approved", "archived"):
            return current.framework_version

        major, minor = version_key(current.framework_version)

        return f"{major}.{minor + 1}"

    def approve(self, framework_id: str) -> EvaluationFramework:

        framework = self._under_review(framework_id)
        self._require_valid(framework)

        previous = self.storage.latest_approved(framework_id)

        # In this order there is always an approved version to evaluate with
        approved = self._save_as(framework, "approved")
        if previous:
            self._save_as(previous, "archived")

        return approved

    def reject(self, framework_id: str) -> EvaluationFramework:

        return self._save_as(self._under_review(framework_id), "rejected")

    def _under_review(self, framework_id: str) -> EvaluationFramework:

        framework = self.storage.latest(framework_id)

        if framework.status not in ("draft", "pending_review"):
            raise FrameworkStateError(
                f"The framework is already {framework.status}. "
                "Edit it to start a new review."
            )

        return framework

    def _save_as(
        self,
        framework: EvaluationFramework,
        status: FrameworkStatus
    ) -> EvaluationFramework:

        saved = framework.model_copy(update={"status": status})
        self.storage.save(saved)
        logger.info(
            "Framework %s version %s is now %s",
            saved.framework_id, saved.framework_version, status
        )

        return saved

    @staticmethod
    def _require_valid(framework: EvaluationFramework) -> None:

        validation = validate_framework(framework)

        if not validation.valid:
            raise InvalidFrameworkError(validation)
