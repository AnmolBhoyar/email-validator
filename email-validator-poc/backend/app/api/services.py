from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_service
from app.models import User
from app.schemas import (
    CatchAllCheck,
    CheckStatus,
    DisposableCheck,
    MxCheck,
    RoleBasedCheck,
    SmtpCheck,
    VerificationChecks,
    VerificationGate,
    VerifyResponse,
)
from app.services.credits import cost_for, debit, refund_unknown
from app.services.activity import resolve_activity
from app.services.deliverability import (
    check_blacklists,
    check_dmarc,
    check_email_auth,
    find_email_candidates,
)
from app.services.persistence import save_verification
from app.services.validator import validate_email_address

router = APIRouter(prefix="/api/v1/services", tags=["services"])


class DomainRequest(BaseModel):
    domain: str = Field(..., min_length=1, max_length=253)


class TargetRequest(BaseModel):
    target: str = Field(..., min_length=1, max_length=253)


class FinderRequest(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=80)
    last_name: str = Field(..., min_length=1, max_length=80)
    domain: str = Field(..., min_length=1, max_length=253)


class ActivityRequest(BaseModel):
    email: str = Field(..., min_length=1, max_length=320)


class ScoringRequest(BaseModel):
    email: str = Field(..., min_length=1, max_length=320)


@router.post("/scoring", response_model=VerifyResponse)
def email_scoring(
    payload: ScoringRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_service("scoring")),
) -> VerifyResponse:
    email = (payload.email or "").strip()
    if not email:
        raise HTTPException(status_code=400, detail="Email address is required")

    cost = cost_for("scoring")
    debit(db, user, cost, service_key="scoring", reason="Email scoring")

    result = validate_email_address(email)
    save_verification(db, result, user_id=user.id)

    if result.status == "unknown":
        refund_unknown(
            db,
            user,
            cost,
            reason="Refund: unknown scoring result",
            ref_id=result.normalized_email or result.email,
        )

    checks = result.checks
    return VerifyResponse(
        email=result.email,
        normalized_email=result.normalized_email,
        status=result.status,  # type: ignore[arg-type]
        sub_status=result.sub_status,
        score=result.score,
        risk=result.risk,  # type: ignore[arg-type]
        send_recommendation=result.send_recommendation,  # type: ignore[arg-type]
        free_email=result.free_email,
        did_you_mean=result.did_you_mean,
        account=result.account,
        domain=result.domain,
        domain_age_days=result.domain_age_days,
        smtp_provider=result.smtp_provider,
        mx_found=result.mx_found,
        mx_record=result.mx_record,
        firstname=result.firstname,
        lastname=result.lastname,
        checks=VerificationChecks(
            syntax=CheckStatus(**checks["syntax"]),
            domain=CheckStatus(**checks["domain"]),
            mx=MxCheck(**checks["mx"]),
            disposable=DisposableCheck(**checks["disposable"]),
            role_based=RoleBasedCheck(**checks["role_based"]),
            smtp=SmtpCheck(**checks["smtp"]),
            catch_all=CatchAllCheck(**checks["catch_all"]),
        ),
        score_reasons=result.score_reasons,
        verification_gates=[VerificationGate(**g) for g in result.verification_gates],
        verified_at=result.verified_at,
    )


@router.post("/server-test")
def server_test(
    payload: DomainRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_service("server_test")),
):
    debit(
        db,
        user,
        cost_for("server_test"),
        service_key="server_test",
        reason="Email server test",
    )
    result = check_email_auth(payload.domain)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid domain"))
    return result


@router.post("/dmarc")
def dmarc_monitor(
    payload: DomainRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_service("dmarc")),
):
    debit(db, user, cost_for("dmarc"), service_key="dmarc", reason="DMARC check")
    result = check_dmarc(payload.domain)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid domain"))
    return result


@router.post("/blacklist")
def blacklist_monitor(
    payload: TargetRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_service("blacklist")),
):
    debit(
        db,
        user,
        cost_for("blacklist"),
        service_key="blacklist",
        reason="Blacklist check",
    )
    result = check_blacklists(payload.target)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid target"))
    return result


@router.post("/finder")
def email_finder(
    payload: FinderRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_service("finder")),
):
    debit(db, user, cost_for("finder"), service_key="finder", reason="Email finder")
    result = find_email_candidates(payload.first_name, payload.last_name, payload.domain)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid input"))
    return result


@router.post("/activity")
def email_activity(
    payload: ActivityRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_service("activity")),
):
    debit(db, user, cost_for("activity"), service_key="activity", reason="Email activity")
    return resolve_activity(db, payload.email)
