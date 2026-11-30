import { FormEvent, useState } from "react";
import { ServiceShell } from "../../components/ServiceShell";

type Result = {
  provider: string;
  folder: "Inbox" | "Promotions" | "Spam" | "Missing";
  pct: number;
};

function simulatePlacement(subject: string, fromDomain: string): Result[] {
  const seed = (subject + fromDomain).length;
  const authBoost = fromDomain.includes(".") ? 8 : 0;
  const promoBias = /sale|offer|deal|free|%|urgent/i.test(subject) ? 18 : 0;
  const inbox = Math.max(12, Math.min(92, 70 + authBoost - promoBias + (seed % 7)));
  const promo = Math.max(4, Math.min(55, 12 + promoBias));
  const spam = Math.max(2, Math.min(35, 100 - inbox - promo - 5));
  const missing = Math.max(1, 100 - inbox - promo - spam);
  return [
    { provider: "Gmail", folder: inbox >= 55 ? "Inbox" : promoBias > 10 ? "Promotions" : "Spam", pct: inbox },
    { provider: "Outlook", folder: inbox >= 50 ? "Inbox" : "Spam", pct: Math.max(10, inbox - 6) },
    { provider: "Yahoo", folder: spam > 20 ? "Spam" : "Inbox", pct: Math.max(8, inbox - 10) },
    { provider: "Apple Mail", folder: "Inbox", pct: Math.max(15, inbox - 3) },
    { provider: "Other", folder: missing > 8 ? "Missing" : "Inbox", pct: missing },
  ];
}

const FOLDER_STYLE: Record<string, string> = {
  Inbox: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  Promotions: "bg-amber-50 text-amber-700 ring-amber-100",
  Spam: "bg-rose-50 text-rose-700 ring-rose-100",
  Missing: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function InboxPlacement() {
  const [subject, setSubject] = useState("Your weekly product update");
  const [fromDomain, setFromDomain] = useState("news.acme.com");
  const [results, setResults] = useState<Result[] | null>(null);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setResults(simulatePlacement(subject, fromDomain));
  }

  return (
    <ServiceShell
      title="Inbox Placement Test"
      subtitle="Preview likely folder placement across major providers. Seed-inbox networks are not used in this local POC — results are a presentation simulator driven by subject/domain heuristics."
    >
      <form onSubmit={onSubmit} className="card space-y-4 p-5 sm:p-6">
        <div>
          <label className="text-sm font-semibold text-slate-700">Subject line</label>
          <input className="input mt-1" value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>
        <div>
          <label className="text-sm font-semibold text-slate-700">From domain</label>
          <input className="input mt-1" value={fromDomain} onChange={(e) => setFromDomain(e.target.value)} />
        </div>
        <button className="btn-primary" type="submit">Run placement test</button>
      </form>

      {results ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((r) => (
            <div key={r.provider} className="card p-4">
              <p className="text-sm font-semibold text-slate-500">{r.provider}</p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-900">{r.pct}%</p>
              <span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${FOLDER_STYLE[r.folder]}`}>
                {r.folder}
              </span>
              <div className="mt-3 h-2 rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-accent-soft0" style={{ width: `${r.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </ServiceShell>
  );
}
