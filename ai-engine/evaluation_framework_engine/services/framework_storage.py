import os
import re
from pathlib import Path

from ..errors import FrameworkNotFoundError
from ..schemas import EvaluationFramework


DEFAULT_FRAMEWORK_ID = "FW-DEFAULT"

_SHIPPED_DEFAULT = Path(__file__).parent.parent / "default_framework.json"

# Ids become folder names, so nothing else may reach the file system
_FRAMEWORK_ID = re.compile(r"FW-[A-Za-z0-9]+")


def version_key(version: str) -> tuple[int, ...]:

    return tuple(int(part) for part in version.split("."))


class FrameworkStorage:
    """Keeps each version as <directory>/<framework_id>/<version>.json.

    Made for one running engine. To move to a database, replace this class
    and keep its methods.
    """

    def __init__(self, directory: Path):
        self.directory = directory

    def save(self, framework: EvaluationFramework) -> None:

        folder = self._folder(framework.framework_id)
        folder.mkdir(parents=True, exist_ok=True)

        path = folder / f"{framework.framework_version}.json"

        # Replacing in one step means a crash cannot leave half a file
        temporary = path.with_suffix(".tmp")
        temporary.write_text(
            framework.model_dump_json(indent=2), encoding="utf-8"
        )
        os.replace(temporary, path)

    def versions(self, framework_id: str) -> list[EvaluationFramework]:
        """Every version of a framework, oldest first."""

        found = {}

        # The shipped default counts until a saved file replaces that version
        if framework_id == DEFAULT_FRAMEWORK_ID:
            shipped = self._load(_SHIPPED_DEFAULT)
            found[shipped.framework_version] = shipped

        for path in self._folder(framework_id).glob("*.json"):
            framework = self._load(path)
            found[framework.framework_version] = framework

        if not found:
            raise FrameworkNotFoundError("Framework not found.")

        return sorted(
            found.values(),
            key=lambda item: version_key(item.framework_version)
        )

    def ids(self) -> list[str]:
        """Every framework, the default one first."""

        saved = sorted(
            path.name for path in self.directory.glob("FW-*")
            if path.name != DEFAULT_FRAMEWORK_ID
        )

        return [DEFAULT_FRAMEWORK_ID, *saved]

    def latest(self, framework_id: str) -> EvaluationFramework:

        return self.versions(framework_id)[-1]

    def latest_approved(self, framework_id: str) -> EvaluationFramework | None:

        approved = [
            item for item in self.versions(framework_id)
            if item.status == "approved"
        ]

        return approved[-1] if approved else None

    def _folder(self, framework_id: str) -> Path:

        if not _FRAMEWORK_ID.fullmatch(framework_id):
            raise FrameworkNotFoundError("Framework not found.")

        return self.directory / framework_id

    @staticmethod
    def _load(path: Path) -> EvaluationFramework:

        return EvaluationFramework.model_validate_json(
            path.read_text(encoding="utf-8")
        )
