from typing import List, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.api_schemas import DocumentInfo, RagChatRequest, RagChatResponse
from app.services.rag_assistant import (
    answer_rag_question,
    delete_document,
    ingest_pdf_document,
    list_documents,
)

router = APIRouter(prefix="/api/rag", tags=["RAG Financial Assistant"])


@router.post("/upload", response_model=DocumentInfo)
async def upload_financial_pdf(
    file: UploadFile = File(...),
    ticker_hint: Optional[str] = Form(default=None),
    db: Session = Depends(get_db),
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > 25 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 25 MB limit.")

    try:
        return ingest_pdf_document(
            file_bytes=content,
            filename=file.filename,
            ticker_hint=ticker_hint,
            db=db,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Document ingestion failed: {exc}")


@router.get("/documents", response_model=List[DocumentInfo])
def get_uploaded_documents(db: Session = Depends(get_db)):
    return list_documents(db)


@router.delete("/documents/{doc_id}")
def remove_document(doc_id: str, db: Session = Depends(get_db)):
    deleted = delete_document(doc_id, db)
    if not deleted:
        raise HTTPException(status_code=404, detail="Document not found.")
    return {"status": "deleted", "doc_id": doc_id}


@router.post("/chat", response_model=RagChatResponse)
def chat_with_documents(payload: RagChatRequest, db: Session = Depends(get_db)):
    return answer_rag_question(
        question=payload.question,
        ticker_filter=payload.ticker_filter,
        db=db,
    )
