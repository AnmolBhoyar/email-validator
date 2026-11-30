import random
import smtplib
import socket
import string
from dataclasses import dataclass

from app.config import get_settings
from app.services.provider_policy import (
    classify_smtp_reject_text,
    is_major_mailbox_provider,
)


@dataclass
class SmtpResult:
    status: str  # accepted | rejected | unknown | blocked | timeout | skipped
    reason: str | None
    confident: bool = False  # True only when reject/accept is trusted for scoring


# Simple in-memory cache for POC: email -> result
_smtp_cache: dict[str, SmtpResult] = {}


def clear_smtp_cache() -> None:
    _smtp_cache.clear()


def probe_mailbox(email: str, mx_hosts: list[dict]) -> SmtpResult:
    settings = get_settings()
    if not settings.smtp_check_enabled:
        return SmtpResult(
            status="skipped",
            reason="SMTP checks disabled by configuration",
            confident=False,
        )

    if not mx_hosts:
        return SmtpResult(
            status="unknown",
            reason="No MX hosts available for SMTP probe",
            confident=False,
        )

    domain = ""
    if "@" in email:
        domain = email.rsplit("@", 1)[-1].strip().lower()

    # Gmail/Outlook/Yahoo/etc. reject probes from most laptop IPs.
    # Skipping avoids false Invalid scores while staying honest.
    if is_major_mailbox_provider(domain):
        return SmtpResult(
            status="unknown",
            reason=(
                f"{domain} is a major mailbox provider that typically blocks or "
                "rejects SMTP recipient probes from unknown networks. "
                "Mailbox existence cannot be confirmed locally — syntax/DNS/MX "
                "passed, but this is not proof the inbox exists."
            ),
            confident=False,
        )

    cache_key = email.lower()
    if cache_key in _smtp_cache:
        return _smtp_cache[cache_key]

    timeout = settings.smtp_timeout_seconds
    attempts = 0
    last_reason = "SMTP probe could not be completed"
    last_status = "unknown"
    last_confident = False

    for mx in mx_hosts:
        if attempts >= settings.smtp_max_mx_attempts:
            break
        host = mx.get("host")
        if not host:
            continue
        attempts += 1
        result = _probe_host(host, email, timeout)
        if result.status in {"accepted", "rejected"}:
            _smtp_cache[cache_key] = result
            return result
        last_status = result.status
        last_reason = result.reason or last_reason
        last_confident = result.confident
        if result.status == "blocked":
            _smtp_cache[cache_key] = result
            return result

    final = SmtpResult(status=last_status, reason=last_reason, confident=last_confident)
    _smtp_cache[cache_key] = final
    return final


def _probe_host(host: str, email: str, timeout: int) -> SmtpResult:
    server: smtplib.SMTP | None = None
    try:
        server = smtplib.SMTP(timeout=timeout)
        server.connect(host, 25)
        server.ehlo_or_helo_if_needed()
        # Avoid .local MAIL FROM — many servers reject it as invalid.
        code, mail_msg = server.mail("verify@example.com")
        if code >= 400:
            text = mail_msg.decode(errors="ignore") if isinstance(mail_msg, bytes) else str(mail_msg)
            return SmtpResult(
                status="unknown",
                reason=f"SMTP MAIL FROM rejected by {host} (code {code}): {text[:100]}",
                confident=False,
            )

        code, message = server.rcpt(email)
        text = message.decode(errors="ignore") if isinstance(message, bytes) else str(message)

        if 200 <= code < 300:
            return SmtpResult(
                status="accepted",
                reason=f"SMTP recipient accepted by {host}",
                confident=True,
            )

        if code in {550, 551, 552, 553, 554} or code >= 500:
            kind = classify_smtp_reject_text(text)
            if kind == "mailbox_unknown":
                return SmtpResult(
                    status="rejected",
                    reason=(
                        f"SMTP indicates mailbox unknown at {host} "
                        f"(code {code}): {text[:120]}"
                    ),
                    confident=True,
                )
            if kind == "policy":
                return SmtpResult(
                    status="unknown",
                    reason=(
                        f"SMTP policy/anti-abuse response from {host} "
                        f"(code {code}) — not treated as mailbox proof: {text[:120]}"
                    ),
                    confident=False,
                )
            # Ambiguous 5xx from unknown providers: treat as unknown, not hard Invalid
            return SmtpResult(
                status="unknown",
                reason=(
                    f"Ambiguous SMTP reject from {host} (code {code}). "
                    f"Cannot confidently say the mailbox is invalid: {text[:120]}"
                ),
                confident=False,
            )

        if 400 <= code < 500:
            return SmtpResult(
                status="unknown",
                reason=f"Temporary SMTP response from {host} (code {code}): {text[:120]}",
                confident=False,
            )

        return SmtpResult(
            status="unknown",
            reason=f"Inconclusive SMTP response from {host} (code {code})",
            confident=False,
        )
    except socket.timeout:
        return SmtpResult(
            status="timeout",
            reason=f"SMTP connection to {host} timed out",
            confident=False,
        )
    except (ConnectionRefusedError, TimeoutError):
        return SmtpResult(
            status="blocked",
            reason=f"SMTP connection to {host}:25 refused or timed out (port may be blocked)",
            confident=False,
        )
    except OSError as exc:
        err = str(exc).lower()
        if "10060" in err or "10061" in err or "timed out" in err or "refused" in err:
            return SmtpResult(
                status="blocked",
                reason="Outbound SMTP (port 25) appears blocked on this network",
                confident=False,
            )
        return SmtpResult(
            status="unknown",
            reason=f"SMTP network error contacting {host}",
            confident=False,
        )
    except smtplib.SMTPServerDisconnected:
        return SmtpResult(
            status="unknown",
            reason=f"SMTP server {host} disconnected unexpectedly",
            confident=False,
        )
    except smtplib.SMTPResponseException as exc:
        text = str(exc.smtp_error)
        kind = classify_smtp_reject_text(text)
        if exc.smtp_code >= 500 and kind == "mailbox_unknown":
            return SmtpResult(
                status="rejected",
                reason=f"SMTP error from {host} (code {exc.smtp_code})",
                confident=True,
            )
        return SmtpResult(
            status="unknown",
            reason=f"SMTP response exception from {host} (code {exc.smtp_code})",
            confident=False,
        )
    except Exception:  # noqa: BLE001
        return SmtpResult(
            status="unknown",
            reason=f"SMTP probe to {host} failed unexpectedly",
            confident=False,
        )
    finally:
        if server is not None:
            try:
                server.quit()
            except Exception:  # noqa: BLE001
                try:
                    server.close()
                except Exception:  # noqa: BLE001
                    pass


def generate_unlikely_local_part() -> str:
    suffix = "".join(random.choices(string.ascii_lowercase + string.digits, k=16))
    return f"no-mailbox-{suffix}-poc"
