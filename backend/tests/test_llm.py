from types import SimpleNamespace
from typing import Any

import litellm
import pytest
from pydantic import BaseModel

from app.llm import LLM_MODEL, LlmError, LlmMessage, make_litellm_completer


class Answer(BaseModel):
    text: str


MESSAGES: list[LlmMessage] = [{"role": "user", "content": "Hi"}]


def fake_response(content: str | None) -> SimpleNamespace:
    message = SimpleNamespace(content=content)
    return SimpleNamespace(choices=[SimpleNamespace(message=message)])


def patch_completion(
    monkeypatch: pytest.MonkeyPatch, result: object
) -> list[dict[str, Any]]:
    """Replace litellm.completion; returns the list of kwargs it was called with."""
    calls: list[dict[str, Any]] = []

    def completion(**kwargs: Any) -> object:
        calls.append(kwargs)
        if isinstance(result, Exception):
            raise result
        return result

    monkeypatch.setattr(litellm, "completion", completion)
    return calls


def test_returns_parsed_model_and_passes_model_key_and_schema(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    calls = patch_completion(monkeypatch, fake_response('{"text": "hello"}'))

    result = make_litellm_completer("test-key")(MESSAGES, Answer)

    assert result == Answer(text="hello")
    [kwargs] = calls
    assert kwargs["model"] == LLM_MODEL
    assert kwargs["api_key"] == "test-key"
    assert kwargs["response_format"] is Answer
    assert kwargs["messages"] == MESSAGES


@pytest.mark.parametrize(
    "result",
    [
        fake_response(None),
        fake_response(""),
        fake_response("not json"),
        fake_response('{"wrong": 1}'),
        SimpleNamespace(choices=[]),
        RuntimeError("network down"),
    ],
)
def test_failures_are_raised_as_llm_error(
    monkeypatch: pytest.MonkeyPatch, result: object
) -> None:
    patch_completion(monkeypatch, result)

    with pytest.raises(LlmError):
        make_litellm_completer("test-key")(MESSAGES, Answer)
