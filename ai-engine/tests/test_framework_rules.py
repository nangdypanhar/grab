"""Normalizing and validating, without AI, files or HTTP."""

import pytest

from evaluation_framework_engine.framework_normalizer import (
    normalize_framework,
    parse_scale,
    parse_weight
)
from evaluation_framework_engine.framework_validator import validate_framework
from evaluation_framework_engine.schemas import FrameworkInput


def normalize(data):

    return normalize_framework(
        FrameworkInput.model_validate(data),
        framework_id="FW-TEST",
        evaluation_mode="custom",
        source_type="manual"
    )


def errors_of(data):

    result = validate_framework(normalize(data)[0])
    assert result.valid == (not result.errors)

    return " ".join(result.errors)


@pytest.mark.parametrize("text, expected", [
    ("30%", 30), ("12.5 percent", 12.5), ("12,5%", 12.5), ("30 points", 30),
    (30, 30), (None, None), ("20-30%", None), ("high", None), ("1,000", None),
    ("-5", None)
])
def test_parse_weight(text, expected):
    assert parse_weight(text) == expected


@pytest.mark.parametrize("text, expected", [
    ("1-10", 10), ("1 to 5", 5), ("out of 10", 10), ("0–10", 10),
    ("1, 2, 3, 4", 4), ("1-5 (5 = best)", 5), (10, 10), (None, None),
    ("A to F", None), ("1-5 or 1-10", None), ("5-10", None), ("4.5", None)
])
def test_parse_scale(text, expected):
    assert parse_scale(text) == expected


def test_valid_framework_is_normalized(manual):
    framework, notes = normalize(manual)

    assert [item.criterion_id for item in framework.criteria] == [
        "C001", "C002"
    ]
    assert [item.weight for item in framework.criteria] == [75, 25]
    assert framework.total_weight == 100
    assert notes == []
    assert validate_framework(framework).valid


def test_generated_ids_do_not_repeat_given_ones(manual):
    manual["criteria"][1]["criterion_id"] = "C001"
    framework, _ = normalize(manual)
    assert [item.criterion_id for item in framework.criteria] == [
        "C002", "C001"
    ]


def test_shares_become_percentages(manual):
    manual["criteria"][0]["weight"] = 0.75
    manual["criteria"][1]["weight"] = "0.25"
    framework, notes = normalize(manual)
    assert [item.weight for item in framework.criteria] == [75, 25]
    assert "percentages" in notes[0]


def test_missing_weight_is_an_error_and_not_filled_in(manual):
    del manual["criteria"][1]["weight"]
    assert normalize(manual)[0].criteria[1].weight is None
    assert '"Budget" has no weight' in errors_of(manual)


def test_unclear_weight_is_reported(manual):
    manual["criteria"][1]["weight"] = "20-30%"
    assert "20-30%" in normalize(manual)[1][0]
    assert "has no weight" in errors_of(manual)


@pytest.mark.parametrize("weight, message", [
    (30, "add up to 105"), (0, "more than 0"), (-25, "more than 0")
])
def test_invalid_weights(manual, weight, message):
    manual["criteria"][1]["weight"] = weight
    assert message in errors_of(manual)


def test_points_may_have_any_total(manual):
    manual["scoring_method"] = "points"
    manual["criteria"][1]["weight"] = "45 points"
    assert errors_of(manual) == ""


def test_average_needs_no_weights(manual):
    manual["scoring_method"] = "average"
    for item in manual["criteria"]:
        item["weight"] = None
    assert errors_of(manual) == ""


def test_duplicate_criterion_ids(manual):
    for item in manual["criteria"]:
        item["criterion_id"] = "C001"
    assert "C001 is used 2 times" in errors_of(manual)


def test_missing_criterion_name(manual):
    manual["criteria"][0]["name"] = "  "
    assert "C001 has no name" in errors_of(manual)


@pytest.mark.parametrize("scale, message", [
    (7, "not supported"), (0, "not supported"), (None, "missing"),
    ("A to F", "missing")
])
def test_invalid_scoring_scale(manual, scale, message):
    manual["scoring_scale"] = scale
    assert message in errors_of(manual)


def test_other_missing_parts(manual):
    manual.update(framework_name="", scoring_method=None, criteria=[])
    errors = errors_of(manual)
    assert "no name" in errors
    assert "method is missing" in errors
    assert "no criteria" in errors


def test_warnings_do_not_block(manual):
    manual["criteria"][0].update(name="Budget quality", description=None)
    result = validate_framework(normalize(manual)[0])
    assert result.valid
    assert any("may overlap" in text for text in result.warnings)
    assert any("no description" in text for text in result.warnings)


def test_wrong_structure_is_reported():
    result = validate_framework({"framework_id": "FW-1", "extra": 1})
    assert not result.valid
    assert any(text.startswith("criteria") for text in result.errors)
