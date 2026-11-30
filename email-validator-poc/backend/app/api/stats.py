from collections import defaultdict
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Verification
from app.schemas import HistoryItem, StatsResponse
from app.services.persistence import verification_to_history_item

router = APIRouter(prefix="/api/v1", tags=["stats"])


@router.get("/stats", response_model=StatsResponse)
def get_stats(db: Session = Depends(get_db)) -> StatsResponse:
    total = db.query(func.count(Verification.id)).scalar() or 0

    def count_status(status: str) -> int:
        return (
            db.query(func.count(Verification.id))
            .filter(Verification.status == status)
            .scalar()
            or 0
        )

    valid_count = count_status("valid")
    invalid_count = count_status("invalid")
    risky_count = count_status("risky")
    unknown_count = count_status("unknown")

    def pct(n: int) -> float:
        return round((n / total) * 100, 1) if total else 0.0

    # NeverBounce-style list health estimate (0-100)
    if total == 0:
        list_health_score = 0.0
        list_health_label = "no_data"
    else:
        list_health_score = round(
            (valid_count * 100 + risky_count * 55 + unknown_count * 40 + invalid_count * 0) / total,
            1,
        )
        if list_health_score >= 85:
            list_health_label = "excellent"
        elif list_health_score >= 70:
            list_health_label = "good"
        elif list_health_score >= 50:
            list_health_label = "fair"
        else:
            list_health_label = "needs_cleaning"

    recent_rows = (
        db.query(Verification)
        .order_by(Verification.created_at.desc())
        .limit(10)
        .all()
    )
    recent = [HistoryItem(**verification_to_history_item(row)) for row in recent_rows]

    # Activity for last 14 days
    since = datetime.now(timezone.utc) - timedelta(days=13)
    activity_rows = (
        db.query(Verification)
        .filter(Verification.created_at >= since)
        .order_by(Verification.created_at.asc())
        .all()
    )
    buckets: dict[str, dict[str, int]] = defaultdict(
        lambda: {"valid": 0, "invalid": 0, "risky": 0, "unknown": 0, "total": 0}
    )
    for row in activity_rows:
        day = row.created_at.astimezone(timezone.utc).strftime("%Y-%m-%d")
        buckets[day][row.status] = buckets[day].get(row.status, 0) + 1
        buckets[day]["total"] += 1

    activity = []
    for i in range(14):
        day = (since + timedelta(days=i)).strftime("%Y-%m-%d")
        data = buckets.get(day, {"valid": 0, "invalid": 0, "risky": 0, "unknown": 0, "total": 0})
        activity.append({"date": day, **data})

    return StatsResponse(
        total_verified=total,
        valid_count=valid_count,
        invalid_count=invalid_count,
        risky_count=risky_count,
        unknown_count=unknown_count,
        valid_percent=pct(valid_count),
        invalid_percent=pct(invalid_count),
        risky_percent=pct(risky_count),
        unknown_percent=pct(unknown_count),
        list_health_score=list_health_score,
        list_health_label=list_health_label,
        recent=recent,
        activity=activity,
    )
