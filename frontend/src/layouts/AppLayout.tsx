import { NavLink, Outlet } from "react-router-dom";
import { Logo } from "../components/Logo";
import { ThemeToggle } from "../components/ThemeToggle";

const NAV = [
  { to: "/", label: "Overview", end: true },
  { to: "/services", label: "Services" },
  { to: "/verify", label: "Verify" },
  { to: "/bulk", label: "Bulk" },
  { to: "/history", label: "History" },
  { to: "/api-docs", label: "API" },
];

export function AppLayout() {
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
                Email intelligence
              </span>
            </span>
          </NavLink>

          <nav className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((item) => (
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
            <ThemeToggle />
            <NavLink to="/verify" className="btn-accent hidden sm:inline-flex">
              Verify email
            </NavLink>
          </div>
        </div>

        <div className="shell flex gap-1 overflow-x-auto pb-3 lg:hidden">
          {NAV.map((item) => (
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
        </div>
      </header>

      <main className="shell page min-h-[70vh]">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--bg-soft)]">
        <div className="shell grid gap-10 py-12 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3">
              <Logo className="h-8 w-8" />
              <p className="font-display text-lg font-bold">Vali-Mail</p>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[var(--ink-mute)]">
              Multi-signal email validation for cleaner lists and safer sends.
              Built for demos and local production-style workflows — no paid APIs required.
            </p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--ink-mute)]">
              Product
            </p>
            <ul className="mt-4 space-y-2 text-sm text-[var(--ink-soft)]">
              <li><NavLink className="hover:text-[var(--ink)]" to="/verify">Single verify</NavLink></li>
              <li><NavLink className="hover:text-[var(--ink)]" to="/bulk">Bulk cleaning</NavLink></li>
              <li><NavLink className="hover:text-[var(--ink)]" to="/services">Services suite</NavLink></li>
              <li><NavLink className="hover:text-[var(--ink)]" to="/api-docs">REST API</NavLink></li>
            </ul>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--ink-mute)]">
              Signals
            </p>
            <ul className="mt-4 space-y-2 text-sm text-[var(--ink-soft)]">
              <li>Syntax · Domain · MX</li>
              <li>Disposable · Role · Catch-all</li>
              <li>SMTP probe · Provider · Domain age</li>
              <li>Explainable confidence score</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--line)]">
          <div className="shell flex flex-wrap items-center justify-between gap-3 py-5 text-xs text-[var(--ink-mute)]">
            <p>© {new Date().getFullYear()} Vali-Mail. Local deployment ready.</p>
            <p>Light / dark themes · SQLite persistence · OpenAPI docs</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
