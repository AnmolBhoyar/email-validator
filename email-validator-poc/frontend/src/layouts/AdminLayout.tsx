import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { ThemeToggle } from "../components/ThemeToggle";
import { useAuth } from "../auth/AuthContext";

const ADMIN_NAV = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/users", label: "Users", end: false },
  { to: "/admin/sessions", label: "Sessions", end: false },
  { to: "/admin/system", label: "System", end: false },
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
        <aside className="hidden w-60 shrink-0 flex-col border-r border-[var(--line)] bg-[var(--bg-elevated)] md:flex">
          <div className="border-b border-[var(--line)] px-5 py-5">
            <div className="flex items-center gap-3">
              <Logo className="h-8 w-8" />
              <div>
                <p className="font-display text-base font-bold leading-none">Vali-Mail</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--accent-dark)]">
                  Admin console
                </p>
              </div>
            </div>
          </div>

          <nav className="flex flex-1 flex-col gap-1 p-3">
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

          <div className="space-y-2 border-t border-[var(--line)] p-3">
            <NavLink
              to="/verify"
              className="block px-3 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--ink-mute)] hover:text-[var(--ink)]"
            >
              Open product workspace →
            </NavLink>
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
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--line)] bg-[var(--header-bg)] px-4 backdrop-blur md:px-8">
            <div className="flex items-center gap-3 md:hidden">
              <Logo className="h-7 w-7" />
              <span className="text-xs font-bold uppercase tracking-[0.16em]">Admin</span>
            </div>
            <p className="hidden text-sm text-[var(--ink-mute)] md:block">
              Operations · accounts · sessions · no customer list tools here
            </p>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs font-semibold">{user?.full_name}</p>
                <p className="text-[10px] uppercase tracking-wide text-[var(--ink-mute)]">
                  {user?.role}
                </p>
              </div>
              <ThemeToggle />
            </div>
          </header>

          <div className="flex gap-1 overflow-x-auto border-b border-[var(--line)] px-3 py-2 md:hidden">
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

          <main className="flex-1 px-4 py-8 md:px-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
