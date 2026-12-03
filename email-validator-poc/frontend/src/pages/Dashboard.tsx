import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getStats } from "../api/client";
import { EmptyState } from "../components/EmptyState";
import { KpiGrid, KpiTile, type KpiTone } from "../components/KpiTile";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { StatusBadge } from "../components/StatusBadge";
import { useCredits } from "../credits/CreditsContext";
import type { StatsResponse } from "../types";

export function Dashboard() {
  const { hasService } = useCredits();
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await getStats();
        if (active) {
          setStats(data);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load stats");
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="py-16">
        <LoadingSpinner label="Loading overview..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="border border-[var(--bad)]/40 bg-[var(--bg-elevated)] px-5 py-4 text-[var(--bad)]">
        <p className="font-semibold">Could not load overview</p>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <EmptyState
        title="No data yet"
        description="Verify an email or upload a CSV to populate the overview."
      />
    );
  }

  const mix = [
    {
      label: "Valid",
      value: stats.valid_count,
      pct: stats.valid_percent,
      color: "bg-emerald-600",
      tone: "good" as KpiTone,
    },
    {
      label: "Invalid",
      value: stats.invalid_count,
      pct: stats.invalid_percent,
      color: "bg-rose-600",
      tone: "bad" as KpiTone,
    },
    {
      label: "Risky",
      value: stats.risky_count,
      pct: stats.risky_percent,
      color: "bg-amber-500",
      tone: "warn" as KpiTone,
    },
    {
      label: "Unknown",
      value: stats.unknown_count,
      pct: stats.unknown_percent,
      color: "bg-zinc-400",
      tone: "neutral" as KpiTone,
    },
  ];

  return (
    <div className="space-y-12">
      <section className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent-dark">
            Vali-Mail overview
          </p>
          <h1 className="display mt-3 text-5xl leading-[0.95] sm:text-6xl">
            Cleaner lists.
            <br />
            Safer sends.
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-mute">
            Production-style multi-signal validation — syntax, DNS/MX, disposable/role risk,
            SMTP probing, enrichment metadata, and explainable scores.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {hasService("verify") ? (
              <Link to="/verify" className="btn-accent">
                Verify an address
              </Link>
            ) : hasService("bulk") ? (
              <Link to="/bulk" className="btn-accent">
                Bulk verify
              </Link>
            ) : (
              <Link to="/services" className="btn-accent">
                View enabled services
              </Link>
            )}
            <Link to="/services" className="btn-secondary">
              Browse services
            </Link>
          </div>
        </div>

        <div className="border border-line bg-[var(--bg-elevated)] p-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink-mute">
            List health
          </p>
          <p className="display mt-2 text-6xl tabular-nums">
            {Math.round(stats.list_health_score || 0)}
          </p>
          <p className="mt-1 text-sm capitalize text-ink-mute">
            {(stats.list_health_label || "no_data").replace("_", " ")} · {stats.total_verified} checked
          </p>
          <div className="mt-6 flex h-2 w-full overflow-hidden bg-zinc-100">
            {mix.map((item) =>
              item.value > 0 ? (
                <div
                  key={item.label}
                  className={item.color}
                  style={{ width: `${Math.max(item.pct, 2)}%` }}
                  title={`${item.label}: ${item.value}`}
                />
              ) : null
            )}
          </div>
          <div className="mt-4">
            <KpiGrid cols={2}>
              {mix.map((item) => (
                <KpiTile
                  key={item.label}
                  label={item.label}
                  value={item.value}
                  hint={`${item.pct}%`}
                  tone={item.tone}
                />
              ))}
            </KpiGrid>
          </div>
        </div>
      </section>

      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="display text-2xl">14-day volume</h2>
          </div>
          <div className="h-64 border border-line p-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.activity}>
                <CartesianGrid stroke="#f4f4f5" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} width={28} />
                <Tooltip />
                <Area type="monotone" dataKey="total" stroke="#0d9488" fill="#ccfbf1" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div>
          <div className="mb-4 flex items-end justify-between">
            <h2 className="display text-2xl">Recent checks</h2>
            <Link to="/history" className="text-sm font-semibold text-accent-dark hover:underline">
              View history
            </Link>
          </div>
          {stats.recent.length === 0 ? (
            <EmptyState title="No recent checks" description="Run a verification to populate this list." />
          ) : (
            <div className="border border-line">
              {stats.recent.slice(0, 6).map((row, index) => (
                <div
                  key={row.id}
                  className={`flex items-center justify-between gap-4 px-4 py-3 ${
                    index > 0 ? "border-t border-line" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{row.email}</p>
                    <p className="text-xs text-ink-mute">
                      {new Date(row.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm tabular-nums text-ink-soft">{row.score}</span>
                    <StatusBadge status={row.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
