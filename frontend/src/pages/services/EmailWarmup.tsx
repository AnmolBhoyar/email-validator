import { useMemo, useState } from "react";
import { ServiceShell } from "../../components/ServiceShell";

const PLAN = [
  { day: 1, send: 5, label: "Seed conversations" },
  { day: 3, send: 12, label: "Steady replies" },
  { day: 7, send: 25, label: "Expand volume" },
  { day: 14, send: 45, label: "Stabilize reputation" },
  { day: 21, send: 70, label: "Production ramp" },
  { day: 30, send: 100, label: "Maintained warmup" },
];

export function EmailWarmup() {
  const [domain, setDomain] = useState("mail.acme.com");
  const [day, setDay] = useState(7);
  const [running, setRunning] = useState(false);

  const current = useMemo(() => {
    const match = [...PLAN].reverse().find((p) => day >= p.day) || PLAN[0];
    const reputation = Math.min(98, 35 + day * 2.1);
    return { ...match, reputation: Math.round(reputation) };
  }, [day]);

  return (
    <ServiceShell
      title="Email Warmup"
      subtitle="Interactive reputation ramp planner for demos. No real mail is sent — this local POC never transmits messages."
    >
      <div className="card space-y-5 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-sm font-semibold text-slate-700">Sending domain / mailbox</label>
            <input className="input mt-1" value={domain} onChange={(e) => setDomain(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-semibold text-slate-700">Warmup day ({day})</label>
            <input
              className="mt-3 w-full"
              type="range"
              min={1}
              max={30}
              value={day}
              onChange={(e) => setDay(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Metric label="Planned sends / day" value={String(current.send)} />
          <Metric label="Phase" value={current.label} />
          <Metric label="Simulated reputation" value={`${current.reputation}%`} />
        </div>

        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 to-accent-dark transition-all duration-500"
            style={{ width: `${current.reputation}%` }}
          />
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="btn-primary"
            onClick={() => setRunning(true)}
          >
            {running ? "Warmup plan active (local)" : "Start warmup plan"}
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              setRunning(false);
              setDay(1);
            }}
          >
            Reset
          </button>
        </div>

        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Local Demo: real warmup networks require distributed inboxes and actual message exchange.
          This screen models the ramp narrative for presentations without sending email.
        </p>

        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Day</th>
                <th className="px-4 py-3">Volume</th>
                <th className="px-4 py-3">Focus</th>
              </tr>
            </thead>
            <tbody>
              {PLAN.map((row) => (
                <tr key={row.day} className={`border-t border-slate-100 ${day >= row.day ? "bg-accent-soft/40" : ""}`}>
                  <td className="px-4 py-3 font-medium">Day {row.day}</td>
                  <td className="px-4 py-3">{row.send}/day</td>
                  <td className="px-4 py-3 text-slate-600">{row.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ServiceShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-display text-xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
