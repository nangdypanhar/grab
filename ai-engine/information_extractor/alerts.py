from .evidence import is_quoted, text_by_page

def generate_alerts(validation: dict) -> list:

    alerts = []

    for field in validation["missing_fields"]:
        alerts.append({
            "type": "error",
            "field": field,
            "message": (
                f"Required information '{field}' "
                "was not found in the proposal."
            )
        })

    for field in validation["partial_fields"]:
        alerts.append({
            "type": "warning",
            "field": field,
            "message": (
                f"Information '{field}' is incomplete. "
                "Additional details are required."
            )
        })

    for field in validation["unclear_fields"]:
        alerts.append({
            "type": "warning",
            "field": field,
            "message": (
                f"Information '{field}' is unclear. "
                "Please review the document."
            )
        })

    for warning in validation["warnings"]:
        alerts.append({
            "type": "warning",
            "field": None,
            "message": warning
        })

    return alerts


def number_alerts(partnership: dict, document_data: dict) -> list:
    """Deals depend on these numbers, so warn when one may be invented."""

    pages = text_by_page(document_data)

    return [
        {
            "type": "warning",
            "field": name,
            "message": (
                f"The number for '{name}' could not be confirmed in the "
                "proposal. Please check it yourself."
            )
        }
        for name in ("expected_attendance", "cash_requested", "event_budget")
        if partnership[name]["value"] is not None
        and not any(
            is_quoted(quote["text"], quote["page"], pages)
            for quote in partnership[name]["evidence"]
        )
    ]
