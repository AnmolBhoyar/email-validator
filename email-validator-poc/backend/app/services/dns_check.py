from dataclasses import dataclass, field

import dns.exception
import dns.resolver

from app.config import get_settings


@dataclass
class DnsResult:
    domain_ok: bool
    mx_ok: bool
    hosts: list[dict] = field(default_factory=list)
    domain_reason: str | None = None
    mx_reason: str | None = None


def check_dns_mx(domain: str) -> DnsResult:
    settings = get_settings()
    resolver = dns.resolver.Resolver()
    resolver.lifetime = settings.dns_timeout_seconds
    resolver.timeout = settings.dns_timeout_seconds

    try:
        # Confirm domain resolves somehow (A/AAAA or MX). Prefer MX lookup path.
        answers = resolver.resolve(domain, "MX")
        hosts: list[dict] = []
        for rdata in answers:
            host = str(rdata.exchange).rstrip(".").lower()
            if host:
                hosts.append({"host": host, "preference": int(rdata.preference)})
        hosts.sort(key=lambda item: item["preference"])
        if not hosts:
            return DnsResult(
                domain_ok=True,
                mx_ok=False,
                hosts=[],
                domain_reason=None,
                mx_reason="No usable MX hosts found",
            )
        return DnsResult(
            domain_ok=True,
            mx_ok=True,
            hosts=hosts,
            domain_reason=None,
            mx_reason=None,
        )
    except dns.resolver.NXDOMAIN:
        return DnsResult(
            domain_ok=False,
            mx_ok=False,
            hosts=[],
            domain_reason="Domain does not exist (NXDOMAIN)",
            mx_reason="No MX records because domain does not exist",
        )
    except dns.resolver.NoAnswer:
        # Domain may still exist without MX; try A/AAAA as fallback mail host.
        return _fallback_a_record(domain, resolver)
    except dns.resolver.NoNameservers:
        return DnsResult(
            domain_ok=False,
            mx_ok=False,
            hosts=[],
            domain_reason="No nameservers available for domain",
            mx_reason="MX lookup failed: no nameservers",
        )
    except dns.exception.Timeout:
        return DnsResult(
            domain_ok=False,
            mx_ok=False,
            hosts=[],
            domain_reason="DNS lookup timed out",
            mx_reason="MX lookup timed out",
        )
    except Exception as exc:  # noqa: BLE001 - convert network ambiguity to structured result
        return DnsResult(
            domain_ok=False,
            mx_ok=False,
            hosts=[],
            domain_reason=f"DNS lookup failed: {type(exc).__name__}",
            mx_reason="MX lookup could not be completed",
        )


def _fallback_a_record(domain: str, resolver: dns.resolver.Resolver) -> DnsResult:
    try:
        a_answers = resolver.resolve(domain, "A")
        hosts = [{"host": domain, "preference": 0}]
        if a_answers:
            return DnsResult(
                domain_ok=True,
                mx_ok=True,
                hosts=hosts,
                domain_reason=None,
                mx_reason="No MX records; falling back to domain A record",
            )
    except Exception:  # noqa: BLE001
        pass

    try:
        aaaa_answers = resolver.resolve(domain, "AAAA")
        if aaaa_answers:
            return DnsResult(
                domain_ok=True,
                mx_ok=True,
                hosts=[{"host": domain, "preference": 0}],
                domain_reason=None,
                mx_reason="No MX records; falling back to domain AAAA record",
            )
    except Exception:  # noqa: BLE001
        pass

    return DnsResult(
        domain_ok=True,
        mx_ok=False,
        hosts=[],
        domain_reason=None,
        mx_reason="Domain resolved but no MX or A/AAAA records usable for mail",
    )
