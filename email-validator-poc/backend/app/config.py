from functools import lru_cache
from pathlib import Path

from pydantic import Field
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

    # Local default: SQLite. For production, set PostgreSQL URL and AUTO_CREATE_SCHEMA=false.
    database_url: str = Field(default="sqlite:///./email_validator.db")
    # true for SQLite/dev (create_all). false for Postgres (use Alembic).
    auto_create_schema: bool = True

    # Connection pool (ignored for SQLite)
    db_pool_size: int = 5
    db_max_overflow: int = 10
    db_pool_timeout: int = 30
    db_pool_recycle: int = 1800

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
    app_version: str = "1.7.0"

    # Auth / JWT
    jwt_secret: str = "vali-mail-dev-secret-change-me"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24  # 24 hours
    seed_admin_email: str = "admin@example.com"
    seed_admin_password: str = "Admin@12345"
    seed_admin_name: str = "Vali-Mail Admin"

    # Privacy / encryption
    # Dedicated key preferred; falls back to jwt_secret if empty
    data_encryption_key: str = "vali-mail-data-key-change-me"
    # Default false = even admins only see their own verification/bulk PII
    privacy_admin_can_view_all: bool = False

    # Credits
    welcome_credits: int = 50
    seed_admin_credits: int = 10_000
    # PAYG top-up packs (admin-granted until Stripe)
    credit_pack_100: int = 100
    credit_pack_500: int = 500
    credit_pack_2000: int = 2000
    credit_pack_10000: int = 10_000
    # Named monthly plans (allotment granted on assign / monthly refill)
    plan_free_credits: int = 100
    plan_starter_credits: int = 2_000
    plan_growth_credits: int = 10_000
    plan_business_credits: int = 25_000
    plan_period_days: int = 30
    # Fair billing: do not keep charges for inconclusive verify results
    credit_refund_unknown: bool = True
    credit_cost_verify: int = 1
    credit_cost_bulk_row: int = 1
    credit_cost_finder: int = 2
    credit_cost_activity: int = 1
    credit_cost_server_test: int = 1
    credit_cost_dmarc: int = 1
    credit_cost_blacklist: int = 1

    # Email activity / ESP engagement
    # heuristic | demo_esp | blended
    activity_provider: str = "blended"
    # Shared secret for ESP webhook ingestion (Authorization: Bearer … or X-Webhook-Secret)
    engagement_webhook_secret: str = "vali-mail-engagement-webhook-dev"


@lru_cache
def get_settings() -> Settings:
    return Settings()
