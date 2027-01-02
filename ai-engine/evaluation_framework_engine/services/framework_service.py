import os
from functools import lru_cache
from pathlib import Path
from threading import RLock
from uuid import uuid4

from ..framework_extractor import extract_from_document, extract_from_text
from ..framework_manager import FrameworkManager
from ..framework_normalizer import normalize_framework
from ..framework_validator import validate_framework
from ..schemas import (
    EvaluationFramework,
    EvaluationMode,
    FrameworkInput,
    FrameworkResponse,
    FrameworkSummary,
    FrameworkValidationResult,
    SourceType
)
from .framework_storage import FrameworkStorage


class FrameworkService:
    """Everything the API can do with frameworks."""

    def __init__(self, storage: FrameworkStorage):
        self.storage = storage
        self.manager = FrameworkManager(storage)

        # Requests run in threads; a change must not interleave with another
        self._lock = RLock()

    def extract_from_document(
        self,
        document_data: dict,
        framework_name: str | None = None
    ) -> FrameworkResponse:
        """document_data: output of Engine 1 (read_document)"""

        source, notes = extract_from_document(document_data)

        return self._create(source, "uploaded_document", notes, framework_name)

    def extract_from_text(
        self,
        instructions: str,
        framework_name: str | None = None
    ) -> FrameworkResponse:

        source, notes = extract_from_text(instructions)

        return self._create(source, "text_instructions", notes, framework_name)

    def create_manual(self, source: FrameworkInput) -> FrameworkResponse:

        return self._create(source, "manual", [])

    def list_all(self) -> list[FrameworkSummary]:

        summaries = []

        for framework_id in self.storage.ids():
            approved = self.storage.latest_approved(framework_id)
            summaries.append(FrameworkSummary(
                **self.storage.latest(framework_id).model_dump(
                    include=set(FrameworkSummary.model_fields)
                ),
                approved_version=approved and approved.framework_version
            ))

        return summaries

    def get(self, framework_id: str) -> FrameworkResponse:
        """The newest version, whatever its status."""

        framework = self.storage.latest(framework_id)

        return FrameworkResponse(
            framework=framework, validation=validate_framework(framework)
        )

    def get_default(self) -> FrameworkResponse:
        """The default framework that evaluations use now."""

        framework = self.select("default")

        return FrameworkResponse(
            framework=framework, validation=validate_framework(framework)
        )

    def update(
        self,
        framework_id: str,
        source: FrameworkInput
    ) -> FrameworkResponse:
        """Replace the content. It has to be approved again afterwards."""

        with self._lock:
            current = self.storage.latest(framework_id)

            framework, notes = normalize_framework(
                source,
                framework_id=framework_id,
                evaluation_mode=current.evaluation_mode,
                source_type=current.source_type,
                framework_version=self.manager.version_for_edit(current)
            )
            saved, validation = self.manager.save_for_review(framework)

        return FrameworkResponse(
            framework=saved, validation=validation, notes=notes
        )

    def validate(self, framework_id: str) -> FrameworkValidationResult:

        return validate_framework(self.storage.latest(framework_id))

    def approve(self, framework_id: str) -> EvaluationFramework:

        with self._lock:
            return self.manager.approve(framework_id)

    def reject(self, framework_id: str) -> EvaluationFramework:

        with self._lock:
            return self.manager.reject(framework_id)

    def select(
        self,
        evaluation_mode: EvaluationMode,
        framework_id: str | None = None
    ) -> EvaluationFramework:
        """The approved framework to pass to evaluate_proposal."""

        return self.manager.select(evaluation_mode, framework_id)

    def _create(
        self,
        source: FrameworkInput,
        source_type: SourceType,
        notes: list[str],
        framework_name: str | None = None
    ) -> FrameworkResponse:

        if framework_name and framework_name.strip():
            source = source.model_copy(
                update={"framework_name": framework_name}
            )

        framework, more_notes = normalize_framework(
            source,
            framework_id=f"FW-{uuid4().hex[:12].upper()}",
            evaluation_mode="custom",
            source_type=source_type
        )
        saved, validation = self.manager.save_for_review(framework)

        return FrameworkResponse(
            framework=saved, validation=validation, notes=notes + more_notes
        )


@lru_cache
def get_framework_service() -> FrameworkService:

    default = Path(__file__).parents[2] / "data" / "frameworks"

    return FrameworkService(
        FrameworkStorage(Path(os.getenv("FRAMEWORKS_DIR") or default))
    )
