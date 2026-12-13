"""Builders for NDA chat test data."""

from typing import Any

from app.documents.nda import NdaTurn, NdaUpdates, PartyUpdates


def wire_fields(**overrides: Any) -> dict[str, Any]:
    """NDA fields as the frontend sends them (camelCase), like defaultFields() in nda.ts."""
    empty_party = {"name": "", "title": "", "company": "", "noticeAddress": ""}
    fields: dict[str, Any] = {
        "purpose": "Evaluating whether to enter into a business relationship.",
        "effectiveDate": "2026-12-13",
        "mndaTermType": "expires",
        "mndaTermYears": 1,
        "confidentialityType": "years",
        "confidentialityYears": 1,
        "governingLaw": "",
        "jurisdiction": "",
        "modifications": "",
        "party1": dict(empty_party),
        "party2": dict(empty_party),
    }
    fields.update(overrides)
    return fields


def party_updates(**values: str | None) -> PartyUpdates:
    return PartyUpdates.model_validate(
        {"name": None, "title": None, "company": None, "notice_address": None, **values}
    )


def nda_updates(**values: Any) -> NdaUpdates:
    """Updates where every field is null (unchanged) unless given."""
    base: dict[str, Any] = {
        "purpose": None,
        "effective_date": None,
        "mnda_term_type": None,
        "mnda_term_years": None,
        "confidentiality_type": None,
        "confidentiality_years": None,
        "governing_law": None,
        "jurisdiction": None,
        "modifications": None,
        "party1": party_updates(),
        "party2": party_updates(),
    }
    return NdaUpdates.model_validate({**base, **values})


def nda_turn(reply: str = "Thanks!", **updates: Any) -> NdaTurn:
    return NdaTurn(reply=reply, updates=nda_updates(**updates))
