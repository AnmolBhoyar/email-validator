from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any

from app.services.catchall_check import check_catch_all
from app.services.disposable_check import is_disposable_domain
from app.services.dns_check import check_dns_mx
from app.services.enrichment import build_enrichment
from app.services.role_check import check_role_based
from app.services.scoring import compute_score
from app.services.smtp_check import probe_mailbox
from app.services.syntax_check import check_syntax


@dataclass
class ValidationResult:
    email: str
    normalized_email: str | None
    status: str
    score: float
    risk: str
    checks: dict[str, Any]
    score_reasons: list[str]
    verified_at: datetime
    syntax_valid: bool
    domain_valid: bool
    mx_valid: bool
    disposable: bool
    role_based: bool
    smtp_status: str
    catch_all: bool | None
    reason: str | None
    send_recommendation: str = "caution"
    sub_status: str | None = None
    free_email: bool = False
    did_you_mean: str | None = None
    account: str | None = None
    domain: str | None = None
    domain_age_days: int | None = None
    smtp_provider: str | None = None
    mx_found: bool = False
    mx_record: str | None = None
    firstname: str | None = None
    lastname: str | None = None
    verification_gates: list[dict[str, Any]] = field(default_factory=list)


def _empty_enrichment() -> dict[str, Any]:
    return {
        "sub_status": "failed_syntax_check",
        "free_email": False,
        "did_you_mean": None,
        "account": None,
        "domain": None,
        "domain_age_days": None,
        "smtp_provider": None,
        "mx_found": False,
        "mx_record": None,
        "firstname": None,
        "lastname": None,
    }


def _build_gates(
    *,
    syntax_ok: bool,
    domain_ok: bool,
    mx_ok: bool,
    disposable: bool,
    role_based: bool,
    smtp_status: str,
    smtp_confident: bool,
    catch_all: bool | None,
) -> list[dict[str, Any]]:
    """Explain what industry validators typically require for a 'good' address."""
    mailbox_pass = smtp_status == "accepted" or (
        smtp_status in {"unknown", "blocked", "timeout", "skipped"} and syntax_ok and domain_ok and mx_ok
    )
    return [
        {
            "id": "syntax",
            "label": "Valid email syntax",
            "required": True,
            "passed": syntax_ok,
            "detail": "RFC-compliant local-part and domain",
        },
        {
            "id": "domain",
            "label": "Domain resolves",
            "required": True,
            "passed": domain_ok,
            "detail": "Domain exists in DNS",
        },
        {
            "id": "mx",
            "label": "Mail exchange (MX) present",
            "required": True,
            "passed": mx_ok,
            "detail": "Domain can receive mail",
        },
        {
            "id": "not_disposable",
            "label": "Not a disposable domain",
            "required": False,
            "passed": not disposable,
            "detail": "Temporary inbox providers are high risk",
        },
        {
            "id": "not_role",
            "label": "Not a role account",
            "required": False,
            "passed": not role_based,
            "detail": "Role inboxes (info@, support@) are often shared",
        },
        {
            "id": "not_catchall",
            "label": "Not an accept-all domain",
            "required": False,
            "passed": catch_all is not True,
            "detail": "Catch-all domains accept any local-part",
        },
        {
            "id": "mailbox",
            "label": "Mailbox probe",
            "required": False,
            "passed": mailbox_pass and not (smtp_status == "rejected" and smtp_confident),
            "detail": (
                "SMTP accept is supporting evidence; major providers often block probes "
                "so unknown/blocked is not an automatic fail"
            ),
        },
    ]


def _with_enrichment(result: ValidationResult, enrichment: dict[str, Any]) -> ValidationResult:
    result.sub_status = enrichment.get("sub_status")
    result.free_email = bool(enrichment.get("free_email"))
    result.did_you_mean = enrichment.get("did_you_mean")
    result.account = enrichment.get("account")
    result.domain = enrichment.get("domain")
    result.domain_age_days = enrichment.get("domain_age_days")
    result.smtp_provider = enrichment.get("smtp_provider")
    result.mx_found = bool(enrichment.get("mx_found"))
    result.mx_record = enrichment.get("mx_record")
    result.firstname = enrichment.get("firstname")
    result.lastname = enrichment.get("lastname")
    return result


def validate_email_address(raw_email: str, *, include_domain_age: bool = True) -> ValidationResult:
    original = (raw_email or "").strip()
    verified_at = datetime.now(timezone.utc)

    syntax = check_syntax(original)
    if not syntax.passed:
        score = compute_score(
            syntax_ok=False,
            domain_ok=False,
            mx_ok=False,
            disposable=False,
            role_based=False,
            smtp_status="skipped",
            catch_all=None,
        )
        checks = {
            "syntax": {"status": "fail", "reason": syntax.reason},
            "domain": {"status": "skipped", "reason": "Skipped due to invalid syntax"},
            "mx": {"status": "skipped", "hosts": [], "reason": "Skipped due to invalid syntax"},
            "disposable": {"value": False},
            "role_based": {"value": False, "prefix": None},
            "smtp": {"status": "skipped", "reason": "Skipped due to invalid syntax"},
            "catch_all": {"value": None, "reason": "Skipped due to invalid syntax"},
        }
        enrichment = _empty_enrichment()
        if "@" in original:
            maybe_local, maybe_domain = original.split("@", 1)
            enrichment["account"] = maybe_local or None
            enrichment["domain"] = maybe_domain or None
        gates = _build_gates(
            syntax_ok=False,
            domain_ok=False,
            mx_ok=False,
            disposable=False,
            role_based=False,
            smtp_status="skipped",
            smtp_confident=False,
            catch_all=None,
        )
        result = ValidationResult(
            email=original,
            normalized_email=None,
            status=score.status,
            score=score.score,
            risk=score.risk,
            checks=checks,
            score_reasons=score.reasons,
            verified_at=verified_at,
            syntax_valid=False,
            domain_valid=False,
            mx_valid=False,
            disposable=False,
            role_based=False,
            smtp_status="skipped",
            catch_all=None,
            reason=syntax.reason,
            send_recommendation=score.send_recommendation,
            verification_gates=gates,
        )
        return _with_enrichment(result, enrichment)

    domain = syntax.domain or ""
    dns = check_dns_mx(domain)
    disposable = is_disposable_domain(domain)
    role = check_role_based(syntax.local_part)

    dns_ambiguous = bool(
        dns.domain_reason
        and (
            "timed out" in (dns.domain_reason or "").lower()
            or "inconclusive" in (dns.domain_reason or "").lower()
            or "failed" in (dns.domain_reason or "").lower()
        )
        and "NXDOMAIN" not in (dns.domain_reason or "")
    )

    smtp_status = "skipped"
    smtp_reason = "SMTP check not attempted"
    smtp_confident = False
    catch_all_value: bool | None = None
    catch_all_reason = "Catch-all check not attempted"

    if dns.mx_ok and dns.hosts:
        smtp = probe_mailbox(syntax.normalized_email or original, dns.hosts)
        smtp_status = smtp.status
        smtp_reason = smtp.reason
        smtp_confident = bool(smtp.confident)
        catch_all = check_catch_all(domain, dns.hosts, smtp_status)
        catch_all_value = catch_all.value
        catch_all_reason = catch_all.reason
    elif not dns.domain_ok:
        smtp_status = "skipped"
        smtp_reason = "Skipped because domain/DNS check failed"
        catch_all_reason = "Skipped because domain/DNS check failed"
    else:
        smtp_status = "skipped"
        smtp_reason = "Skipped because no usable MX hosts"
        catch_all_reason = "Skipped because no usable MX hosts"

    score = compute_score(
        syntax_ok=True,
        domain_ok=dns.domain_ok,
        mx_ok=dns.mx_ok,
        disposable=disposable,
        role_based=role.is_role_based,
        smtp_status=smtp_status,
        catch_all=catch_all_value,
        dns_ambiguous=dns_ambiguous,
        smtp_confident=smtp_confident,
    )

    enrichment = build_enrichment(
        local_part=syntax.local_part,
        domain=domain,
        mx_hosts=dns.hosts,
        syntax_ok=True,
        domain_ok=dns.domain_ok,
        mx_ok=dns.mx_ok,
        disposable=disposable,
        role_based=role.is_role_based,
        smtp_status=smtp_status,
        smtp_confident=smtp_confident,
        catch_all=catch_all_value,
        dns_ambiguous=dns_ambiguous,
        include_domain_age=include_domain_age,
    )

    # Prefer possible_typo sub_status only when domain looks broken or suggested
    if enrichment.get("did_you_mean") and dns.domain_ok and dns.mx_ok:
        # keep did_you_mean for soft hint but don't override stronger sub_status
        pass

    checks = {
        "syntax": {"status": "pass", "reason": None},
        "domain": {
            "status": "pass" if dns.domain_ok else "fail",
            "reason": dns.domain_reason,
        },
        "mx": {
            "status": "pass" if dns.mx_ok else "fail",
            "hosts": dns.hosts,
            "reason": dns.mx_reason,
        },
        "disposable": {"value": disposable},
        "role_based": {"value": role.is_role_based, "prefix": role.prefix},
        "smtp": {"status": smtp_status, "reason": smtp_reason},
        "catch_all": {"value": catch_all_value, "reason": catch_all_reason},
        "free_email": {"value": enrichment["free_email"]},
    }

    gates = _build_gates(
        syntax_ok=True,
        domain_ok=dns.domain_ok,
        mx_ok=dns.mx_ok,
        disposable=disposable,
        role_based=role.is_role_based,
        smtp_status=smtp_status,
        smtp_confident=smtp_confident,
        catch_all=catch_all_value,
    )

    primary_reason = score.reasons[0] if score.reasons else None
    result = ValidationResult(
        email=original,
        normalized_email=syntax.normalized_email,
        status=score.status,
        score=score.score,
        risk=score.risk,
        checks=checks,
        score_reasons=score.reasons,
        verified_at=verified_at,
        syntax_valid=True,
        domain_valid=dns.domain_ok,
        mx_valid=dns.mx_ok,
        disposable=disposable,
        role_based=role.is_role_based,
        smtp_status=smtp_status,
        catch_all=catch_all_value,
        reason=primary_reason,
        send_recommendation=score.send_recommendation,
        verification_gates=gates,
    )
    return _with_enrichment(result, enrichment)
