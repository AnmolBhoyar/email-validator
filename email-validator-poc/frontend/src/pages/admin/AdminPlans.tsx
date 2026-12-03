import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchCreditsMe, type CreditPack, type PlanInfo } from "../../api/credits";
import { CurrencySelect } from "../../components/CurrencySelect";
import { LoadingSpinner } from "../../components/LoadingSpinner";
import { PricingPlans } from "../../components/PricingPlans";

export function AdminPlansPage() {
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [plans, setPlans] = useState<PlanInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await fetchCreditsMe();
        if (!active) return;
        setPacks(me.packs);
        setPlans(me.plans);
        setError(null);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load pricing");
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
        <LoadingSpinner label="Loading pricing…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--accent-dark)]">
            Provider
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">Plans & pricing</h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--ink-mute)]">
            Public pricing catalog shown to customers. To assign a plan, grant packs, or enable
            services, open a user from the Users page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <CurrencySelect />
          <Link to="/admin/users" className="btn-accent">
            Manage users
          </Link>
        </div>
      </header>

      {error ? <p className="text-sm text-[var(--bad)]">{error}</p> : null}

      <PricingPlans
        plans={plans}
        packs={packs}
        mode="user"
        showCurrencySelect={false}
        billingNote="Catalog only on this page. Fulfillment happens per customer under Users → Manage. Amounts convert from USD for display (INR default)."
      />
    </div>
  );
}
