const STYLES: Record<string, string> = {
  valid: "border-emerald-600 text-emerald-700",
  invalid: "border-rose-600 text-rose-700",
  risky: "border-amber-600 text-amber-700",
  unknown: "border-zinc-400 text-zinc-600",
  high: "border-emerald-600 text-emerald-700",
  medium: "border-amber-600 text-amber-700",
  low: "border-zinc-400 text-zinc-600",
  pending: "border-zinc-400 text-zinc-600",
  running: "border-teal-600 text-teal-700",
  completed: "border-emerald-600 text-emerald-700",
  failed: "border-rose-600 text-rose-700",
};

export function StatusBadge({ status }: { status: string }) {
  const key = (status || "unknown").toLowerCase();
  const style = STYLES[key] || STYLES.unknown;
  return (
    <span
      className={`inline-flex border px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] ${style}`}
    >
      {key}
    </span>
  );
}
