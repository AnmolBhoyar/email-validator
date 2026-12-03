import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { CurrencySelect } from "../components/CurrencySelect";
import { Logo } from "../components/Logo";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../auth/AuthContext";

const ADMIN_NAV = [
  { to: "/admin", label: "Monitoring", end: true },
  { to: "/admin/users", label: "Users", end: false },
  { to: "/admin/plans", label: "Pricing", end: false },
  { to: "/admin/analytics", label: "Analytics", end: false },
  { to: "/admin/queries", label: "Queries", end: false },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function onLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-[var(--bg-soft)] text-[var(--ink)]">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 z-20 hidden h-screen w-60 shrink-0 flex-col border-r border-[var(--line)] bg-[var(--bg-elevated)] md:flex">
          <div className="shrink-0 border-b border-[var(--line)] px-5 py-5">
            <div className="flex items-center gap-3">
              <Logo className="h-8 w-8 shrink-0" />
              <div className="min-w-0">
                <p className="font-display text-base font-bold leading-none">Vali-Mail</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent-dark)]">
                  Provider console
                </p>
              </div>
            </div>
          </div>

          <nav className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-3">
            {ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    "px-3 py-2.5 text-sm font-semibold transition",
                    isActive
                      ? "bg-[var(--ink)] text-[var(--bg)]"
                      : "text-[var(--ink-soft)] hover:bg-[var(--bg-soft)] hover:text-[var(--ink)]",
                  ].join(" ")
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto shrink-0 space-y-2 border-t border-[var(--line)] p-3">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-mute)]">
              Service provider · not a product user
            </p>
            <button
              type="button"
              onClick={onLogout}
              className="w-full px-3 py-2 text-left text-sm font-semibold text-[var(--bad)]"
            >
              Log out
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[var(--bg-elevated)]">
            <div className="flex h-14 items-center justify-between gap-4 px-4 md:px-8">
              <div className="flex min-w-0 items-center gap-3 md:hidden">
                <Logo className="h-7 w-7 shrink-0" />
                <span className="truncate text-xs font-bold uppercase tracking-[0.16em]">
                  Provider
                </span>
              </div>
              <p className="hidden truncate text-sm text-[var(--ink-mute)] md:block">
                Admin console
              </p>
              <div className="flex shrink-0 items-center gap-3">
                <CurrencySelect compact />
                <div className="hidden text-right sm:block">
                  <p className="text-xs font-semibold leading-tight">{user?.full_name}</p>
                  <p className="text-[10px] uppercase tracking-wide text-[var(--ink-mute)]">
                    provider
                  </p>
                </div>
                <ThemeToggle />
              </div>
            </div>

            <div className="flex gap-1 overflow-x-auto border-t border-[var(--line)] px-3 py-2 md:hidden">
              {ADMIN_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    [
                      "whitespace-nowrap border px-3 py-1.5 text-xs font-semibold",
                      isActive
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                        : "border-[var(--line)]",
                    ].join(" ")
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </header>

          <main className="flex-1 px-4 py-8 md:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
