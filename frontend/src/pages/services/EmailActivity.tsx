import { FormEvent, useState } from "react";
import { ActivityResponse, runActivityEstimate } from "../../api/services";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { ServiceShell } from "../../components/ServiceShell";
import { StatusBadge } from "../../components/StatusBadge";

export function EmailActivity() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ActivityResponse | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await runActivityEstimate(email.trim()));
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Activity estimate failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ServiceShell
      title="Email Activity Data"
      subtitle="Estimate engagement potential from validation signals. This is a local heuristic — not ESP open/click telemetry."
    >
      <form onSubmit={onSubmit} className="card p-5 sm:p-6">
        <label className="text-sm font-semibold text-slate-700">Email address</label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@company.com" />
          <button className="btn-primary sm:min-w-[160px]" disabled={loading || !email.trim()}>
            {loading ? "Analyzing..." : "Estimate activity"}
          </button>
        </div>
        {loading ? <div className="mt-4"><LoadingSpinner /></div> : null}
        {error ? <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      </form>

      {result ? (
        <div className="card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-xl font-semibold text-slate-900">{result.email}</p>
              <div className="mt-2 flex gap-2">
                <StatusBadge status={result.band} />
                <span className="text-sm text-slate-500">Validation: {result.validation_status} ({result.validation_score})</span>
              </div>
            </div>
            <div className="rounded-2xl bg-accent-soft px-5 py-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent-dark">Activity score</p>
              <p className="font-display text-3xl font-bold text-ink">{result.activity_score}</p>
            </div>
          </div>
          <ul className="space-y-2 text-sm text-slate-600">
            {result.signals.map((s) => (
              <li key={s} className="rounded-xl bg-slate-50 px-4 py-2">• {s}</li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">{result.disclaimer}</p>
        </div>
      ) : null}
    </ServiceShell>
  );
}
