
from information_extractor import process_information

# Simulated output from Engine 1
sample_document = {
    "filename": "event_proposal.pdf",

    "text_content": [
        {
            "page": 1,
            "text": """
            Cambodia Green Innovation Forum 2026

            Organized by ABC Organization.

            The objective is to promote green innovation
            among Cambodian university students.
            """
        },
        {
            "page": 2,
            "text": """
            Activities include panel discussions,
            exhibitions and networking sessions.

            The event expects to attract 500 participants.
            """
        }
    ],

    "tables": [
        {
            "page": 3,
            "table_id": 1,
            "data": [
                ["Budget Item", "Amount"],
                ["Venue", "2000"],
                ["Food", "1500"]
            ]
        }
    ]
}


# Guarded so that importing this file does not call the Gemini API
if __name__ == "__main__":

    result = process_information(sample_document)

    print("\n===== EXTRACTION RESULT =====")

    print(result["proposal_information"])

    print("\n===== VALIDATION =====")

    print(result["validation"])

    print("\n===== ALERTS =====")

    for alert in result["alerts"]:
        print(alert["message"])
