import logging

import groq

from .extractor import (
    extract_information,
    extract_partnership,
    find_missing_details
)
from .validator import validate_proposal
from .alerts import generate_alerts, number_alerts


logger = logging.getLogger("uvicorn.error")


def process_information(document_data: dict) -> dict:

    # Step 1: Extract information using AI
    extracted_data = extract_information(document_data)

    # The first answer is still useful when asking again fails
    try:
        extracted_data["document_information"] = find_missing_details(
            extracted_data, document_data
        )
    except (groq.APIError, ValueError):
        logger.exception("Could not look for the missing details again")

    # Step 2: Validate extracted information
    validation = validate_proposal(extracted_data)

    # Step 3: Generate alerts
    alerts = generate_alerts(validation)

    # Step 4: Extract what reviewers base a deal on. Only the advice needs it,
    # so a failure must not stop the evaluation
    try:
        partnership = extract_partnership(document_data)
        alerts += number_alerts(partnership, document_data)
    except (groq.APIError, ValueError):
        logger.exception("Could not extract the partnership information")
        partnership = None
        alerts.append({
            "type": "warning",
            "field": "partnership_information",
            "message": (
                "The partnership details could not be read, so no advice "
                "can be given. Evaluate the proposal again."
            )
        })

    # Step 5: Combine results
    return {
        **extracted_data,
        "partnership_information": partnership,
        "validation": validation,
        "alerts": alerts
    }
