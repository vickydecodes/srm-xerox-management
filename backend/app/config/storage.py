from pathlib import Path
from fastapi import HTTPException
from starlette.datastructures import UploadFile

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

CHUNK_SIZE = 64 * 1024  # 64KB chunks
MAX_PROOF_FILE_SIZE = 2 * 1024 * 1024  # 2MB max per proof document
ALLOWED_PROOF_MIME_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
}


def _matches_magic_bytes(content: bytes, content_type: str) -> bool:
    if content_type == "application/pdf":
        return content.startswith(b"%PDF-")
    if content_type == "image/png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")
    if content_type == "image/jpeg":
        return content.startswith(b"\xff\xd8\xff")
    if content_type == "image/webp":
        return len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP"
    return False


async def validate_upload_file(file: UploadFile) -> bytes:
    if file.content_type not in ALLOWED_PROOF_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Only PDF, JPEG, PNG, and WebP are allowed.",
        )

    chunks: list[bytes] = []
    total_size = 0
    while True:
        chunk = await file.read(CHUNK_SIZE)
        if not chunk:
            break
        total_size += len(chunk)
        if total_size > MAX_PROOF_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail="File size exceeds 2MB limit.",
            )
        chunks.append(chunk)

    content = b"".join(chunks)
    if not content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty.",
        )
    if not _matches_magic_bytes(content, file.content_type):
        raise HTTPException(
            status_code=400,
            detail="File content does not match the declared file type.",
        )
    return content
