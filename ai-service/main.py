"""FastAPI application for CampusAI RAG Service"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import document, chat

app = FastAPI(title="CampusAI RAG Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(document.router, prefix="/api/documents", tags=["documents"])
app.include_router(chat.router, prefix="/api/chat", tags=["chat"])

@app.get("/")
async def root():
    return {"message": "CampusAI RAG Service is running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}