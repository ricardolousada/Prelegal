from collections.abc import Iterator, Sequence
from dataclasses import replace
from datetime import date
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.config import Settings
from app.dependencies import get_completer, get_today
from app.llm import LlmError, LlmMessage
from app.main import create_app
from app.routers.chat import LLM_FAILURE_DETAIL
from tests.nda_data import nda_turn, party_updates, wire_fields


class FakeCompleter:
    """Stands in for the LLM: returns a canned result and records what it was sent."""

    def __init__(self, result: BaseModel | Exception) -> None:
        self.result = result
        self.calls: list[list[LlmMessage]] = []

    def __call__[ModelT: BaseModel](
        self, messages: Sequence[LlmMessage], response_model: type[ModelT]
    ) -> ModelT:
        self.calls.append(list(messages))
        if isinstance(self.result, Exception):
            raise self.result
        assert isinstance(self.result, response_model)
        return self.result


def chat_client(settings: Settings, completer: FakeCompleter | None) -> TestClient:
    app = create_app(settings)
    if completer is not None:
        app.dependency_overrides[get_completer] = lambda: completer
    app.dependency_overrides[get_today] = lambda: date(2026, 12, 13)
    return TestClient(app)


@pytest.fixture
def completer() -> FakeCompleter:
    return FakeCompleter(
        nda_turn(
            reply="Got it. Who signs for Globex?",
            governing_law="Delaware",
            party1=party_updates(name="Jane Doe", company="Acme Inc"),
        )
    )


@pytest.fixture
def client(settings: Settings, completer: FakeCompleter) -> Iterator[TestClient]:
    with chat_client(settings, completer) as test_client:
        yield test_client


def chat_body(**overrides: Any) -> dict[str, Any]:
    return {
        "messages": [
            {"role": "assistant", "content": "Hi! Who are the parties?"},
            {"role": "user", "content": "Jane Doe from Acme Inc. Delaware law."},
        ],
        "fields": wire_fields(),
        **overrides,
    }


def test_chat_returns_reply_and_merged_fields_in_camel_case(client: TestClient) -> None:
    response = client.post("/api/chat/nda", json=chat_body())

    assert response.status_code == 200
    body = response.json()
    assert body["reply"] == "Got it. Who signs for Globex?"
    assert body["fields"] == wire_fields(
        governingLaw="Delaware",
        party1={
            "name": "Jane Doe",
            "title": "",
            "company": "Acme Inc",
            "noticeAddress": "",
        },
    )


def test_chat_sends_system_prompt_and_history_to_the_llm(
    client: TestClient, completer: FakeCompleter
) -> None:
    client.post("/api/chat/nda", json=chat_body())

    [messages] = completer.calls
    assert [m["role"] for m in messages] == ["system", "assistant", "user"]
    assert "2026-12-13" in messages[0]["content"]
    assert messages[-1]["content"] == "Jane Doe from Acme Inc. Delaware law."


def test_chat_returns_502_when_the_llm_fails(settings: Settings) -> None:
    failing = FakeCompleter(LlmError("provider down: secret details"))

    with chat_client(settings, failing) as client:
        response = client.post("/api/chat/nda", json=chat_body())

    assert response.status_code == 502
    assert response.json() == {"detail": LLM_FAILURE_DETAIL}


def test_chat_returns_503_when_no_api_key_is_configured(settings: Settings) -> None:
    with chat_client(replace(settings, openrouter_api_key=None), None) as client:
        response = client.post("/api/chat/nda", json=chat_body())

    assert response.status_code == 503
    assert "OPENROUTER_API_KEY" in response.json()["detail"]


def test_chat_rejects_invalid_request_without_calling_the_llm(
    client: TestClient, completer: FakeCompleter
) -> None:
    response = client.post(
        "/api/chat/nda", json=chat_body(fields=wire_fields(mndaTermYears=11))
    )

    assert response.status_code == 422
    assert completer.calls == []


def test_unknown_chat_document_is_still_a_json_404(client: TestClient) -> None:
    response = client.post("/api/chat/unknown", json=chat_body())

    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/json")


def test_cors_is_off_by_default(client: TestClient) -> None:
    response = client.post(
        "/api/chat/nda", json=chat_body(), headers={"Origin": "http://localhost:3000"}
    )

    assert "access-control-allow-origin" not in response.headers


def test_cors_allows_configured_origins(
    settings: Settings, completer: FakeCompleter
) -> None:
    cors_settings = replace(settings, cors_origins=("http://localhost:3000",))

    with chat_client(cors_settings, completer) as client:
        response = client.options(
            "/api/chat/nda",
            headers={
                "Origin": "http://localhost:3000",
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:3000"
