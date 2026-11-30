from dataclasses import dataclass

from app.config import get_settings
from app.services.provider_policy import is_major_mailbox_provider
from app.services.smtp_check import generate_unlikely_local_part, probe_mailbox


@dataclass
class CatchAllResult:
    value: bool | None  # True / False / None (unknown)
    reason: str | None


def check_catch_all(domain: str, mx_hosts: list[dict], smtp_status: str) -> CatchAllResult:
    settings = get_settings()
    if not settings.smtp_check_enabled:
        return CatchAllResult(
            value=None,
            reason="Catch-all check skipped because SMTP checks are disabled",
        )

    if is_major_mailbox_provider(domain):
        return CatchAllResult(
            value=None,
            reason="Catch-all check skipped for major mailbox providers (SMTP probing unreliable)",
        )

    if not mx_hosts:
        return CatchAllResult(value=None, reason="No MX hosts available for catch-all probe")

    # Only attempt when SMTP probing produced a meaningful accepted/rejected signal
    # (or when we at least connected successfully enough to get those codes).
    if smtp_status in {"blocked", "timeout", "skipped"}:
        return CatchAllResult(
            value=None,
            reason="Catch-all check skipped because SMTP probing was not possible",
        )

    if smtp_status == "unknown":
        return CatchAllResult(
            value=None,
            reason="Catch-all check skipped because SMTP probing was inconclusive",
        )

    unlikely = f"{generate_unlikely_local_part()}@{domain}"
    result = probe_mailbox(unlikely, mx_hosts)

    if result.status == "accepted":
        return CatchAllResult(
            value=True,
            reason="Domain accepted a deliberately unlikely recipient (possible catch-all)",
        )
    if result.status == "rejected":
        return CatchAllResult(
            value=False,
            reason="Domain rejected an unlikely recipient (not behaving as catch-all)",
        )
    return CatchAllResult(
        value=None,
        reason=f"Catch-all probe inconclusive: {result.reason or result.status}",
    )
