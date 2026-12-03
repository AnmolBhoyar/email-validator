from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, EmailStr, Field


StatusLiteral = Literal["valid", "invalid", "risky", "unknown"]
RiskLiteral = Literal["low", "medium", "high", "unknown"]
SmtpStatusLiteral = Literal["accepted", "rejected", "unknown", "blocked", "timeout", "skipped"]
RoleLiteral = Literal["admin", "user"]


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=1, max_length=120)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserPublic(BaseModel):
    id: int
    email: str
    full_name: str
    role: RoleLiteral
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic
    session_id: str | None = None


class AdminCreateUserRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=1, max_length=120)
    role: RoleLiteral = "user"


class AdminUpdateUserRequest(BaseModel):
    full_name: str | None = Field(None, min_length=1, max_length=120)
    role: RoleLiteral | None = None
    is_active: bool | None = None
    password: str | None = Field(None, min_length=8, max_length=128)


class UsersListResponse(BaseModel):
    items: list[UserPublic]
    total: int


class AdminOverviewResponse(BaseModel):
    total_users: int
    active_users: int
    admin_users: int
    disabled_users: int
    active_sessions: int
    total_verifications: int
    total_bulk_jobs: int
    privacy_admin_can_view_all: bool
    database: str
    app_version: str
    environment: str


class AdminSessionItem(BaseModel):
    id: str
    user_id: int
    user_email: str
    user_role: str
    created_at: datetime
    expires_at: datetime
    revoked_at: datetime | None
    ip_address: str | None
    user_agent: str | None
    is_active: bool


class AdminSessionsResponse(BaseModel):
    items: list[AdminSessionItem]
    total: int


class VerifyRequest(BaseModel):
    email: str = Field(..., min_length=1, max_length=320)


class CheckStatus(BaseModel):
    status: str
    reason: str | None = None


class MxCheck(BaseModel):
    status: str
    hosts: list[dict[str, Any]] = Field(default_factory=list)
    reason: str | None = None


class DisposableCheck(BaseModel):
    value: bool


class RoleBasedCheck(BaseModel):
    value: bool
    prefix: str | None = None


class SmtpCheck(BaseModel):
    status: str
    reason: str | None = None


class CatchAllCheck(BaseModel):
    value: bool | None = None
    reason: str | None = None


class VerificationChecks(BaseModel):
    syntax: CheckStatus
    domain: CheckStatus
    mx: MxCheck
    disposable: DisposableCheck
    role_based: RoleBasedCheck
    smtp: SmtpCheck
    catch_all: CatchAllCheck


class VerificationGate(BaseModel):
    id: str
    label: str
    required: bool
    passed: bool
    detail: str


class VerifyResponse(BaseModel):
    email: str
    normalized_email: str | None
    status: StatusLiteral
    sub_status: str | None = None
    score: float
    risk: RiskLiteral
    send_recommendation: Literal["safe_to_send", "do_not_send", "caution"] = "caution"
    free_email: bool = False
    did_you_mean: str | None = None
    account: str | None = None
    domain: str | None = None
    domain_age_days: int | None = None
    smtp_provider: str | None = None
    mx_found: bool = False
    mx_record: str | None = None
    firstname: str | None = None
    lastname: str | None = None
    checks: VerificationChecks
    score_reasons: list[str]
    verification_gates: list[VerificationGate] = Field(default_factory=list)
    verified_at: datetime


class BulkJobCreateResponse(BaseModel):
    job_id: str
    status: str
    total: int
    unique_total: int | None = None
    duplicates_removed: int = 0
    message: str


class BulkJobStatusResponse(BaseModel):
    job_id: str
    filename: str
    status: str
    total: int
    processed: int
    valid_count: int
    invalid_count: int
    risky_count: int
    unknown_count: int
    progress_percent: float
    error_message: str | None = None
    created_at: datetime
    completed_at: datetime | None = None
    download_ready: bool = False


class HistoryItem(BaseModel):
    id: int
    email: str
    normalized_email: str | None
    status: str
    score: float
    risk: str
    syntax_valid: bool
    domain_valid: bool
    mx_valid: bool
    disposable: bool
    role_based: bool
    smtp_status: str
    catch_all: bool | None
    reason: str | None
    created_at: datetime


class HistoryResponse(BaseModel):
    items: list[HistoryItem]
    total: int
    page: int
    page_size: int


class StatsResponse(BaseModel):
    total_verified: int
    valid_count: int
    invalid_count: int
    risky_count: int
    unknown_count: int
    valid_percent: float
    invalid_percent: float
    risky_percent: float
    unknown_percent: float
    list_health_score: float = 0
    list_health_label: str = "unknown"
    recent: list[HistoryItem]
    activity: list[dict[str, Any]]


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str = "1.2.0"
    smtp_check_enabled: bool
    environment: str
    database: str = "unknown"
    database_ok: bool = True
