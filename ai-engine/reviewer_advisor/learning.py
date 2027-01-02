"""Measures whether the advice gets closer to what reviewers decide."""

from collections import Counter, defaultdict

from .schemas import Case, LearningReport, Pattern


RECENT = 20

# A pattern needs this many decisions on one type of event, and this share
MIN_DECISIONS = 5
MIN_SHARE = 0.7


def _match_rate(cases: list[Case]) -> float | None:

    if not cases:
        return None

    matches = sum(case.advice.action == case.decision.action for case in cases)

    return round(matches / len(cases), 2)


def _patterns(cases: list[Case]) -> list[Pattern]:

    groups = defaultdict(list)

    for case in cases:
        if case.profile.event_type != "other":
            groups[case.profile.event_type].append(case)

    patterns = []

    for event_type, group in groups.items():

        if len(group) < MIN_DECISIONS:
            continue

        counts = Counter()

        for case in group:
            counts[f"The decision was \"{case.decision.action}\""] += 1
            for reason in set(case.decision.reasons) - {"other"}:
                counts[f"The reason was \"{reason}\""] += 1
            if case.decision.cash_amount < case.advice.cash_amount:
                counts["Reviewers gave less cash than the AI suggested"] += 1

        patterns += [
            Pattern(
                event_type=event_type,
                message=message,
                matching=count,
                total=len(group)
            )
            for message, count in counts.most_common()
            if count / len(group) >= MIN_SHARE
        ]

    return patterns


def build_learning_report(cases: list[Case]) -> LearningReport:
    """Each advice was written before its decision, so comparing the two is a
    fair test of what the AI had learned by then."""

    decided = sorted(
        (case for case in cases if case.decision),
        key=lambda case: case.decision.decided_at
    )
    actions = Counter(case.decision.action for case in decided)

    return LearningReport(
        decided=len(decided),
        match_rate=_match_rate(decided),
        recent_match_rate=_match_rate(decided[-RECENT:]),
        baseline_rate=(
            round(max(actions.values()) / len(decided), 2) if decided else None
        ),
        patterns=_patterns(decided)
    )
