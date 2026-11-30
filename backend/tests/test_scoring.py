from app.services.scoring import compute_score


def test_invalid_syntax_score_zero():
    result = compute_score(
        syntax_ok=False,
        domain_ok=False,
        mx_ok=False,
        disposable=False,
        role_based=False,
        smtp_status="skipped",
        catch_all=None,
    )
    assert result.score == 0
    assert result.status == "invalid"
    assert result.risk == "high"
    assert any("syntax" in r.lower() for r in result.reasons)


def test_valid_clean_address():
    result = compute_score(
        syntax_ok=True,
        domain_ok=True,
        mx_ok=True,
        disposable=False,
        role_based=False,
        smtp_status="accepted",
        catch_all=False,
    )
    assert result.score >= 80
    assert result.status == "valid"
    assert result.risk == "low"


def test_disposable_penalty():
    result = compute_score(
        syntax_ok=True,
        domain_ok=True,
        mx_ok=True,
        disposable=True,
        role_based=False,
        smtp_status="skipped",
        catch_all=None,
    )
    assert result.score == 65
    assert result.status == "risky"
    assert any("disposable" in r.lower() for r in result.reasons)


def test_role_penalty():
    result = compute_score(
        syntax_ok=True,
        domain_ok=True,
        mx_ok=True,
        disposable=False,
        role_based=True,
        smtp_status="skipped",
        catch_all=None,
    )
    assert result.score == 90
    assert any("role" in r.lower() for r in result.reasons)


def test_smtp_confident_reject_major_penalty():
    result = compute_score(
        syntax_ok=True,
        domain_ok=True,
        mx_ok=True,
        disposable=False,
        role_based=False,
        smtp_status="rejected",
        catch_all=False,
        smtp_confident=True,
    )
    assert result.score <= 55
    assert result.status == "invalid"
    assert any("mailbox unknown" in r.lower() or "confident" in r.lower() for r in result.reasons)


def test_smtp_ambiguous_reject_not_hard_invalid():
    result = compute_score(
        syntax_ok=True,
        domain_ok=True,
        mx_ok=True,
        disposable=False,
        role_based=False,
        smtp_status="rejected",
        catch_all=None,
        smtp_confident=False,
    )
    assert result.status != "invalid"
    assert result.score >= 90


def test_smtp_unknown_keeps_gmail_style_valid():
    result = compute_score(
        syntax_ok=True,
        domain_ok=True,
        mx_ok=True,
        disposable=False,
        role_based=False,
        smtp_status="unknown",
        catch_all=None,
        smtp_confident=False,
    )
    assert result.status == "valid"
    assert result.score >= 80


def test_smtp_blocked_not_invalid():
    result = compute_score(
        syntax_ok=True,
        domain_ok=True,
        mx_ok=True,
        disposable=False,
        role_based=False,
        smtp_status="blocked",
        catch_all=None,
    )
    assert result.status == "valid"
    assert result.score >= 80
    assert result.send_recommendation == "safe_to_send"


def test_send_recommendation_do_not_send_on_syntax():
    result = compute_score(
        syntax_ok=False,
        domain_ok=False,
        mx_ok=False,
        disposable=False,
        role_based=False,
        smtp_status="skipped",
        catch_all=None,
    )
    assert result.send_recommendation == "do_not_send"


def test_catchall_penalty():
    result = compute_score(
        syntax_ok=True,
        domain_ok=True,
        mx_ok=True,
        disposable=False,
        role_based=False,
        smtp_status="accepted",
        catch_all=True,
    )
    assert result.score == 80
    assert any("catch-all" in r.lower() for r in result.reasons)


def test_classification_boundaries():
    mid = compute_score(
        syntax_ok=True,
        domain_ok=True,
        mx_ok=True,
        disposable=True,
        role_based=True,
        smtp_status="skipped",
        catch_all=None,
    )
    # 100 - 35 - 10 = 55 -> risky
    assert mid.status == "risky"
    assert 50 <= mid.score < 80
