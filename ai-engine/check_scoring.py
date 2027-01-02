"""Check the default framework with proposals whose result is known.

Usage: python check_scoring.py            (5 proposals, 25 requests to Groq)
       python check_scoring.py budget     (only the ones named)

One strong, made-up proposal is scored, then copies with one part taken out.
The score for that part must drop, and the others must stay about the same.
This finds clear mistakes. It does not show that the scores match what Grab's
reviewers would give: only proposals scored by them can show that.
"""

import json
import sys
from pathlib import Path

from evaluation_framework_engine.schemas import EvaluationFramework
from proposal_evaluator import evaluate_proposal


FRAMEWORK = (
    Path(__file__).parent / "evaluation_framework_engine"
    / "default_framework.json"
)

MIN_DROP = 3
MAX_CHANGE = 2
MAX_SPREAD = 2

PARTS = {
    "title": "Riverside Food Weekend. Proposal to Grab Cambodia by Mekong "
    "Events Co.",
    "objectives": "Why this event: 60 small food vendors on the riverside lost "
    "a third of their customers after the 2026 road works, according to our "
    "vendor survey. Objectives: bring 8,000 visitors in two days, and help "
    "each vendor sell at least 150 meals a day.",
    "logistics": "Date: 14 and 15 March 2027, 10:00 to 21:00. Venue: Riverside "
    "Park, Phnom Penh, permit approved, capacity 5,000 at a time. Activities: "
    "60 food stalls, a cooking contest and live music. Team: 12 organizers who "
    "ran the same event in 2025, and 40 volunteers.",
    "budget": "Costs: stage and sound $4,000; stalls and power $5,000; security "
    "and cleaning $2,500; permits $500; marketing $3,000. Total cost: $15,000. "
    "Funding: vendor fees $6,000, ticket sales $4,000, sponsors $5,000.",
    "audience": "Audience: residents of Phnom Penh aged 18 to 35, mostly "
    "students and office workers. We expect 8,000 visitors. We will count "
    "visitors at the gates, and survey vendors and 300 visitors afterwards.",
    "risk": "Work plan: Dara books the stalls by 1 February; Sophea runs "
    "marketing from 10 February; Vuthy leads setup on 13 March. Risks: rain, "
    "so 30 covered tents are reserved; crowding, so entry stops at 5,000 "
    "people; food safety, so every stall is inspected each morning."
}

# Part taken out -> the criterion that must drop
TESTS = {
    "objectives": "C001",
    "logistics": "C002",
    "budget": "C003",
    "risk": "C005"
}


def score(framework: EvaluationFramework, without: str | None = None) -> dict:

    text = [
        {"page": page, "text": part}
        for page, (name, part) in enumerate(PARTS.items(), start=1)
        if name != without
    ]
    report = evaluate_proposal(
        {"text_content": text, "tables": []}, framework=framework
    )

    return {item["id"]: item for item in report["criteria"]}


def show(name: str, scores: dict) -> list[str]:

    print(f"\n{name}")
    problems = []

    for item in scores.values():
        passes = item["pass_scores"]
        print(f"  {item['name']}: {item['score']:g} {passes}", flush=True)
        if max(passes) - min(passes) > MAX_SPREAD:
            problems.append(f"{name}: {item['name']} is not consistent")

    return problems


def main(names: list[str], path: Path = FRAMEWORK) -> list[str]:

    framework = EvaluationFramework.model_validate(
        json.loads(path.read_text(encoding="utf-8"))
    )
    complete = score(framework)
    problems = show("Complete proposal", complete)

    for name in names:
        scores = score(framework, without=name)
        problems += show(f"Without {name}", scores)

        for criterion_id, item in scores.items():
            drop = complete[criterion_id]["score"] - item["score"]
            if criterion_id == TESTS[name] and drop < MIN_DROP:
                problems.append(
                    f"Without {name}: {item['name']} dropped by only {drop:g}"
                )
            elif criterion_id != TESTS[name] and abs(drop) > MAX_CHANGE:
                problems.append(
                    f"Without {name}: {item['name']} changed by {-drop:+g}"
                )

    return problems


if __name__ == "__main__":

    chosen = sys.argv[1:] or list(TESTS)

    if unknown := set(chosen) - set(TESTS):
        sys.exit(f"Unknown: {', '.join(unknown)}. Use {', '.join(TESTS)}.")

    found = main(chosen)
    print("\n" + ("\n".join(["PROBLEMS", *found]) if found else "ALL GOOD"))
    sys.exit(bool(found))
