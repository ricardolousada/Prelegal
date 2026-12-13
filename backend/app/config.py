"""Runtime settings, read from environment variables."""

import os
from dataclasses import dataclass
from pathlib import Path

_BACKEND_DIR = Path(__file__).resolve().parents[1]

# Defaults suit local development from a repo checkout; the Docker image overrides both.
_DEFAULT_DATABASE_PATH = _BACKEND_DIR / "data" / "prelegal.db"
_DEFAULT_STATIC_DIR = _BACKEND_DIR.parent / "frontend" / "out"


@dataclass(frozen=True)
class Settings:
    database_path: Path
    static_dir: Path
    # None means AI chat is not configured; the app still starts so the rest of it works.
    openrouter_api_key: str | None = None
    # Only needed when the frontend dev server runs on another origin than the API.
    cors_origins: tuple[str, ...] = ()


def get_settings() -> Settings:
    return Settings(
        database_path=Path(os.environ.get("DATABASE_PATH", _DEFAULT_DATABASE_PATH)),
        static_dir=Path(os.environ.get("STATIC_DIR", _DEFAULT_STATIC_DIR)),
        openrouter_api_key=os.environ.get("OPENROUTER_API_KEY", "").strip() or None,
        cors_origins=parse_origins(os.environ.get("CORS_ORIGINS", "")),
    )


def parse_origins(raw: str) -> tuple[str, ...]:
    """Split a comma-separated list of origins, ignoring blanks."""
    return tuple(origin.strip() for origin in raw.split(",") if origin.strip())
