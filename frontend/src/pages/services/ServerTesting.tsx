import { FormEvent, type ReactNode, useState } from "react";
import { ServerTestResponse, runServerTest } from "../../api/services";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { ServiceShell } from "../../components/ServiceShell";

function Pill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
        ok
          ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
          : "bg-rose-50 text-rose-700 ring-rose-100"
      }`}
    >
      {label}: {ok ? "Pass" : "Fail"}
    </span>
  );
}

export function ServerTesting() {
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ServerTestResponse | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!domain.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await runServerTest(domain.trim()));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Server test failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ServiceShell
      title="Email Server Testing"
      subtitle="Live DNS checks for MX, SPF, DKIM (common selectors), and DMARC — no paid APIs required."
    >
      <form onSubmit={onSubmit} className="card p-5 sm:p-6">
        <label className="text-sm font-semibold text-slate-700">Sending domain</label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            className="input"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder="example.com"
          />
          <button className="btn-primary sm:min-w-[150px]" disabled={loading || !domain.trim()}>
            {loading ? "Testing..." : "Run server test"}
          </button>
        </div>
        {loading ? <div className="mt-4"><LoadingSpinner label="Querying DNS records..." /></div> : null}
        {error ? <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      </form>

      {result ? (
        <div className="space-y-4">
          <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <p className="font-display text-xl font-semibold text-slate-900">{result.domain}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Pill ok={result.mx.ok} label="MX" />
                <Pill ok={result.spf.ok} label="SPF" />
                <Pill ok={result.dkim.ok} label="DKIM" />
                <Pill ok={result.dmarc.ok} label="DMARC" />
              </div>
            </div>
            <div className="rounded-2xl bg-accent-soft px-5 py-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent-dark">Auth grade</p>
              <p className="font-display text-3xl font-bold text-ink">
                {result.grade} · {result.score}
              </p>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="MX hosts">
              {result.mx.hosts.length ? (
                <ul className="space-y-1 text-sm text-slate-600">
                  {result.mx.hosts.map((h) => (
                    <li key={h.host}>{h.host} (pref {h.preference})</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">None found</p>
              )}
            </Panel>
            <Panel title="SPF">
              <pre className="whitespace-pre-wrap break-all text-xs text-slate-600">
                {result.spf.records.join("\n") || "Missing"}
              </pre>
            </Panel>
            <Panel title="DKIM selectors">
              {result.dkim.selectors.length ? (
                <ul className="space-y-2 text-sm text-slate-600">
                  {result.dkim.selectors.map((s) => (
                    <li key={s.selector}>
                      <span className="font-semibold text-slate-800">{s.selector}</span>
                      <span className="mt-1 block break-all text-xs text-slate-500">{s.record}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No common selectors found</p>
              )}
            </Panel>
            <Panel title="DMARC">
              <pre className="whitespace-pre-wrap break-all text-xs text-slate-600">
                {result.dmarc.records.join("\n") || "Missing"}
              </pre>
            </Panel>
          </div>

          {result.issues.length ? (
            <div className="card border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">Issues</p>
              <ul className="mt-2 space-y-1">
                {result.issues.map((i) => (
                  <li key={i}>• {i}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </ServiceShell>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}
