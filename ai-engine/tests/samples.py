"""Example data shared by the tests."""

from information_extractor.alerts import generate_alerts
from information_extractor.schemas import (
    DocumentInformation,
    ExtractedField,
    ExtractionResponse,
    NumberField,
    PartnershipInformation,
    ProposalInformation
)
from information_extractor.validator import validate_proposal


def _empty(section):

    return section(**{name: ExtractedField() for name in section.model_fields})


EXTRACTION = ExtractionResponse(
    document_information=_empty(DocumentInformation),
    proposal_information=_empty(ProposalInformation)
)

PARTNERSHIP = PartnershipInformation(
    event_type="other",
    expected_attendance=NumberField(),
    cash_requested=NumberField(),
    event_budget=NumberField(),
    requested_support=[],
    benefits_for_grab=[]
)

_validation = validate_proposal(EXTRACTION.model_dump())

INFORMATION = {
    **EXTRACTION.model_dump(),
    "partnership_information": PARTNERSHIP.model_dump(),
    "validation": _validation,
    "alerts": generate_alerts(_validation)
}
