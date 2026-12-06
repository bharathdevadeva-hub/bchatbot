from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from services.chat_service import ChatService
from services.embedding_service import EmbeddingService
from services.vector_db_service import VectorDBService

router = APIRouter()

class ChatRequest(BaseModel):
    question: str
    subject: Optional[str] = None
    semester: Optional[str] = None
    sessionId: Optional[str] = None

class ChatResponse(BaseModel):
    answer: str
    sources: list
    sessionId: str

chat_service: Optional[ChatService] = None
_embedding: Optional[EmbeddingService] = None
_vector_db: Optional[VectorDBService] = None

def get_services():
    global chat_service, _embedding, _vector_db
    if chat_service is None:
        _embedding = EmbeddingService()
        _vector_db = VectorDBService(_embedding)
        chat_service = ChatService(_vector_db, _embedding)
    return chat_service

@router.post("/query")
async def query_documents(request: ChatRequest):
    """Query the RAG system with a question."""
    try:
        service = get_services()
        result = await service.query(
            question=request.question,
            subject=request.subject,
            semester=request.semester,
            session_id=request.sessionId
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/history/{session_id}")
async def get_chat_history(session_id: str):
    """Get chat history for a session."""
    try:
        service = get_services()
        return await service.get_history(session_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/history/{session_id}/clear")
async def clear_chat_history(session_id: str):
    """Clear chat history for a session."""
    try:
        service = get_services()
        return await service.clear_history(session_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))