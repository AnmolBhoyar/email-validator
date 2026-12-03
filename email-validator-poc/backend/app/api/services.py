from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.deps import get_current_user
from app.models import User
from app.services.deliverability import (
    check_blacklists,
    check_dmarc,
    check_email_auth,
    estimate_activity_from_validation,
    find_email_candidates,
)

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


@router.post("/server-test")
def server_test(payload: DomainRequest, _: User = Depends(get_current_user)):
    result = check_email_auth(payload.domain)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid domain"))
    return result


@router.post("/dmarc")
def dmarc_monitor(payload: DomainRequest, _: User = Depends(get_current_user)):
    result = check_dmarc(payload.domain)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid domain"))
    return result


@router.post("/blacklist")
def blacklist_monitor(payload: TargetRequest, _: User = Depends(get_current_user)):
    result = check_blacklists(payload.target)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid target"))
    return result


@router.post("/finder")
def email_finder(payload: FinderRequest, _: User = Depends(get_current_user)):
    result = find_email_candidates(payload.first_name, payload.last_name, payload.domain)
    if not result.get("ok"):
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid input"))
    return result


@router.post("/activity")
def email_activity(payload: ActivityRequest, _: User = Depends(get_current_user)):
    return estimate_activity_from_validation(payload.email)
