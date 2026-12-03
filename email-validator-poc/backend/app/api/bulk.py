import csv
import io
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.config import RESULTS_DIR, UPLOAD_DIR, get_settings
from app.database import SessionLocal, get_db
from app.deps import require_end_user, require_service
from app.models import BulkJob, User
from app.schemas import BulkJobCreateResponse, BulkJobStatusResponse
from app.services.credits import cost_for, debit, refund_unknown
from app.services.persistence import save_verification
from app.services.tenancy import assert_owner_or_admin
from app.services.validator import validate_email_address

router = APIRouter(prefix="/api/v1", tags=["bulk"])

SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")


def _sanitize_filename(name: str) -> str:
    base = Path(name or "upload.csv").name
    cleaned = SAFE_FILENAME_RE.sub("_", base).strip("._")
    if not cleaned.lower().endswith(".csv"):
        cleaned = f"{cleaned or 'upload'}.csv"
    return cleaned[:200]


def _parse_emails_from_csv(content: bytes) -> list[str]:
    settings = get_settings()
    max_bytes = settings.bulk_max_file_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File exceeds maximum size of {settings.bulk_max_file_mb} MB",
        )

    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise HTTPException(status_code=400, detail="CSV must be UTF-8 encoded") from exc

    reader = csv.DictReader(io.StringIO(text))
    if not reader.fieldnames:
        raise HTTPException(status_code=400, detail="CSV has no header row")

    field_map = {name.strip().lower(): name for name in reader.fieldnames if name}
    email_col = None
    for candidate in ("email", "e-mail", "email_address", "emailaddress"):
        if candidate in field_map:
            email_col = field_map[candidate]
            break

    if email_col is None:
        # Fallback: single-column CSV without recognizing header as email
        if len(reader.fieldnames) == 1:
            email_col = reader.fieldnames[0]
        else:
            raise HTTPException(
                status_code=400,
                detail="CSV must include an 'email' column",
            )

    emails: list[str] = []
    for row in reader:
        value = (row.get(email_col) or "").strip()
        if value:
            emails.append(value)

    if not emails:
        raise HTTPException(status_code=400, detail="CSV contains no email addresses")

    if len(emails) > settings.bulk_max_rows:
        raise HTTPException(
            status_code=400,
            detail=f"CSV exceeds maximum of {settings.bulk_max_rows} rows",
        )

    return emails


def _process_bulk_job(job_id: str, emails: list[str]) -> None:
    db = SessionLocal()
    try:
        job = db.query(BulkJob).filter(BulkJob.id == job_id).first()
        if not job:
            return

        job.status = "running"
        db.commit()

        owner_segment = f"user_{job.user_id}" if job.user_id is not None else "shared"
        result_dir = RESULTS_DIR / owner_segment
        result_dir.mkdir(parents=True, exist_ok=True)
        result_name = f"{owner_segment}/{job_id}.csv"
        result_path = RESULTS_DIR / owner_segment / f"{job_id}.csv"

        fieldnames = [
            "email",
            "normalized_email",
            "status",
            "score",
            "risk",
            "syntax_valid",
            "domain_valid",
            "mx_valid",
            "disposable",
            "role_based",
            "smtp_status",
            "catch_all",
            "reason",
            "verified_at",
        ]

        with result_path.open("w", encoding="utf-8", newline="") as fh:
            writer = csv.DictWriter(fh, fieldnames=fieldnames)
            writer.writeheader()

            for email in emails:
                result = validate_email_address(email)
                save_verification(
                    db,
                    result,
                    bulk_job_id=job_id,
                    user_id=job.user_id,
                )

                writer.writerow(
                    {
                        "email": result.email,
                        "normalized_email": result.normalized_email or "",
                        "status": result.status,
                        "score": result.score,
                        "risk": result.risk,
                        "syntax_valid": result.syntax_valid,
                        "domain_valid": result.domain_valid,
                        "mx_valid": result.mx_valid,
                        "disposable": result.disposable,
                        "role_based": result.role_based,
                        "smtp_status": result.smtp_status,
                        "catch_all": "" if result.catch_all is None else result.catch_all,
                        "reason": "; ".join(result.score_reasons) if result.score_reasons else "",
                        "verified_at": result.verified_at.isoformat(),
                    }
                )

                job.processed += 1
                if result.status == "valid":
                    job.valid_count += 1
                elif result.status == "invalid":
                    job.invalid_count += 1
                elif result.status == "risky":
                    job.risky_count += 1
                else:
                    job.unknown_count += 1
                db.commit()

        job.status = "completed"
        job.result_filename = result_name
        job.completed_at = datetime.now(timezone.utc)
        db.commit()

        # Fair billing: refund unknown rows after the job finishes
        if job.user_id is not None and job.unknown_count > 0:
            owner = db.query(User).filter(User.id == job.user_id).first()
            if owner:
                refund_amount = cost_for("bulk_row") * job.unknown_count
                refund_unknown(
                    db,
                    owner,
                    refund_amount,
                    reason=f"Refund: {job.unknown_count} unknown bulk row(s)",
                    ref_id=job_id,
                )
    except Exception as exc:  # noqa: BLE001
        try:
            job = db.query(BulkJob).filter(BulkJob.id == job_id).first()
            if job:
                job.status = "failed"
                job.error_message = "Bulk verification failed unexpectedly"
                job.completed_at = datetime.now(timezone.utc)
                db.commit()
        finally:
            # Keep internal details out of API; log-style print for local POC
            print(f"[bulk] job {job_id} failed: {type(exc).__name__}")
    finally:
        db.close()


def _get_owned_job(db: Session, job_id: str, user: User) -> BulkJob:
    job = db.query(BulkJob).filter(BulkJob.id == job_id).first()
    if not job or not assert_owner_or_admin(user, job.user_id):
        raise HTTPException(status_code=404, detail="Bulk job not found")
    return job


@router.post("/bulk", response_model=BulkJobCreateResponse)
async def create_bulk_job(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_service("bulk")),
) -> BulkJobCreateResponse:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only CSV files are accepted")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    emails = _parse_emails_from_csv(content)
    # Deduplicate while preserving first-seen order (commercial list-cleaners do this)
    seen: set[str] = set()
    unique_emails: list[str] = []
    for email in emails:
        key = email.strip().lower()
        if key in seen:
            continue
        seen.add(key)
        unique_emails.append(email.strip())
    duplicates_removed = len(emails) - len(unique_emails)

    job_id = str(uuid.uuid4())
    # Hard-stop: charge all unique rows up front before queueing work
    bulk_cost = cost_for("bulk_row") * len(unique_emails)
    debit(
        db,
        user,
        bulk_cost,
        service_key="bulk",
        reason=f"Bulk verify {len(unique_emails)} email(s)",
        ref_id=job_id,
    )

    safe_name = _sanitize_filename(file.filename)
    # Isolate uploads per user so concurrent accounts never share paths
    user_upload_dir = UPLOAD_DIR / f"user_{user.id}"
    user_upload_dir.mkdir(parents=True, exist_ok=True)
    upload_path = user_upload_dir / f"{job_id}_{safe_name}"
    try:
        upload_path.write_bytes(content)
    except OSError as exc:
        raise HTTPException(status_code=500, detail="Could not store uploaded file") from exc

    job = BulkJob(
        id=job_id,
        user_id=user.id,
        filename=safe_name,
        total=len(unique_emails),
        processed=0,
        status="pending",
    )
    db.add(job)
    db.commit()

    background_tasks.add_task(_process_bulk_job, job_id, unique_emails)

    return BulkJobCreateResponse(
        job_id=job_id,
        status="pending",
        # `total` must match the queued/deduped job size used for progress.
        total=len(unique_emails),
        unique_total=len(unique_emails),
        duplicates_removed=duplicates_removed,
        message=(
            f"Bulk job created with {len(unique_emails)} unique email(s)"
            + (f" ({duplicates_removed} duplicate(s) removed)" if duplicates_removed else "")
        ),
    )


@router.get("/bulk/{job_id}", response_model=BulkJobStatusResponse)
def get_bulk_job(
    job_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_end_user),
) -> BulkJobStatusResponse:
    job = _get_owned_job(db, job_id, user)

    progress = round((job.processed / job.total) * 100, 1) if job.total else 0.0
    return BulkJobStatusResponse(
        job_id=job.id,
        filename=job.filename,
        status=job.status,
        total=job.total,
        processed=job.processed,
        valid_count=job.valid_count,
        invalid_count=job.invalid_count,
        risky_count=job.risky_count,
        unknown_count=job.unknown_count,
        progress_percent=progress,
        error_message=job.error_message,
        created_at=job.created_at,
        completed_at=job.completed_at,
        download_ready=job.status == "completed" and bool(job.result_filename),
    )


@router.get("/bulk/{job_id}/download")
def download_bulk_results(
    job_id: str,
    db: Session = Depends(get_db),
    user: User = Depends(require_end_user),
) -> FileResponse:
    job = _get_owned_job(db, job_id, user)
    if job.status != "completed" or not job.result_filename:
        raise HTTPException(status_code=400, detail="Results are not ready for download")

    # Prevent path traversal — keep files under RESULTS_DIR only
    rel = Path(job.result_filename)
    if rel.is_absolute() or ".." in rel.parts:
        raise HTTPException(status_code=404, detail="Result file not found")
    path = (RESULTS_DIR / rel).resolve()
    if not path.exists() or not path.is_relative_to(RESULTS_DIR.resolve()):
        raise HTTPException(status_code=404, detail="Result file not found")

    download_name = f"validated_{Path(job.filename).stem}.csv"
    return FileResponse(
        path=path,
        media_type="text/csv",
        filename=download_name,
    )
