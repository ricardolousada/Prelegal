"""FastAPI dependencies shared by routers."""

from datetime import date
from typing import Annotated

from fastapi import Depends, HTTPException, Request

from app.config import Settings
from app.llm import StructuredCompleter, make_litellm_completer


def get_app_settings(request: Request) -> Settings:
    """Settings the running app was created with (see create_app)."""
    settings: Settings = request.app.state.settings
    return settings


AppSettings = Annotated[Settings, Depends(get_app_settings)]


def get_completer(settings: AppSettings) -> StructuredCompleter:
    """The LLM used by chat endpoints; tests override this to avoid network calls."""
    if not settings.openrouter_api_key:
        raise HTTPException(
            status_code=503,
            detail="AI chat is not configured: OPENROUTER_API_KEY is not set.",
        )
    return make_litellm_completer(settings.openrouter_api_key)


Completer = Annotated[StructuredCompleter, Depends(get_completer)]


def get_today() -> date:
    """Today's date, as a dependency so tests can fix it."""
    return date.today()


Today = Annotated[date, Depends(get_today)]
