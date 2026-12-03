from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.deps import get_current_user
from app.models import AuthSession, User
from app.schemas import LoginRequest, RegisterRequest, TokenResponse, UserPublic
from app.services.account_validation import (
    assert_unique_email,
    assert_unique_username,
)
from app.services.credits import ensure_wallet_for_new_user
from app.services.security import (
    create_access_token,
    hash_password,
    new_session_ids,
    verify_password,
)
from app.services.users_public import user_to_public

router = APIRouter(prefix="/api/v1/auth", tags=["auth"])


def _client_meta(request: Request) -> tuple[str | None, str | None]:
    forwarded = request.headers.get("x-forwarded-for")
    ip = forwarded.split(",")[0].strip() if forwarded else (request.client.host if request.client else None)
    ua = (request.headers.get("user-agent") or "")[:255] or None
    return ip, ua


def _issue_session(db: Session, user: User, request: Request) -> TokenResponse:
    settings = get_settings()
    session_id, jti = new_session_ids()
    now = datetime.now(timezone.utc)
    expires = now + timedelta(minutes=settings.jwt_expire_minutes)
    ip, ua = _client_meta(request)

    session = AuthSession(
        id=session_id,
        user_id=user.id,
        jti=jti,
        created_at=now,
        expires_at=expires,
        ip_address=ip,
        user_agent=ua,
    )
    db.add(session)
    db.commit()

    token = create_access_token(
        user_id=user.id,
        email=user.email,
        role=user.role,
        session_id=session_id,
        jti=jti,
    )
    return TokenResponse(
        access_token=token,
        user=user_to_public(user),
        session_id=session_id,
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> TokenResponse:
    email = payload.email  # already normalized by schema validator
    username = payload.username
    full_name = payload.full_name
    assert_unique_email(db, email)
    assert_unique_username(db, username)

    user = User(
        email=email,
        username=username,
        full_name=full_name,
        password_hash=hash_password(payload.password),
        role="user",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    ensure_wallet_for_new_user(db, user, is_seed_admin=False)
    return _issue_session(db, user, request)


@router.post("/login", response_model=TokenResponse)
def login(
    payload: LoginRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> TokenResponse:
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is disabled")
    return _issue_session(db, user, request)


@router.get("/me", response_model=UserPublic)
def me(user: User = Depends(get_current_user)) -> UserPublic:
    return user_to_public(user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    request: Request,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    session_id = getattr(request.state, "auth_session_id", None)
    if not session_id:
        return
    session = (
        db.query(AuthSession)
        .filter(AuthSession.id == session_id, AuthSession.user_id == user.id)
        .first()
    )
    if session and session.revoked_at is None:
        session.revoked_at = datetime.now(timezone.utc)
        db.commit()


@router.post("/logout-all", status_code=status.HTTP_204_NO_CONTENT)
def logout_all(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    now = datetime.now(timezone.utc)
    sessions = (
        db.query(AuthSession)
        .filter(AuthSession.user_id == user.id, AuthSession.revoked_at.is_(None))
        .all()
    )
    for session in sessions:
        session.revoked_at = now
    db.commit()
