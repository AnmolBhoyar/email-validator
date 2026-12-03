import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { CurrencySelect } from "../components/CurrencySelect";
import { Logo } from "../components/Logo";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../auth/AuthContext";
import { useCredits } from "../credits/CreditsContext";

const NAV = [
  { to: "/", label: "Overview", end: true, service: null as string | null },
  { to: "/services", label: "Services", end: false, service: null },
  { to: "/verify", label: "Verify", end: false, service: "verify" },
  { to: "/bulk", label: "Bulk", end: false, service: "bulk" },
  { to: "/history", label: "History", end: false, service: null },
  { to: "/pricing", label: "Pricing", end: false, service: null },
  { to: "/credits", label: "Wallet", end: false, service: null },
  { to: "/api-docs", label: "API", end: false, service: null },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { balance, plan, outOfCredits, hasService } = useCredits();
  const navigate = useNavigate();
  const navItems = NAV.filter((item) => !item.service || hasService(item.service));

  function onLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header
        className="sticky top-0 z-40 border-b border-[var(--line)] backdrop-blur-md"
        style={{ background: "var(--header-bg)" }}
      >
        <div className="shell flex h-[4.25rem] items-center justify-between gap-4">
          <NavLink to="/" className="flex items-center gap-3">
            <Logo className="h-9 w-9" />
            <span>
              <span className="block font-display text-[1.15rem] font-bold leading-none tracking-tight">
                Vali-Mail
              </span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--ink-mute)]">
                Product workspace
              </span>
            </span>
          </NavLink>

          <nav className="hidden items-center gap-0.5 lg:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    "relative px-3 py-2 text-sm font-medium transition",
                    isActive
                      ? "text-[var(--ink)]"
                      : "text-[var(--ink-mute)] hover:text-[var(--ink)]",
                  ].join(" ")
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive ? (
                      <span className="absolute inset-x-3 -bottom-[15px] h-[2px] origin-left animate-draw bg-[var(--accent)]" />
                    ) : null}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <CurrencySelect compact className="hidden md:inline-flex" />
            <NavLink
              to="/credits"
              className={[
                "hidden border px-2.5 py-1.5 text-xs font-bold sm:inline-flex",
                outOfCredits
                  ? "border-[var(--bad)] text-[var(--bad)]"
                  : "border-[var(--line)] text-[var(--ink)]",
              ].join(" ")}
            >
              {plan ? `${plan} · ` : ""}
              {balance ?? "—"} credits
            </NavLink>
            <div className="hidden text-right sm:block">
              <p className="text-xs font-semibold leading-tight">{user?.full_name}</p>
              <p className="text-[10px] uppercase tracking-wide text-[var(--ink-mute)]">
                {user?.role}
                {plan ? ` · ${plan}` : ""}
              </p>
            </div>
            <ThemeToggle />
            <button type="button" className="btn-accent hidden sm:inline-flex" onClick={onLogout}>
              Log out
            </button>
          </div>
        </div>

        <div className="shell flex gap-1 overflow-x-auto pb-3 lg:hidden">
          <CurrencySelect compact />
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  "whitespace-nowrap border px-3 py-1.5 text-xs font-semibold",
                  isActive
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                    : "border-[var(--line)] text-[var(--ink-soft)]",
                ].join(" ")
              }
            >
              {item.label}
            </NavLink>
          ))}
          <button
            type="button"
            className="whitespace-nowrap border border-[var(--line)] px-3 py-1.5 text-xs font-semibold"
            onClick={onLogout}
          >
            Log out
          </button>
        </div>
      </header>

      <main className="shell page min-h-[70vh]">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--bg-soft)]">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-[var(--ink-mute)]">
          <p>© {new Date().getFullYear()} Vali-Mail product workspace</p>
          <p>
            Signed in as {user?.email} · {user?.role}
          </p>
        </div>
      </footer>
    </div>
  );
}
