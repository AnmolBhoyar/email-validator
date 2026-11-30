import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export function ServiceShell({
  eyebrow = "Services",
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <header className="max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent-dark">
            {eyebrow}
          </p>
          <h1 className="display mt-2 text-4xl sm:text-5xl">{title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-mute">{subtitle}</p>
        </header>
        <Link to="/services" className="btn-secondary">
          All services
        </Link>
      </div>
      {children}
    </div>
  );
}
