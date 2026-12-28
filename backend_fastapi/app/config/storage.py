from pathlib import Path

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MAX_PROOF_FILE_SIZE = 2 * 1024 * 1024  # 2MB max per proof document
ALLOWED_PROOF_MIME_TYPES = {
    "application/pdf",
    "image/jpeg",
    "image/png",
    "image/webp",
}
