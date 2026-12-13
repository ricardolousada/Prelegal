import logging
import sqlite3

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.db import check_connection
from app.dependencies import AppSettings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api")


@router.get("/health")
def health(settings: AppSettings) -> JSONResponse:
    try:
        check_connection(settings.database_path)
    except sqlite3.Error:
        logger.exception("Database health check failed for %s", settings.database_path)
        return JSONResponse(
            status_code=503, content={"status": "error", "database": "unavailable"}
        )
    return JSONResponse(content={"status": "ok", "database": "ok"})
