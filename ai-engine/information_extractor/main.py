
from .extractor import extract_information
from .validator import validate_proposal
from .alerts import generate_alerts


def process_information(document_data: dict) -> dict:

    # Step 1: Extract information using AI
    extracted_data = extract_information(document_data)

    # Step 2: Validate extracted information
    validation = validate_proposal(extracted_data)

    # Step 3: Generate alerts
    alerts = generate_alerts(validation)

    # Step 4: Combine results
    return {
        **extracted_data,
        "validation": validation,
        "alerts": alerts
    }
