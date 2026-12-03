from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import check_database, database_backend_label, get_db
from app.deps import require_admin
from app.models import AuthSession, BulkJob, User, Verification
from app.schemas import (
    AdminCreateUserRequest,
    AdminOverviewResponse,
    AdminSessionItem,
    AdminSessionsResponse,
    AdminUpdateUserRequest,
    UserPublic,
    UsersListResponse,
)
from app.services.security import hash_password

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


@router.get("/overview", response_model=AdminOverviewResponse)
def admin_overview(
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminOverviewResponse:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    total_users = db.query(func.count(User.id)).scalar() or 0
    active_users = db.query(func.count(User.id)).filter(User.is_active.is_(True)).scalar() or 0
    admin_users = db.query(func.count(User.id)).filter(User.role == "admin").scalar() or 0
    disabled_users = total_users - active_users
    active_sessions = (
        db.query(func.count(AuthSession.id))
        .filter(AuthSession.revoked_at.is_(None), AuthSession.expires_at > now)
        .scalar()
        or 0
    )
    total_verifications = db.query(func.count(Verification.id)).scalar() or 0
    total_bulk_jobs = db.query(func.count(BulkJob.id)).scalar() or 0
    db_probe = check_database()

    return AdminOverviewResponse(
        total_users=total_users,
        active_users=active_users,
        admin_users=admin_users,
        disabled_users=disabled_users,
        active_sessions=active_sessions,
        total_verifications=total_verifications,
        total_bulk_jobs=total_bulk_jobs,
        privacy_admin_can_view_all=settings.privacy_admin_can_view_all,
        database=database_backend_label() if db_probe.get("ok") else "unavailable",
        app_version=settings.app_version,
        environment=settings.app_env,
    )


@router.get("/sessions", response_model=AdminSessionsResponse)
def list_sessions(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    active_only: bool = Query(True),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AdminSessionsResponse:
    now = datetime.now(timezone.utc)
    query = db.query(AuthSession, User).join(User, User.id == AuthSession.user_id)
    if active_only:
        query = query.filter(AuthSession.revoked_at.is_(None), AuthSession.expires_at > now)

    total = query.count()
    rows = (
        query.order_by(AuthSession.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items: list[AdminSessionItem] = []
    for session, user in rows:
        expires = session.expires_at
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        active = session.revoked_at is None and expires > now
        items.append(
            AdminSessionItem(
                id=session.id,
                user_id=user.id,
                user_email=user.email,
                user_role=user.role,
                created_at=session.created_at,
                expires_at=session.expires_at,
                revoked_at=session.revoked_at,
                ip_address=session.ip_address,
                user_agent=session.user_agent,
                is_active=active,
            )
        )
    return AdminSessionsResponse(items=items, total=total)


@router.post("/sessions/{session_id}/revoke", status_code=status.HTTP_204_NO_CONTENT)
def revoke_session(
    session_id: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> None:
    session = db.query(AuthSession).filter(AuthSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.user_id == admin.id:
        # Allow revoking own other sessions, but not the current one via this path
        # (use /auth/logout for current). Still allow revoke of any including own.
        pass
    if session.revoked_at is None:
        session.revoked_at = datetime.now(timezone.utc)
        db.commit()


@router.get("/users", response_model=UsersListResponse)
def list_users(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    _: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UsersListResponse:
    total = db.query(User).count()
    rows = (
        db.query(User)
        .order_by(User.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return UsersListResponse(
        items=[UserPublic.model_validate(u) for u in rows],
        total=total,
    )


@router.post("/users", response_model=UserPublic, status_code=status.HTTP_201_CREATED)
def create_user(
    payload: AdminCreateUserRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserPublic:
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email is already registered")

    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return UserPublic.model_validate(user)


@router.patch("/users/{user_id}", response_model=UserPublic)
def update_user(
    user_id: int,
    payload: AdminUpdateUserRequest,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserPublic:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.id == admin.id and payload.role == "user":
        raise HTTPException(status_code=400, detail="Cannot demote your own admin account")
    if user.id == admin.id and payload.is_active is False:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own account")

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.role is not None:
        user.role = payload.role
    if payload.is_active is not None:
        user.is_active = payload.is_active
    if payload.password is not None:
        user.password_hash = hash_password(payload.password)

    db.commit()
    db.refresh(user)
    return UserPublic.model_validate(user)
