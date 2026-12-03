"""SQLAlchemy models — privacy-first multi-user schema."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _uuid_str() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        UniqueConstraint("email", name="uq_users_email"),
        CheckConstraint("role IN ('admin', 'user')", name="ck_users_role"),
        Index("ix_users_role", "role"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(320), nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, default="user")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        server_default=func.now(),
        nullable=False,
    )

    sessions: Mapped[list[AuthSession]] = relationship(
        "AuthSession",
        back_populates="user",
        passive_deletes=True,
    )
    verifications: Mapped[list[Verification]] = relationship(
        "Verification",
        back_populates="owner",
        passive_deletes=True,
    )
    bulk_jobs: Mapped[list[BulkJob]] = relationship(
        "BulkJob",
        back_populates="owner",
        passive_deletes=True,
    )


class AuthSession(Base):
    """One row per login — distinct session identity for concurrent users."""

    __tablename__ = "auth_sessions"
    __table_args__ = (
        UniqueConstraint("jti", name="uq_auth_sessions_jti"),
        Index("ix_auth_sessions_user_id", "user_id"),
        Index("ix_auth_sessions_expires_at", "expires_at"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    jti: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        server_default=func.now(),
        nullable=False,
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(64), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(String(255), nullable=True)

    user: Mapped[User] = relationship("User", back_populates="sessions")


class BulkJob(Base):
    __tablename__ = "bulk_jobs"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'running', 'completed', 'failed', 'cancelled')",
            name="ck_bulk_jobs_status",
        ),
        Index("ix_bulk_jobs_status_created", "status", "created_at"),
        Index("ix_bulk_jobs_user_id", "user_id"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
    )
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    total: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    processed: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    valid_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    invalid_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    risky_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    unknown_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending", index=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    result_filename: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        server_default=func.now(),
        nullable=False,
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    owner: Mapped[User | None] = relationship("User", back_populates="bulk_jobs")
    verifications: Mapped[list[Verification]] = relationship(
        "Verification",
        back_populates="bulk_job",
        passive_deletes=True,
    )


class Verification(Base):
    __tablename__ = "verifications"
    __table_args__ = (
        CheckConstraint(
            "status IN ('valid', 'invalid', 'risky', 'unknown')",
            name="ck_verifications_status",
        ),
        CheckConstraint(
            "risk IN ('low', 'medium', 'high', 'unknown')",
            name="ck_verifications_risk",
        ),
        CheckConstraint(
            "score >= 0 AND score <= 100",
            name="ck_verifications_score_range",
        ),
        Index("ix_verifications_status_created", "status", "created_at"),
        Index("ix_verifications_created_at", "created_at"),
        Index("ix_verifications_user_id", "user_id"),
        Index("ix_verifications_email_blind_index", "email_blind_index"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
    )
    # Ciphertext at rest (Fernet) — Text so tokens are never truncated
    original_email: Mapped[str] = mapped_column(Text, nullable=False)
    normalized_email: Mapped[str | None] = mapped_column(Text, nullable=True)
    email_blind_index: Mapped[str | None] = mapped_column(String(64), nullable=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    score: Mapped[float] = mapped_column(Float, nullable=False, default=0)
    risk: Mapped[str] = mapped_column(String(32), nullable=False, default="unknown")
    syntax_valid: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    domain_valid: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    mx_valid: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    disposable: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    role_based: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    smtp_status: Mapped[str] = mapped_column(String(32), nullable=False, default="unknown")
    catch_all: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Encrypted JSON blob stored as text ciphertext
    details: Mapped[str | None] = mapped_column(Text, nullable=True)
    bulk_job_id: Mapped[str | None] = mapped_column(
        String(36),
        ForeignKey("bulk_jobs.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=_utcnow,
        server_default=func.now(),
        nullable=False,
    )

    owner: Mapped[User | None] = relationship("User", back_populates="verifications")
    bulk_job: Mapped[BulkJob | None] = relationship("BulkJob", back_populates="verifications")
