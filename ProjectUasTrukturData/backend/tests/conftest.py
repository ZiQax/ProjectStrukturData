import base64
import os

os.environ.setdefault("APP_ENV", "development")
os.environ.setdefault("DATABASE_URL", "sqlite://")
os.environ.setdefault("JWT_SECRET_KEY", "test-only-secret-key-not-for-production-12345")
os.environ.setdefault(
    "DATA_ENCRYPTION_KEY",
    base64.b64encode(bytes(range(32))).decode("ascii"),
)
