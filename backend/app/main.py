"""FastAPI application: JSON API under /api plus the statically exported frontend."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import Settings, get_settings
from app.db import reset_database
from app.routers import chat, health

logger = logging.getLogger(__name__)


def create_app(settings: Settings | None = None) -> FastAPI:
    resolved_settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        reset_database(resolved_settings.database_path)
        yield

    app = FastAPI(title="Prelegal", lifespan=lifespan)
    app.state.settings = resolved_settings
    if resolved_settings.cors_origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(resolved_settings.cors_origins),
            allow_methods=["*"],
            allow_headers=["*"],
        )
    app.include_router(health.router)
    app.include_router(chat.router)

    # Without this, unknown /api paths would fall through to the static mount and return HTML.
    @app.api_route(
        "/api/{path:path}",
        methods=["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )
    def api_not_found(path: str) -> None:
        raise HTTPException(status_code=404, detail=f"No API route for /api/{path}")

    if resolved_settings.static_dir.is_dir():
        # html=True serves index.html for directories and the exported 404.html for misses.
        app.mount(
            "/",
            StaticFiles(directory=resolved_settings.static_dir, html=True),
            name="frontend",
        )
    else:
        logger.warning(
            "Frontend build not found at %s; serving the API only.",
            resolved_settings.static_dir,
        )

    return app


app = create_app()
