"""Runtime configuration, sourced from environment variables (with .env support)."""
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings:
    # Comma-separated list of allowed CORS origins.
    CORS_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://localhost:3000",
        ).split(",")
        if o.strip()
    ]

    # Model/data artifact locations (override in containers if needed).
    MODELS_DIR: Path = Path(os.getenv("MODELS_DIR", BACKEND_DIR / "models"))
    PROCESSED_DIR: Path = Path(os.getenv("PROCESSED_DIR", BACKEND_DIR / "data" / "processed"))


settings = Settings()
