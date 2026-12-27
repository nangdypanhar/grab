import json
import sys
from pathlib import Path

from document_reader.main import read_document

from information_extractor import (
    process_information
)

from proposal_evaluator import evaluate_proposal


OUTPUT_DIR = Path(__file__).parent / "output"


def save(name, data):

    OUTPUT_DIR.mkdir(exist_ok=True)

    with open(OUTPUT_DIR / name, "w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, indent=4)


def process_proposal(file_path):

    # Engine 1
    document_data = read_document(file_path)

    # Engine 2
    proposal_data = process_information(document_data)

    # Engine 3
    evaluation = evaluate_proposal(document_data)

    return {
        "document_extraction": document_data,
        "information_extraction": proposal_data,
        "evaluation": evaluation
    }


def print_evaluation(evaluation):

    print("\n===== EVALUATION =====")
    print(f"Overall score:  {evaluation['overall_score']} / 100")
    print(f"Recommendation: {evaluation['recommendation']}")

    for criterion in evaluation["criteria"]:
        print(
            f"\n{criterion['name']}: "
            f"{criterion['checks_met']} of {criterion['checks_total']} met"
        )
        for item in criterion["checks"]:
            print(f"  [{'x' if item['met'] else ' '}] {item['check']}")
            if item["improvement"]:
                print(f"      To improve: {item['improvement']}")

    for warning in evaluation["warnings"]:
        print(f"\nWarning: {warning}")


if __name__ == "__main__":

    if len(sys.argv) != 2:
        sys.exit('Usage: python pipeline.py "proposal.pdf"')

    result = process_proposal(sys.argv[1])
    save("proposal_information.json", result["information_extraction"])
    save("proposal_evaluation.json", result["evaluation"])
    print_evaluation(result["evaluation"])
