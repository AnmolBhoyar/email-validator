import json
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import Verification
from app.services.validator import ValidationResult


def save_verification(
    db: Session,
    result: ValidationResult,
    *,
    bulk_job_id: str | None = None,
) -> Verification:
    row = Verification(
        original_email=result.email,
        normalized_email=result.normalized_email,
        status=result.status,
        score=result.score,
        risk=result.risk,
        syntax_valid=result.syntax_valid,
        domain_valid=result.domain_valid,
        mx_valid=result.mx_valid,
        disposable=result.disposable,
        role_based=result.role_based,
        smtp_status=result.smtp_status,
        catch_all=result.catch_all,
        reason=result.reason,
        details=json.dumps(
            {
                "checks": result.checks,
                "score_reasons": result.score_reasons,
                "sub_status": result.sub_status,
                "send_recommendation": result.send_recommendation,
                "free_email": result.free_email,
                "did_you_mean": result.did_you_mean,
                "account": result.account,
                "domain": result.domain,
                "domain_age_days": result.domain_age_days,
                "smtp_provider": result.smtp_provider,
                "mx_found": result.mx_found,
                "mx_record": result.mx_record,
                "firstname": result.firstname,
                "lastname": result.lastname,
                "verification_gates": result.verification_gates,
            }
        ),
        bulk_job_id=bulk_job_id,
        created_at=result.verified_at or datetime.now(timezone.utc),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def verification_to_history_item(row: Verification) -> dict:
    return {
        "id": row.id,
        "email": row.original_email,
        "normalized_email": row.normalized_email,
        "status": row.status,
        "score": row.score,
        "risk": row.risk,
        "syntax_valid": row.syntax_valid,
        "domain_valid": row.domain_valid,
        "mx_valid": row.mx_valid,
        "disposable": row.disposable,
        "role_based": row.role_based,
        "smtp_status": row.smtp_status,
        "catch_all": row.catch_all,
        "reason": row.reason,
        "created_at": row.created_at,
    }
