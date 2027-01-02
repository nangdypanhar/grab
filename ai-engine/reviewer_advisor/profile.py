from .schemas import CaseProfile


def _text(field: dict) -> str:

    value = field["value"] or ""

    return "; ".join(value) if isinstance(value, list) else value


def build_profile(information: dict) -> CaseProfile:
    """information: output of Engine 2 (process_information)"""

    partnership = information["partnership_information"]

    return CaseProfile(
        event_type=partnership["event_type"],
        expected_attendance=partnership["expected_attendance"]["value"],
        cash_requested=partnership["cash_requested"]["value"],
        event_budget=partnership["event_budget"]["value"],
        requested_support=partnership["requested_support"],
        benefits_for_grab=partnership["benefits_for_grab"],
        target_audience=_text(
            information["proposal_information"]["target_audience"]
        ),
        location=_text(information["document_information"]["event_location"])
    )


def event_title(information: dict) -> str:

    return _text(information["document_information"]["event_title"])
