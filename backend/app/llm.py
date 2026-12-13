"""Structured-output LLM calls through LiteLLM and OpenRouter. Knows nothing about documents."""

from collections.abc import Sequence
from typing import Literal, Protocol, TypedDict

import litellm
from pydantic import BaseModel, ValidationError

LLM_MODEL = "openrouter/openai/gpt-oss-120b"
_TIMEOUT_SECONDS = 60


class LlmMessage(TypedDict):
    role: Literal["system", "user", "assistant"]
    content: str


class LlmError(Exception):
    """The LLM call failed or returned something that does not match the requested schema."""


class StructuredCompleter(Protocol):
    def __call__[ModelT: BaseModel](
        self, messages: Sequence[LlmMessage], response_model: type[ModelT]
    ) -> ModelT: ...


def make_litellm_completer(api_key: str) -> StructuredCompleter:
    def complete[ModelT: BaseModel](
        messages: Sequence[LlmMessage], response_model: type[ModelT]
    ) -> ModelT:
        try:
            response = litellm.completion(
                model=LLM_MODEL,
                messages=list(messages),
                response_format=response_model,
                api_key=api_key,
                timeout=_TIMEOUT_SECONDS,
                num_retries=1,
                # Only route to OpenRouter providers that honour response_format.
                extra_body={"provider": {"require_parameters": True}},
            )
        except (
            Exception
        ) as exc:  # LiteLLM raises many provider-specific exception types.
            raise LlmError(f"LLM request failed: {exc}") from exc
        return parse_structured_content(_message_content(response), response_model)

    return complete


def _message_content(response: object) -> str | None:
    try:
        content = response.choices[0].message.content  # type: ignore[attr-defined]
    except (AttributeError, IndexError) as exc:
        raise LlmError("LLM response has no message") from exc
    return content if isinstance(content, str) else None


def parse_structured_content[ModelT: BaseModel](
    content: str | None, response_model: type[ModelT]
) -> ModelT:
    if not content:
        raise LlmError("LLM returned an empty message")
    try:
        return response_model.model_validate_json(content)
    except ValidationError as exc:
        raise LlmError(f"LLM output does not match {response_model.__name__}") from exc
