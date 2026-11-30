from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(__file__).resolve().parent / "data"
UPLOAD_DIR = BASE_DIR / "uploads"
RESULTS_DIR = BASE_DIR / "results"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    frontend_origin: str = "http://localhost:5173"
    # Comma-separated extra allowed origins (e.g. https://vali-mail.netlify.app)
    frontend_origins: str = ""
    database_url: str = "sqlite:///./email_validator.db"
    smtp_check_enabled: bool = True
    smtp_timeout_seconds: int = 5
    dns_timeout_seconds: int = 3
    bulk_max_rows: int = 1000
    bulk_max_file_mb: int = 5
    max_network_concurrency: int = 5
    max_email_length: int = 254
    smtp_max_mx_attempts: int = 3
    rate_limit_per_minute: int = 120
    app_name: str = "Vali-Mail"
    app_version: str = "1.1.0"


@lru_cache
def get_settings() -> Settings:
    return Settings()
