from dataclasses import dataclass


@dataclass
class ScoreResult:
    score: float
    status: str  # valid | invalid | risky | unknown
    risk: str  # low | medium | high | unknown
    reasons: list[str]
    send_recommendation: str = "caution"  # safe_to_send | do_not_send | caution


def compute_score(
    *,
    syntax_ok: bool,
    domain_ok: bool,
    mx_ok: bool,
    disposable: bool,
    role_based: bool,
    smtp_status: str,
    catch_all: bool | None,
    dns_ambiguous: bool = False,
    smtp_confident: bool = False,
) -> ScoreResult:
    """Deterministic, explainable scoring for the POC.

    SMTP reject only drives hard Invalid when smtp_confident=True
    (clear mailbox-unknown signal). Ambiguous/provider policy rejects
    must not tank Gmail/Outlook-style addresses.
    """
    reasons: list[str] = []

    if not syntax_ok:
        return ScoreResult(
            score=0,
            status="invalid",
            risk="high",
            reasons=["Invalid email syntax (-100)"],
            send_recommendation="do_not_send",
        )

    if not domain_ok and not dns_ambiguous:
        return ScoreResult(
            score=0,
            status="invalid",
            risk="high",
            reasons=["Domain/DNS check failed (-100)"],
            send_recommendation="do_not_send",
        )

    score = 100.0

    if dns_ambiguous and not domain_ok:
        score -= 25
        reasons.append("DNS lookup inconclusive (-25)")

    if not mx_ok:
        if dns_ambiguous:
            score -= 20
            reasons.append("MX records could not be confirmed (-20)")
        else:
            score -= 50
            reasons.append("No usable MX records (-50)")

    if disposable:
        score -= 35
        reasons.append("Disposable/temporary email domain (-35)")

    if role_based:
        score -= 10
        reasons.append("Role-based address prefix (-10)")

    confident_reject = smtp_status == "rejected" and smtp_confident

    if confident_reject:
        score -= 45
        reasons.append("SMTP confidently indicated mailbox unknown (-45)")
    elif smtp_status == "rejected":
        # Ambiguous reject — do not hard-fail
        score -= 5
        reasons.append("Ambiguous SMTP reject (small caution -5, not proof of invalid mailbox)")
    elif smtp_status == "accepted":
        if smtp_confident:
            reasons.append("SMTP server accepted recipient (+supporting signal, no penalty)")
        else:
            reasons.append("SMTP accept recorded (supporting only, no certainty claimed)")
    elif smtp_status in {"unknown", "blocked", "timeout", "skipped"}:
        if smtp_status == "timeout":
            score -= 2
            reasons.append("SMTP probe timed out (-2, inconclusive)")
        elif smtp_status == "blocked":
            reasons.append("SMTP probe blocked by network (no penalty)")
        elif smtp_status == "skipped":
            reasons.append("SMTP check skipped (no penalty)")
        else:
            reasons.append(
                "SMTP mailbox existence inconclusive (no penalty) — "
                "common for Gmail/Outlook and restricted networks"
            )

    if catch_all is True:
        score -= 20
        reasons.append("Possible catch-all domain (-20)")
    elif catch_all is False:
        reasons.append("Domain does not appear to be catch-all (no penalty)")
    else:
        reasons.append("Catch-all status unknown (no penalty)")

    score = max(0.0, min(100.0, score))

    hard_mx_failure = not mx_ok and not dns_ambiguous

    if confident_reject or (hard_mx_failure and not domain_ok):
        status = "invalid"
        risk = "high"
    elif hard_mx_failure and score < 50:
        status = "invalid"
        risk = "high"
    elif dns_ambiguous and not domain_ok:
        status = "unknown"
        risk = "unknown"
    elif score >= 80 and not confident_reject:
        status = "valid"
        risk = "low"
    elif score >= 50:
        status = "risky"
        risk = "medium"
    else:
        if confident_reject or hard_mx_failure:
            status = "invalid"
            risk = "high"
        elif dns_ambiguous or smtp_status in {"unknown", "blocked", "timeout", "skipped"}:
            if score < 50 and (disposable or not mx_ok):
                status = "risky"
                risk = "high"
            else:
                status = "unknown"
                risk = "unknown"
        else:
            status = "risky"
            risk = "high"

    if disposable and status == "valid":
        status = "risky"
        risk = "medium"
        reasons.append("Reclassified as risky due to disposable domain")

    if status == "valid" and score >= 80:
        send_recommendation = "safe_to_send"
    elif status == "invalid" or (confident_reject and score < 50):
        send_recommendation = "do_not_send"
    else:
        send_recommendation = "caution"

    return ScoreResult(
        score=round(score, 1),
        status=status,
        risk=risk,
        reasons=reasons,
        send_recommendation=send_recommendation,
    )
