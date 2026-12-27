
from .schemas import ValidationResult


REQUIRED_FIELDS = [
    "event_title",
    "organizer",
    "objectives",
    "target_audience",
    "activities",
    "timeline",
    "budget",
    "expected_outcomes",
    "risk_management",
    "sustainability"
]


def validate_proposal(extracted_data: dict) -> dict:

    # Required fields are spread across both sections
    fields = {
        **extracted_data["document_information"],
        **extracted_data["proposal_information"]
    }

    missing = []
    partial = []
    unclear = []
    warnings = []

    for field_name in REQUIRED_FIELDS:

        field = fields[field_name]

        status = field["status"]
        value = field["value"]

        # Check missing information
        if status == "missing" or not value:
            missing.append(field_name)

        elif status == "partial":
            partial.append(field_name)

        elif status == "unclear":
            unclear.append(field_name)

        # Check low confidence
        if (
            status == "found"
            and field["confidence"] < 0.6
        ):
            warnings.append(
                f"{field_name} has low confidence."
            )

        # Check missing evidence
        if status == "found" and not field["evidence"]:
            warnings.append(
                f"{field_name} has no supporting evidence."
            )

    overall_status = (
        "complete"
        if not missing and not partial and not unclear
        else "incomplete"
    )

    ready = (
        not missing
        and not partial
        and not unclear
        and not warnings
    )

    validation = ValidationResult(
        overall_status=overall_status,
        missing_fields=missing,
        partial_fields=partial,
        unclear_fields=unclear,
        warnings=warnings,
        ready_for_evaluation=ready
    )

    return validation.model_dump()
