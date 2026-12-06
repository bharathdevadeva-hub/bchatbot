from fastapi import APIRouter, UploadFile, File, HTTPException
from typing import Optional
import os
from pathlib import Path

router = APIRouter()

UPLOAD_DIR = Path("./uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt"}

@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    subject: Optional[str] = None,
    semester: Optional[str] = None
):
    """Upload and process a document for RAG ingestion."""
    try:
        ext = Path(file.filename).suffix.lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"File type {ext} not supported. Allowed: {ALLOWED_EXTENSIONS}"
            )

        file_path = UPLOAD_DIR / file.filename
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)

        return {
            "filename": file.filename,
            "subject": subject,
            "semester": semester,
            "size": len(content),
            "status": "uploaded",
            "path": str(file_path)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/")
async def list_documents():
    """List all uploaded documents."""
    files = list(UPLOAD_DIR.glob("*"))
    return {
        "documents": [
            {"name": f.name, "size": f.stat().st_size} for f in files
        ]
    }

@router.get("/{filename}")
async def get_document(filename: str):
    """Get document metadata by filename."""
    file_path = UPLOAD_DIR / filename
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Document not found")
    return {
        "name": filename,
        "size": file_path.stat().st_size,
        "exists": True
    }