from fastapi import APIRouter, Depends, HTTPException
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
    VerifyRequest,
    VerifyResponse,
)
from app.services.credits import cost_for, debit, refund_unknown
from app.services.persistence import save_verification
from app.services.validator import validate_email_address

router = APIRouter(prefix="/api/v1", tags=["verify"])


@router.post("/verify", response_model=VerifyResponse)
def verify_email(
    payload: VerifyRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_service("verify")),
) -> VerifyResponse:
    email = (payload.email or "").strip()
    if not email:
        raise HTTPException(status_code=400, detail="Email address is required")

    cost = cost_for("verify")
    debit(db, user, cost, service_key="verify", reason="Single email verify")

    result = validate_email_address(email)
    save_verification(db, result, user_id=user.id)

    # Fair billing: inconclusive results are free
    if result.status == "unknown":
        refund_unknown(
            db,
            user,
            cost,
            reason="Refund: unknown verify result",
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
