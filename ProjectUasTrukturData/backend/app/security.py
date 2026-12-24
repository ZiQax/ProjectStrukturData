import base64
import json
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from jose import JWTError, jwt

from app.config import ACCESS_TOKEN_MINUTES, JWT_SECRET_KEY, encryption_key

ALGORITHM = "HS256"
password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    try:
        return password_hasher.verify(password_hash, password)
    except VerifyMismatchError:
        return False


def create_access_token(user_id: int, role: str) -> str:
    now = datetime.now(timezone.utc)
    claims = {
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + timedelta(minutes=ACCESS_TOKEN_MINUTES),
        "jti": secrets.token_urlsafe(16),
    }
    return jwt.encode(claims, JWT_SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        return jwt.decode(token, JWT_SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError as exc:
        raise ValueError("Invalid or expired access token.") from exc


def encrypt_json(value: dict[str, Any], associated_data: str) -> str:
    nonce = secrets.token_bytes(12)
    plaintext = json.dumps(value, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    ciphertext = AESGCM(encryption_key()).encrypt(nonce, plaintext, associated_data.encode("utf-8"))
    return base64.urlsafe_b64encode(nonce + ciphertext).decode("ascii")


def decrypt_json(value: str, associated_data: str) -> dict[str, Any]:
    encrypted = base64.urlsafe_b64decode(value.encode("ascii"))
    nonce, ciphertext = encrypted[:12], encrypted[12:]
    plaintext = AESGCM(encryption_key()).decrypt(
        nonce, ciphertext, associated_data.encode("utf-8")
    )
    return json.loads(plaintext.decode("utf-8"))
