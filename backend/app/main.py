import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api import bulk, history, services, stats, verify
from app.config import get_settings
from app.database import init_db
from app.schemas import HealthResponse
from app.services.disposable_check import _load_disposable_domains
from app.services.role_check import _load_role_prefixes

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("email-validator-poc")


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    init_db()
    # Warm local datasets at startup
    disposable_count = len(_load_disposable_domains())
    role_count = len(_load_role_prefixes())
    logger.info(
        "Startup complete (env=%s, disposable_domains=%s, role_prefixes=%s, smtp=%s)",
        settings.app_env,
        disposable_count,
        role_count,
        settings.smtp_check_enabled,
    )
    yield


settings = get_settings()

app = FastAPI(
    title="Email Validator POC",
    description=(
        "Local presentation-quality email validation API. "
        "Multi-signal checks: syntax, DNS/MX, disposable, role, best-effort SMTP, catch-all, scoring. "
        "This is a POC — not a claim of production mailbox-verification accuracy."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(verify.router)
app.include_router(bulk.router)
app.include_router(history.router)
app.include_router(stats.router)
app.include_router(services.router)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_: Request, exc: Exception):
    logger.exception("Unhandled error: %s", type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred"},
    )


@app.get("/health", response_model=HealthResponse, tags=["health"])
def health() -> HealthResponse:
    return HealthResponse(
        status="healthy",
        service="email-validator-poc",
        smtp_check_enabled=settings.smtp_check_enabled,
        environment=settings.app_env,
    )


@app.get("/", tags=["health"])
def root():
    return {
        "service": "email-validator-poc",
        "docs": "/docs",
        "health": "/health",
    }
