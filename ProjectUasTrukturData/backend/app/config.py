import base64
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")

APP_ENV = os.getenv("APP_ENV", "development")
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./niskalafarm.db")
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "")
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
ACCESS_TOKEN_MINUTES = 60


def encryption_key() -> bytes:
    encoded = os.getenv("DATA_ENCRYPTION_KEY", "")
    try:
        key = base64.b64decode(encoded, validate=True)
    except (ValueError, TypeError) as exc:
        raise RuntimeError("DATA_ENCRYPTION_KEY must be valid base64.") from exc
    if len(key) != 32:
        raise RuntimeError("DATA_ENCRYPTION_KEY must decode to exactly 32 bytes.")
    return key


def validate_settings() -> None:
    if len(JWT_SECRET_KEY.encode("utf-8")) < 32:
        raise RuntimeError("JWT_SECRET_KEY must contain at least 32 bytes.")
    encryption_key()
