import { getApiBase } from "../api/client";

export function ApiDocs() {
  const apiBase = getApiBase();
  const swaggerUrl = `${apiBase}/docs`;

  return (
    <div className="space-y-8">
      <header className="max-w-2xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent-dark">
          API
        </p>
        <h1 className="display mt-3 text-5xl leading-[0.95]">
          Same engine.
          <br />
          HTTP surface.
        </h1>
        <p className="mt-5 text-[15px] leading-relaxed text-ink-mute">
          The validation pipeline behind the UI is available as typed REST endpoints.
        </p>
      </header>

      <div className="card p-6">
        <p className="text-sm font-semibold text-slate-800">Interactive Swagger UI</p>
        <p className="mt-1 text-sm text-slate-500">
          OpenAPI documentation served by FastAPI.
        </p>
        <a
          href={swaggerUrl}
          target="_blank"
          rel="noreferrer"
          className="btn-primary mt-4 inline-flex"
        >
          Open {swaggerUrl}
        </a>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-display text-lg font-semibold">Quick start example</h2>
        </div>
        <pre className="overflow-x-auto bg-slate-950 p-5 text-sm leading-relaxed text-slate-100">
{`# Health
curl ${apiBase}/health

# Single verification
curl -X POST ${apiBase}/api/v1/verify \\
  -H "Content-Type: application/json" \\
  -d "{\\"email\\": \\"john@example.com\\"}"

# Bulk upload
curl -X POST ${apiBase}/api/v1/bulk \\
  -F "file=@samples/demo_emails.csv"

# Job status
curl ${apiBase}/api/v1/bulk/{job_id}

# Download results
curl -OJ ${apiBase}/api/v1/bulk/{job_id}/download

# History & stats
curl ${apiBase}/api/v1/history?page=1&page_size=20
curl ${apiBase}/api/v1/stats`}
        </pre>
      </div>

      <div className="card p-5 text-sm text-slate-600">
        <p className="font-semibold text-slate-800">Endpoints</p>
        <ul className="mt-3 space-y-2">
          <li>
            <code className="rounded bg-slate-100 px-1.5 py-0.5">GET /health</code> — service health
          </li>
          <li>
            <code className="rounded bg-slate-100 px-1.5 py-0.5">POST /api/v1/verify</code> — single email
          </li>
          <li>
            <code className="rounded bg-slate-100 px-1.5 py-0.5">POST /api/v1/bulk</code> — CSV upload job
          </li>
          <li>
            <code className="rounded bg-slate-100 px-1.5 py-0.5">GET /api/v1/bulk/&#123;id&#125;</code> — progress
          </li>
          <li>
            <code className="rounded bg-slate-100 px-1.5 py-0.5">GET /api/v1/bulk/&#123;id&#125;/download</code> — CSV export
          </li>
          <li>
            <code className="rounded bg-slate-100 px-1.5 py-0.5">GET /api/v1/history</code> — paginated history
          </li>
          <li>
            <code className="rounded bg-slate-100 px-1.5 py-0.5">GET /api/v1/stats</code> — dashboard metrics
          </li>
        </ul>
      </div>
    </div>
  );
}
