from pathlib import Path
from fastapi import HTTPException
from starlette.datastructures import UploadFile

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_PROOF_FILE_SIZE = 2 * 1024 * 1024  # 2MB max per proof document
ALLOWED_PROOF_MIME_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
}


async def validate_upload_file(file: UploadFile) -> bytes:
    if file.content_type not in ALLOWED_PROOF_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Only PDF, JPEG, PNG, and WebP are allowed.",
        )
    content = await file.read()
    if len(content) > MAX_PROOF_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File size exceeds 2MB limit.",
        )
    return content
