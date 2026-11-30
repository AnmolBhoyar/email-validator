import { FormEvent, useState } from "react";
import { BlacklistResponse, runBlacklistCheck } from "../../api/services";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { ServiceShell } from "../../components/ServiceShell";

export function BlacklistMonitor() {
  const [target, setTarget] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BlacklistResponse | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!target.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await runBlacklistCheck(target.trim()));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Blacklist check failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ServiceShell
      title="Blacklist Monitoring"
      subtitle="Best-effort DNSBL lookups for a domain or IPv4 address. Some lists rate-limit residential networks — inconclusive results are reported honestly."
    >
      <form onSubmit={onSubmit} className="card p-5 sm:p-6">
        <label className="text-sm font-semibold text-slate-700">Domain or IPv4</label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            className="input"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="example.com or 203.0.113.10"
          />
          <button className="btn-primary sm:min-w-[150px]" disabled={loading || !target.trim()}>
            {loading ? "Checking..." : "Check blacklists"}
          </button>
        </div>
        {loading ? <div className="mt-4"><LoadingSpinner label="Querying DNSBLs..." /></div> : null}
        {error ? <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      </form>

      {result ? (
        <div className="space-y-4">
          <div className="card p-5">
            <p className="font-display text-xl font-semibold text-slate-900">{result.summary}</p>
            <p className="mt-2 text-sm text-slate-500">
              Target {result.target}
              {result.ip ? ` · IP ${result.ip}` : ""}
              {result.resolved_from ? ` (resolved from ${result.resolved_from})` : ""}
            </p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <Stat label="Listed" value={result.listed_count} tone="rose" />
              <Stat label="Clean" value={result.clean.length} tone="emerald" />
              <Stat label="Unknown" value={result.unknown.length} tone="slate" />
            </div>
          </div>

          {result.listed.length ? (
            <div className="card border-rose-200 p-4">
              <p className="font-semibold text-rose-800">Listings</p>
              <ul className="mt-2 space-y-1 text-sm text-rose-700">
                {result.listed.map((l) => (
                  <li key={l.zone}>{l.zone} · {l.codes}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="card p-4">
              <p className="text-sm font-semibold text-slate-800">Clean</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                {result.clean.map((z) => <li key={z}>{z}</li>)}
                {!result.clean.length ? <li className="text-slate-400">None</li> : null}
              </ul>
            </div>
            <div className="card p-4">
              <p className="text-sm font-semibold text-slate-800">Inconclusive</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-600">
                {result.unknown.map((z) => <li key={z}>{z}</li>)}
                {!result.unknown.length ? <li className="text-slate-400">None</li> : null}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </ServiceShell>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  const colors: Record<string, string> = {
    rose: "bg-rose-50 text-rose-800",
    emerald: "bg-emerald-50 text-emerald-800",
    slate: "bg-slate-50 text-slate-800",
  };
  return (
    <div className={`rounded-2xl px-3 py-3 text-center ${colors[tone]}`}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p className="font-display text-2xl font-bold">{value}</p>
    </div>
  );
}
