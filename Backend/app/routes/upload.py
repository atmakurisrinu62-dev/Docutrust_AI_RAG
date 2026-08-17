from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
import os

from app.models.database import get_db
from app.models.document import Document
from app.routes.auth import get_current_user

from app.services.pdf_service import extract_pages
from app.services.chunk_service import split_pages
from app.services.embedding_service import create_embeddings
from app.services.vector_service import create_faiss_index
from app.utils.storage import save_chunks


router = APIRouter()

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


# =========================
# Rename Request Schema
# =========================

class RenameRequest(BaseModel):
    filename: str


# =========================
# Upload PDF
# =========================

@router.post("/upload")
async def upload_pdf(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user=Depends(get_current_user),
):

    file_path = os.path.join(UPLOAD_DIR, file.filename)

    with open(file_path, "wb") as pdf:
        pdf.write(await file.read())

    pages = extract_pages(file_path)

    chunks = split_pages(pages)

    save_chunks(chunks)

    embeddings = create_embeddings(
        [chunk["text"] for chunk in chunks]
    )

    index = create_faiss_index(embeddings)

    document = Document(
        filename=file.filename,
        file_path=file_path,
        user_id=user.id
    )

    db.add(document)
    db.commit()
    db.refresh(document)

    return {
        "id": document.id,
        "filename": document.filename,
        "file_path": document.file_path,
        "characters": sum(len(page["text"]) for page in pages),
        "total_chunks": len(chunks),
        "embedding_dimension": len(embeddings[0]),
        "vectors_stored": index.ntotal
    }


# =========================
# Get Documents
# =========================

@router.get("/documents")
def get_documents(
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):

    documents = (
        db.query(Document)
        .filter(Document.user_id == user.id)
        .order_by(Document.created_at.desc())
        .all()
    )

    return documents


# =========================
# Rename Document
# =========================

@router.put("/documents/{document_id}")
def rename_document(
    document_id: int,
    data: RenameRequest,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):

    document = (
        db.query(Document)
        .filter(
            Document.id == document_id,
            Document.user_id == user.id
        )
        .first()
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    new_name = data.filename.strip()

    if not new_name:
        raise HTTPException(
            status_code=400,
            detail="Filename cannot be empty"
        )

    if not new_name.lower().endswith(".pdf"):
        new_name += ".pdf"

    old_path = document.file_path

    new_path = os.path.join(
        UPLOAD_DIR,
        new_name
    )

    # Prevent overwriting another file
    if os.path.exists(new_path) and new_path != old_path:
        raise HTTPException(
            status_code=400,
            detail="A file with this name already exists"
        )

    # Rename physical file
    if os.path.exists(old_path):
        os.rename(old_path, new_path)

    # Update database
    document.filename = new_name
    document.file_path = new_path

    db.commit()
    db.refresh(document)

    return {
        "message": "Document renamed successfully",
        "id": document.id,
        "filename": document.filename,
        "file_path": document.file_path
    }


# =========================
# Delete Document
# =========================

@router.delete("/documents/{document_id}")
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    user=Depends(get_current_user)
):

    document = (
        db.query(Document)
        .filter(
            Document.id == document_id,
            Document.user_id == user.id
        )
        .first()
    )

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    # Delete physical PDF
    if document.file_path and os.path.exists(document.file_path):
        os.remove(document.file_path)

    # Delete database record
    db.delete(document)
    db.commit()

    return {
        "message": "Document deleted successfully",
        "id": document_id
    }