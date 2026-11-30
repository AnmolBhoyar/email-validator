import os
import sys
from pathlib import Path

import pytest

# Ensure backend package root is on path
BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

os.environ.setdefault("SMTP_CHECK_ENABLED", "false")
os.environ.setdefault("DATABASE_URL", "sqlite:///./test_email_validator.db")


@pytest.fixture(autouse=True)
def _reset_settings_cache():
    from app.config import get_settings

    get_settings.cache_clear()
    yield
    get_settings.cache_clear()
