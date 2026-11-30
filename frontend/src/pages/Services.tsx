import { Link } from "react-router-dom";
import { ServiceIcon } from "../components/ServiceIcon";
import { SERVICES_CATALOG } from "../data/servicesCatalog";

export function Services() {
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
          List hygiene, sending reputation, and inbox health — structured like a product suite,
          wired to local checks where we can run them for free.
        </p>
      </header>

      <section className="grid gap-px bg-line lg:grid-cols-3">
        {SERVICES_CATALOG.map((column) => (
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
    </div>
  );
}
