from getpass import getpass

from sqlalchemy import select

from app.config import validate_settings
from app.database import Base, SessionLocal, engine
from app.models import User
from app.security import hash_password


def main() -> None:
    validate_settings()
    Base.metadata.create_all(bind=engine)
    email = input("Email administrator: ").strip().lower()
    password = getpass("Kata sandi (minimal 12 karakter): ")
    if len(password) < 12:
        raise SystemExit("Kata sandi harus memiliki minimal 12 karakter.")
    with SessionLocal() as db:
        existing = db.scalar(select(User).where(User.email == email))
        if existing:
            existing.role = "admin"
            existing.password_hash = hash_password(password)
            print("Akun diperbarui menjadi administrator.")
        else:
            db.add(User(email=email, password_hash=hash_password(password), role="admin"))
            print("Akun administrator berhasil dibuat.")
        db.commit()


if __name__ == "__main__":
    main()
