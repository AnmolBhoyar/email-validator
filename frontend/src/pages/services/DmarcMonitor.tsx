import { FormEvent, useState } from "react";
import { DmarcResponse, runDmarcCheck } from "../../api/services";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { ServiceShell } from "../../components/ServiceShell";

export function DmarcMonitor() {
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DmarcResponse | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!domain.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await runDmarcCheck(domain.trim()));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "DMARC check failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ServiceShell
      title="DMARC Monitor"
      subtitle="Fetch and interpret the domain DMARC policy so you can spot weak or missing authentication coverage."
    >
      <form onSubmit={onSubmit} className="card p-5 sm:p-6">
        <label className="text-sm font-semibold text-slate-700">Domain</label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input className="input" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="example.com" />
          <button className="btn-primary sm:min-w-[140px]" disabled={loading || !domain.trim()}>
            {loading ? "Checking..." : "Check DMARC"}
          </button>
        </div>
        {loading ? <div className="mt-4"><LoadingSpinner /></div> : null}
        {error ? <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      </form>

      {result ? (
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-display text-xl font-semibold text-slate-900">{result.domain}</p>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
                  result.present
                    ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
                    : "bg-rose-50 text-rose-700 ring-rose-100"
                }`}
              >
                {result.present ? "DMARC present" : "DMARC missing"}
              </span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {["p", "sp", "pct", "rua"].map((key) => (
                <div key={key} className="rounded-xl bg-slate-50 px-3 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{key}</p>
                  <p className="mt-1 break-all text-sm font-medium text-slate-800">
                    {result.policy?.[key] || "—"}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-4">
            <p className="text-sm font-semibold text-slate-800">Raw record</p>
            <pre className="mt-2 whitespace-pre-wrap break-all rounded-xl bg-slate-950 p-4 text-xs text-slate-100">
              {result.records.join("\n") || "No DMARC TXT record found at _dmarc." + result.domain}
            </pre>
          </div>

          <div className="card p-4">
            <p className="text-sm font-semibold text-slate-800">Recommendations</p>
            <ul className="mt-2 space-y-2 text-sm text-slate-600">
              {result.recommendations.map((r) => (
                <li key={r} className="rounded-xl bg-slate-50 px-3 py-2">• {r}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </ServiceShell>
  );
}
