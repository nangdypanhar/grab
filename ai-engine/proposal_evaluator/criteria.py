from .schemas import Criterion


# Built-in criteria, used when no other criteria are supplied.
#
# Write each check so that two people reading the same proposal would give
# the same answer: ask whether something is stated, not whether it is good.
DEFAULT_CRITERIA = [
    Criterion(
        id="objectives",
        name="Clear objectives",
        weight=15,
        checks=[
            "The proposal has a list or statement of its objectives, "
            "purposes or goals.",
            "At least one objective contains a number or percentage "
            "to be achieved.",
            "At least one objective states a date or period by which "
            "it will be achieved."
        ]
    ),
    Criterion(
        id="relevance",
        name="Relevance and need",
        weight=15,
        checks=[
            "The proposal has a section or statement explaining why "
            "the event or its funding is needed.",
            "The need is supported by a statistic, study or named source.",
            "The proposal says who the participants or audience are.",
            "The proposal gives the number of participants."
        ]
    ),
    Criterion(
        id="feasibility",
        name="Activities and feasibility",
        weight=20,
        checks=[
            "The proposal lists specific activities.",
            "The proposal gives dates or months for its activities.",
            "The proposal names the places or countries where "
            "the event happens.",
            "The proposal names people in the team together with their roles."
        ]
    ),
    Criterion(
        id="budget",
        name="Budget",
        weight=15,
        checks=[
            "The proposal lists the items or categories that money "
            "will be spent on.",
            "The proposal gives a cost amount for at least one spending item. "
            "Sponsorship package prices do not count.",
            "The proposal states the total cost of the event. "
            "Sponsorship package prices do not count.",
            "The proposal says how the event will be funded, for example by "
            "sponsors, grants or tickets. Sponsorship packages count."
        ]
    ),
    Criterion(
        id="impact",
        name="Expected impact",
        weight=15,
        checks=[
            "The proposal states results or benefits expected "
            "for participants or the community.",
            "At least one expected result gives a target number or percentage. "
            "The number of people taking part does not count.",
            "The proposal says how results will be measured, for example "
            "with a survey, report or indicator."
        ]
    ),
    Criterion(
        id="risk",
        name="Risk management",
        weight=10,
        checks=[
            "The proposal names at least one risk to the event.",
            "The proposal describes an action to prevent or handle a risk.",
            "The proposal names who is responsible for handling risks."
        ]
    ),
    Criterion(
        id="sustainability",
        name="Sustainability",
        weight=10,
        checks=[
            "The proposal names at least one specific activity that takes "
            "place after the main event.",
            "The proposal gives a date or month for activities "
            "after the main event.",
            "The proposal says who will run or fund activities "
            "after the main event."
        ]
    )
]
