import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { fetchCreditsMe, type CreditsMe, type PlanId } from "../api/credits";
import { useAuth } from "../auth/AuthContext";

type CreditsContextValue = {
  balance: number | null;
  plan: PlanId | null;
  plans: CreditsMe["plans"];
  prices: Record<string, number>;
  packs: CreditsMe["packs"];
  serviceGrants: Record<string, boolean>;
  serviceCatalog: CreditsMe["service_catalog"];
  refundUnknown: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
  outOfCredits: boolean;
  hasService: (id: string) => boolean;
};

const CreditsContext = createContext<CreditsContextValue | null>(null);

export function CreditsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [data, setData] = useState<CreditsMe | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setData(null);
      return;
    }
    setLoading(true);
    try {
      const me = await fetchCreditsMe();
      setData(me);
    } catch {
      // keep previous balance on transient errors
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Pick up grant changes after admin toggles services (same browser session).
  useEffect(() => {
    if (!user) return;
    function onFocus() {
      void refresh();
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [user, refresh]);

  const value = useMemo(
    () => ({
      balance: data?.balance ?? null,
      plan: data?.plan ?? null,
      plans: data?.plans ?? [],
      prices: data?.prices ?? {},
      packs: data?.packs ?? [],
      serviceGrants: data?.service_grants ?? {},
      serviceCatalog: data?.service_catalog ?? [],
      refundUnknown: data?.refund_unknown ?? true,
      loading: loading && data == null,
      refresh,
      outOfCredits: data != null && data.balance <= 0,
      hasService: (id: string) => Boolean(data?.service_grants?.[id]),
    }),
    [data, loading, refresh]
  );

  return <CreditsContext.Provider value={value}>{children}</CreditsContext.Provider>;
}

export function useCredits(): CreditsContextValue {
  const ctx = useContext(CreditsContext);
  if (!ctx) throw new Error("useCredits must be used within CreditsProvider");
  return ctx;
}
