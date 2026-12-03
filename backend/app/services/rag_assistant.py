import os
import uuid
from typing import List, Literal, Optional
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.db_models import UploadedDocument
from app.schemas.api_schemas import DocumentInfo, RagChatResponse, RagCitation

_embedder = None
_chroma_client = None


def _is_render_cloud() -> bool:
    return any(
        os.environ.get(k)
        for k in ("RENDER", "RENDER_SERVICE_ID", "RENDER_EXTERNAL_URL", "RENDER_INSTANCE_ID")
    )


def _use_cloud_embeddings() -> bool:
    settings = get_settings()
    return (
        _is_render_cloud()
        and os.environ.get("FORCE_LOCAL_TORCH", "").lower() != "true"
        and bool(settings.gemini_api_key.strip())
    )


def _embed_texts(texts: List[str]) -> List[List[float]]:
    settings = get_settings()
    if _use_cloud_embeddings():
        from google import genai

        client = genai.Client(api_key=settings.gemini_api_key.strip())
        out: List[List[float]] = []
        # Embed in batches of 50
        for i in range(0, len(texts), 50):
            res = client.models.embed_content(
                model="gemini-embedding-001",
                contents=texts[i : i + 50],
            )
            out.extend([list(e.values) for e in res.embeddings])
        return out

    embedder = _get_embedder()
    return embedder.encode(texts, normalize_embeddings=True).tolist()


def _get_embedder():
    global _embedder
    if _embedder is None:
        from sentence_transformers import SentenceTransformer

        settings = get_settings()
        _embedder = SentenceTransformer(settings.embedding_model)
    return _embedder


def _get_collection():
    global _chroma_client
    import chromadb

    settings = get_settings()
    os.makedirs(settings.chroma_persist_dir, exist_ok=True)
    if _chroma_client is None:
        _chroma_client = chromadb.PersistentClient(path=settings.chroma_persist_dir)
    col_name = (
        "stocksense_financial_docs_gemini"
        if _use_cloud_embeddings()
        else "stocksense_financial_docs"
    )
    return _chroma_client.get_or_create_collection(
        name=col_name,
        metadata={"hnsw:space": "cosine"},
    )


def ingest_pdf_document(
    file_bytes: bytes,
    filename: str,
    ticker_hint: Optional[str],
    db: Session,
) -> DocumentInfo:
    settings = get_settings()
    os.makedirs(settings.upload_dir, exist_ok=True)
    doc_id = str(uuid.uuid4())
    safe_name = os.path.basename(filename)
    saved_path = os.path.join(settings.upload_dir, f"{doc_id}_{safe_name}")
    with open(saved_path, "wb") as f:
        f.write(file_bytes)

    from langchain_text_splitters import RecursiveCharacterTextSplitter
    from pypdf import PdfReader

    reader = PdfReader(saved_path)
    page_count = len(reader.pages)
    if page_count == 0:
        raise ValueError("Uploaded PDF contains 0 pages.")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=180,
        separators=["\n\n", "\n", ". ", " ", ""],
    )

    chunks_text: List[str] = []
    metadatas: List[dict] = []
    ids: List[str] = []
    clean_ticker = ticker_hint.strip().upper() if ticker_hint and ticker_hint.strip() else ""

    for page_idx, page in enumerate(reader.pages, start=1):
        raw_text = (page.extract_text() or "").strip()
        if not raw_text:
            continue
        page_chunks = splitter.split_text(raw_text)
        for chunk_idx, chunk in enumerate(page_chunks):
            chunks_text.append(chunk)
            metadatas.append(
                {
                    "doc_id": doc_id,
                    "filename": safe_name,
                    "page": page_idx,
                    "ticker_hint": clean_ticker,
                }
            )
            ids.append(f"{doc_id}_p{page_idx}_c{chunk_idx}")

    if not chunks_text:
        raise ValueError(
            "No extractable text found in the PDF. Scanned image-only PDFs are not supported without OCR."
        )

    embeddings = _embed_texts(chunks_text)

    collection = _get_collection()
    # Add in batches of 100 to avoid Chroma batch size limits
    batch_size = 100
    for i in range(0, len(chunks_text), batch_size):
        collection.add(
            ids=ids[i : i + batch_size],
            embeddings=embeddings[i : i + batch_size],
            documents=chunks_text[i : i + batch_size],
            metadatas=metadatas[i : i + batch_size],
        )

    db_doc = UploadedDocument(
        doc_id=doc_id,
        filename=safe_name,
        page_count=page_count,
        chunk_count=len(chunks_text),
        ticker_hint=clean_ticker or None,
    )
    db.add(db_doc)
    db.commit()
    db.refresh(db_doc)

    return DocumentInfo(
        doc_id=db_doc.doc_id,
        filename=db_doc.filename,
        page_count=db_doc.page_count,
        chunk_count=db_doc.chunk_count,
        ticker_hint=db_doc.ticker_hint,
        uploaded_at=db_doc.uploaded_at.isoformat(),
    )


def list_documents(db: Session) -> List[DocumentInfo]:
    rows = db.query(UploadedDocument).order_by(UploadedDocument.uploaded_at.desc()).all()
    return [
        DocumentInfo(
            doc_id=r.doc_id,
            filename=r.filename,
            page_count=r.page_count,
            chunk_count=r.chunk_count,
            ticker_hint=r.ticker_hint,
            uploaded_at=r.uploaded_at.isoformat(),
        )
        for r in rows
    ]


def delete_document(doc_id: str, db: Session) -> bool:
    row = db.query(UploadedDocument).filter(UploadedDocument.doc_id == doc_id).first()
    if not row:
        return False
    try:
        collection = _get_collection()
        collection.delete(where={"doc_id": doc_id})
    except Exception:
        pass
    db.delete(row)
    db.commit()
    return True


class _GeminiRagSchema(BaseModel):
    answer: str
    answer_type: Literal["DOCUMENT_BACKED", "GENERAL_EXPLANATION", "INSUFFICIENT_EVIDENCE"]


def answer_rag_question(
    question: str,
    ticker_filter: Optional[str],
    db: Session,
) -> RagChatResponse:
    settings = get_settings()
    collection = _get_collection()
    doc_count = collection.count()

    citations: List[RagCitation] = []
    context_blocks: List[str] = []

    if doc_count > 0:
        q_emb = _embed_texts([question])
        where_clause = None
        if ticker_filter and ticker_filter.strip():
            # Check if any documents have this ticker_hint before filtering strictly
            has_hint = (
                db.query(UploadedDocument)
                .filter(UploadedDocument.ticker_hint == ticker_filter.strip().upper())
                .first()
            )
            if has_hint:
                where_clause = {"ticker_hint": ticker_filter.strip().upper()}

        results = collection.query(
            query_embeddings=q_emb,
            n_results=min(5, doc_count),
            where=where_clause,
        )
        docs = (results.get("documents") or [[]])[0]
        metas = (results.get("metadatas") or [[]])[0]
        dists = (results.get("distances") or [[]])[0]

        for text, meta, dist in zip(docs, metas, dists):
            similarity = round(max(0.0, 1.0 - float(dist)), 3)
            if similarity < 0.20:
                continue
            fname = str(meta.get("filename", "Unknown.pdf"))
            page = int(meta.get("page", 1))
            citations.append(
                RagCitation(
                    filename=fname,
                    page=page,
                    excerpt=text[:260].replace("\n", " ") + ("..." if len(text) > 260 else ""),
                    score=similarity,
                )
            )
            context_blocks.append(f"[Source: {fname}, Page {page}]\n{text}")

    if not settings.gemini_api_key.strip() and not settings.effective_groq_key:
        return RagChatResponse(
            answer=(
                "GEMINI_API_KEY or GROQ_STOCK_API_KEY is not configured in backend/.env. "
                + (
                    f"Retrieved {len(citations)} relevant document passage(s) below."
                    if citations
                    else "No document passages were matched."
                )
            ),
            answer_type="INSUFFICIENT_EVIDENCE",
            llm_used="None (API key missing)",
            citations=citations,
        )

    context_text = "\n\n---\n\n".join(context_blocks) if context_blocks else "NO_RELEVANT_DOCUMENTS_FOUND"

    prompt = (
        "You are StockSense AI's friendly financial assistant explaining company information to a beginner investor.\n"
        "RULES:\n"
        "1. Answer in simple, clear, everyday language without unnecessary financial jargon.\n"
        "2. If RETRIEVED_CONTEXT contains evidence that answers the user's question, answer strictly "
        "using that evidence, cite the document filename and page number inline (e.g., [AnnualReport.pdf, p.12]), "
        "and set answer_type to 'DOCUMENT_BACKED'.\n"
        "3. If RETRIEVED_CONTEXT is empty or does not contain the specific company figures asked about, "
        "DO NOT fabricate company numbers. If the question asks for general financial concepts (e.g., 'What is P/E ratio?'), "
        "provide a clear beginner-friendly explanation and set answer_type to 'GENERAL_EXPLANATION'.\n"
        "4. If the question asks for specific company facts/numbers not found in the uploaded documents, "
        "state clearly that the uploaded documents do not contain that information and set answer_type to 'INSUFFICIENT_EVIDENCE'.\n\n"
        f"RETRIEVED_CONTEXT:\n{context_text}\n\n"
        f"USER_QUESTION:\n{question}"
    )

    parsed = None
    llm_used = ""
    last_err = ""

    if settings.gemini_api_key.strip():
        try:
            from google import genai
            from google.genai import types

            client = genai.Client(api_key=settings.gemini_api_key.strip())
            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=_GeminiRagSchema,
                    temperature=0.1,
                ),
            )
            parsed = _GeminiRagSchema.model_validate_json(response.text)
            llm_used = settings.gemini_model
        except Exception as exc:
            last_err = str(exc)[:180]

    if parsed is None and settings.effective_groq_key:
        try:
            from app.services.groq_client import call_groq_json

            groq_prompt = (
                prompt
                + '\n\nReturn JSON with exact keys: {"answer": string, '
                '"answer_type": "DOCUMENT_BACKED"|"GENERAL_EXPLANATION"|"INSUFFICIENT_EVIDENCE"}'
            )
            raw = call_groq_json(groq_prompt, max_tokens=1200)
            parsed = _GeminiRagSchema.model_validate(raw)
            llm_used = f"Groq ({settings.groq_model})"
        except Exception as exc:
            last_err = str(exc)[:180]

    if parsed is not None:
        out_citations = citations if parsed.answer_type == "DOCUMENT_BACKED" else []
        return RagChatResponse(
            answer=parsed.answer,
            answer_type=parsed.answer_type,
            llm_used=llm_used,
            citations=out_citations,
        )

    return RagChatResponse(
        answer=f"LLM error during RAG generation: {last_err or 'Unavailable'}",
        answer_type="INSUFFICIENT_EVIDENCE",
        llm_used="None",
        citations=citations,
    )
