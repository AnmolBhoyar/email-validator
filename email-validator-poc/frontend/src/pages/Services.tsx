import { Link, useLocation } from "react-router-dom";
import { ServiceIcon } from "../components/ServiceIcon";
import { useCredits } from "../credits/CreditsContext";
import { SERVICES_CATALOG } from "../data/servicesCatalog";

export function Services() {
  const { hasService, loading, serviceCatalog } = useCredits();
  const location = useLocation();
  const denied =
    location.state && typeof location.state === "object" && "denied" in location.state
      ? String((location.state as { denied?: string }).denied || "")
      : "";

  const columns = SERVICES_CATALOG.map((column) => ({
    ...column,
    items: column.items.filter((item) => hasService(item.id)),
  })).filter((column) => column.items.length > 0);

  const deniedName =
    serviceCatalog.find((s) => s.id === denied)?.name ||
    SERVICES_CATALOG.flatMap((c) => c.items).find((i) => i.id === denied)?.title ||
    denied;

  return (
    <div className="space-y-10">
      <header className="max-w-2xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent-dark">
          Services
        </p>
        <h1 className="display mt-3 text-5xl leading-[0.95] sm:text-6xl">
          The toolkit,
          <br />
          laid out clean.
        </h1>
        <p className="mt-5 text-[15px] leading-relaxed text-ink-mute">
          Only the services your provider has enabled for your account appear here.
        </p>
      </header>

      {denied ? (
        <div className="border border-[var(--warn)]/40 bg-[var(--bg-elevated)] px-4 py-3 text-sm text-[var(--warn)]">
          <strong>{deniedName || "That service"}</strong> is not enabled for your account. Ask your
          provider to grant access, or pick from the services below.
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-ink-mute">Loading your service access…</p>
      ) : columns.length === 0 ? (
        <div className="border border-[var(--line)] bg-[var(--bg-elevated)] px-6 py-10 text-sm text-[var(--ink-mute)]">
          No product services are enabled for your account yet. Contact your provider to enable
          validation, bulk, or deliverability tools.
        </div>
      ) : (
        <section
          className={[
            "grid gap-px bg-line",
            columns.length >= 3 ? "lg:grid-cols-3" : columns.length === 2 ? "lg:grid-cols-2" : "",
          ].join(" ")}
        >
          {columns.map((column) => (
            <div key={column.id} className="bg-white p-7 sm:p-8">
              <h2 className="display text-2xl leading-tight">{column.title}</h2>
              <ul className="mt-8 space-y-7">
                {column.items.map((item) => (
                  <li key={item.id}>
                    <Link to={item.path} className="group flex gap-4">
                      <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center border border-line text-ink transition group-hover:border-ink group-hover:bg-ink group-hover:text-white">
                        <ServiceIcon name={item.icon} className="h-4 w-4" />
                      </span>
                      <span>
                        <span className="flex items-center gap-2">
                          <span className="text-[15px] font-semibold text-ink group-hover:underline group-hover:decoration-accent group-hover:underline-offset-4">
                            {item.title}
                          </span>
                          {item.live ? (
                            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-accent-dark">
                              Live
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-1 block text-sm leading-snug text-ink-mute">
                          {item.description}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
