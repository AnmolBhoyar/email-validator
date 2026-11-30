from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Verification
from app.schemas import HistoryItem, HistoryResponse
from app.services.persistence import verification_to_history_item

router = APIRouter(prefix="/api/v1", tags=["history"])


@router.get("/history", response_model=HistoryResponse)
def get_history(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    search: str | None = Query(None),
    status: str | None = Query(None),
    db: Session = Depends(get_db),
) -> HistoryResponse:
    query = db.query(Verification)

    if status:
        query = query.filter(Verification.status == status.lower())

    if search:
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Verification.original_email.ilike(term),
                Verification.normalized_email.ilike(term),
            )
        )

    total = query.with_entities(func.count(Verification.id)).scalar() or 0
    rows = (
        query.order_by(Verification.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )

    items = [HistoryItem(**verification_to_history_item(row)) for row in rows]
    return HistoryResponse(items=items, total=total, page=page, page_size=page_size)
