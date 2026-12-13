import logging

from fastapi import APIRouter, HTTPException

from app.dependencies import Completer, Today
from app.documents.nda import NdaChatRequest, NdaChatResponse, run_nda_turn
from app.llm import LlmError

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/chat")

LLM_FAILURE_DETAIL = "The AI assistant failed to respond. Please try again."


@router.post("/nda")
def chat_nda(
    request: NdaChatRequest, complete: Completer, today: Today
) -> NdaChatResponse:
    try:
        return run_nda_turn(complete, request, today)
    except LlmError:
        logger.exception("NDA chat turn failed")
        raise HTTPException(status_code=502, detail=LLM_FAILURE_DETAIL) from None
