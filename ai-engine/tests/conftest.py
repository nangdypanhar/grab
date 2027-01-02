import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).parent.parent))

import api  # noqa: E402
from evaluation_framework_engine.services.framework_service import (  # noqa: E402
    FrameworkService,
    get_framework_service
)
from evaluation_framework_engine.services.framework_storage import (  # noqa: E402
    FrameworkStorage
)
from information_extractor import extractor  # noqa: E402
from information_extractor.schemas import (  # noqa: E402
    DocumentInformation,
    PartnershipInformation
)
from reviewer_advisor.service import (  # noqa: E402
    AdviceService,
    get_advice_service
)
from reviewer_advisor.storage import CaseStorage  # noqa: E402
from samples import EXTRACTION, PARTNERSHIP  # noqa: E402


class FakeGroq:
    """Stands in for the Groq client, so that no test sends a request.

    answers: response schema -> an instance, or a function of (contents, seed)
    """

    def __init__(self):
        self.answers = {}
        self.calls = []
        self.chat = SimpleNamespace(
            completions=SimpleNamespace(create=self._create)
        )

    def _create(self, *, messages, response_format, seed, **_):

        name = response_format["json_schema"]["name"]
        content = messages[1]["content"]
        self.calls.append((name, content))
        answer = next(
            answer for schema, answer in self.answers.items()
            if schema.__name__ == name
        )

        if callable(answer):
            answer = answer(content, seed)

        message = SimpleNamespace(content=answer.model_dump_json())

        return SimpleNamespace(choices=[SimpleNamespace(message=message)])


@pytest.fixture(autouse=True)
def groq(monkeypatch):

    fake = FakeGroq()
    fake.answers[PartnershipInformation] = PARTNERSHIP
    fake.answers[DocumentInformation] = EXTRACTION.document_information
    monkeypatch.setattr(extractor, "client", fake)

    return fake


@pytest.fixture
def service(tmp_path):

    return FrameworkService(FrameworkStorage(tmp_path))


@pytest.fixture
def http(service, tmp_path):

    advice = AdviceService(CaseStorage(tmp_path / "advice"))
    api.app.dependency_overrides[get_framework_service] = lambda: service
    api.app.dependency_overrides[get_advice_service] = lambda: advice
    yield TestClient(api.app)
    api.app.dependency_overrides.clear()


@pytest.fixture
def manual():
    """A valid manual framework, as the frontend sends it."""

    return {
        "framework_name": "Sponsorship review",
        "scoring_scale": 5,
        "scoring_method": "weighted",
        "criteria": [
            {
                "name": "Brand fit",
                "description": "Match with the brand.",
                "weight": 75,
                "instructions": "Look at the audience."
            },
            {
                "name": "Budget",
                "description": "Quality of the budget.",
                "weight": "25%",
                "instructions": "Look at the costs.",
                "required": True
            }
        ]
    }
