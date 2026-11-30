from unittest.mock import patch

from app.services.dns_check import DnsResult
from app.services.smtp_check import SmtpResult
from app.services.validator import validate_email_address


def test_malformed_skips_network():
    with patch("app.services.validator.check_dns_mx") as dns_mock:
        result = validate_email_address("not-an-email")
        dns_mock.assert_not_called()
        assert result.status == "invalid"
        assert result.score == 0
        assert result.checks["syntax"]["status"] == "fail"
        assert result.checks["smtp"]["status"] == "skipped"


def test_role_address_not_syntax_invalid():
    dns = DnsResult(domain_ok=True, mx_ok=True, hosts=[{"host": "mx.example.com", "preference": 10}])
    smtp = SmtpResult(status="skipped", reason="disabled")

    with (
        patch("app.services.validator.check_dns_mx", return_value=dns),
        patch("app.services.validator.probe_mailbox", return_value=smtp),
        patch(
            "app.services.validator.check_catch_all",
            return_value=type("C", (), {"value": None, "reason": "skipped"})(),
        ),
    ):
        result = validate_email_address("support@example.com")

    assert result.syntax_valid is True
    assert result.role_based is True
    assert result.status in {"valid", "risky"}
    assert any("role" in r.lower() for r in result.score_reasons)


def test_smtp_blocked_does_not_invalidate():
    dns = DnsResult(domain_ok=True, mx_ok=True, hosts=[{"host": "mx.example.com", "preference": 10}])
    smtp = SmtpResult(status="blocked", reason="port 25 blocked")

    with (
        patch("app.services.validator.check_dns_mx", return_value=dns),
        patch("app.services.validator.probe_mailbox", return_value=smtp),
        patch(
            "app.services.validator.check_catch_all",
            return_value=type("C", (), {"value": None, "reason": "skipped"})(),
        ),
    ):
        result = validate_email_address("john@example.com")

    assert result.status != "invalid"
    assert result.smtp_status == "blocked"
    assert result.score >= 80
