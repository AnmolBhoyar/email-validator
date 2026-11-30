import { NavLink, Outlet } from "react-router-dom";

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
    <div className="min-h-screen bg-white text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
        <div className="shell flex h-16 items-center justify-between gap-6">
          <NavLink to="/" className="group flex items-center gap-3">
            <span className="relative grid h-8 w-8 place-items-center border border-ink">
              <span className="absolute inset-x-1.5 top-2 h-px bg-ink" />
              <span className="absolute inset-x-1.5 top-3.5 h-px bg-ink" />
              <span className="absolute right-1.5 top-1.5 h-2 w-2 bg-accent" />
            </span>
            <span>
              <span className="block font-display text-[1.05rem] font-bold leading-none tracking-tight">
                MailSignal
              </span>
              <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.22em] text-ink-mute">
                Local POC
              </span>
            </span>
          </NavLink>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  [
                    "relative px-3 py-2 text-sm font-medium transition",
                    isActive ? "text-ink" : "text-ink-mute hover:text-ink",
                  ].join(" ")
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive ? (
                      <span className="absolute inset-x-3 -bottom-[13px] h-[2px] origin-left animate-draw bg-accent" />
                    ) : null}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <NavLink to="/verify" className="btn-accent hidden sm:inline-flex">
            Verify email
          </NavLink>
        </div>

        <div className="shell flex gap-1 overflow-x-auto pb-2 md:hidden">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  "whitespace-nowrap border px-3 py-1.5 text-xs font-semibold",
                  isActive
                    ? "border-ink bg-ink text-white"
                    : "border-line text-ink-soft",
                ].join(" ")
              }
            >
              {item.label}
            </NavLink>
          ))}
        </div>
      </header>

      <main className="shell page">
        <Outlet />
      </main>

      <footer className="border-t border-line">
        <div className="shell flex flex-wrap items-center justify-between gap-3 py-6 text-xs text-ink-mute">
          <p>MailSignal · multi-signal email validation demo</p>
          <p>No paid APIs · runs locally</p>
        </div>
      </footer>
    </div>
  );
}
