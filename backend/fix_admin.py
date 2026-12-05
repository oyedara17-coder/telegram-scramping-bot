import getpass
import os
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv

load_dotenv()

from core.auth import get_password_hash
from core.database import SessionLocal
from models import models

MIN_PASSWORD_LENGTH = 12
MAX_PASSWORD_BYTES = 72


def read_password() -> str:
    password = os.getenv("ADMIN_PASSWORD") or getpass.getpass("Administrator password (12-72 characters): ")
    if os.getenv("ADMIN_PASSWORD") is None:
        confirmation = getpass.getpass("Confirm password: ")
        if password != confirmation:
            sys.exit("Passwords do not match.")
    if len(password) < MIN_PASSWORD_LENGTH or len(password.encode("utf-8")) > MAX_PASSWORD_BYTES:
        sys.exit(f"Password must be {MIN_PASSWORD_LENGTH} to {MAX_PASSWORD_BYTES} bytes long.")
    return password


def provision_admin():
    username = (os.getenv("ADMIN_USERNAME") or input("Administrator username: ")).strip()
    if not username:
        sys.exit("Administrator username is required.")
    password_hash = get_password_hash(read_password())

    db = SessionLocal()
    try:
        admin = db.query(models.User).filter(models.User.username == username).first()
        if admin:
            admin.password_hash = password_hash
            admin.role = "admin"
            admin.status = "active"
            admin.token_version = (admin.token_version or 0) + 1
            print(f"Updated administrator {username}. Existing sessions were revoked.")
        else:
            db.add(models.User(username=username, password_hash=password_hash, role="admin", status="active"))
            print(f"Created administrator {username}.")
        db.commit()
    finally:
        db.close()


if __name__ == "__main__":
    provision_admin()
