import os
import re
from pathlib import Path

from .errors import CaseNotFoundError
from .schemas import Case


# Ids become file names, so nothing else may reach the file system
_CASE_ID = re.compile(r"CASE-[A-F0-9]{12}")


class CaseStorage:
    """Keeps each case as <directory>/<case_id>.json.

    Made for one running engine. To move to a database, replace this class
    and keep its methods.
    """

    def __init__(self, directory: Path):
        self.directory = directory

    def save(self, case: Case) -> None:

        self.directory.mkdir(parents=True, exist_ok=True)
        path = self._path(case.case_id)

        # Replacing in one step means a crash cannot leave half a file
        temporary = path.with_suffix(".tmp")
        temporary.write_text(case.model_dump_json(indent=2), encoding="utf-8")
        os.replace(temporary, path)

    def get(self, case_id: str) -> Case:

        path = self._path(case_id)

        if not path.exists():
            raise CaseNotFoundError("Advice not found.")

        return self._load(path)

    def all(self) -> list[Case]:

        return [self._load(path) for path in self.directory.glob("CASE-*.json")]

    def _path(self, case_id: str) -> Path:

        if not _CASE_ID.fullmatch(case_id):
            raise CaseNotFoundError("Advice not found.")

        return self.directory / f"{case_id}.json"

    @staticmethod
    def _load(path: Path) -> Case:

        return Case.model_validate_json(path.read_text(encoding="utf-8"))
