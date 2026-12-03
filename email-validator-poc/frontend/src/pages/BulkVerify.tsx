import { DragEvent, useEffect, useRef, useState } from "react";
import {
  createBulkJob,
  downloadBulkResults,
  getBulkJob,
} from "../api/client";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { StatusBadge } from "../components/StatusBadge";
import type { BulkJobStatusResponse } from "../types";

export function BulkVerify() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<BulkJobStatusResponse | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, []);

  function startPolling(jobId: string) {
    if (pollRef.current) window.clearInterval(pollRef.current);
    pollRef.current = window.setInterval(async () => {
      try {
        const status = await getBulkJob(jobId);
        setJob(status);
        if (["completed", "failed"].includes(status.status)) {
          if (pollRef.current) window.clearInterval(pollRef.current);
          pollRef.current = null;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to poll job status");
        if (pollRef.current) window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
    }, 1200);
  }

  async function onStart() {
    if (!file || submitting) return;
    setSubmitting(true);
    setError(null);
    setJob(null);
    try {
      const created = await createBulkJob(file);
      const initial = await getBulkJob(created.job_id);
      setJob(initial);
      startPolling(created.job_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setSubmitting(false);
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) {
      if (!dropped.name.toLowerCase().endsWith(".csv")) {
        setError("Only CSV files are accepted");
        return;
      }
      setFile(dropped);
      setError(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="max-w-2xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent-dark">
          Bulk
        </p>
        <h1 className="display mt-3 text-5xl leading-[0.95]">
          Upload a list.
          <br />
          Watch it classify.
        </h1>
        <p className="mt-5 text-[15px] leading-relaxed text-ink-mute">
          CSV with an <code className="border border-line px-1.5 py-0.5 text-sm">email</code> column
          (max 1,000 rows / 5 MB).
        </p>
      </header>

      <div
        className={[
          "card p-6 transition",
          dragging ? "border-ink bg-accent-soft" : "",
        ].join(" ")}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-6 py-10 text-center">
          <p className="font-display text-lg font-semibold text-slate-800">
            Drag & drop CSV here
          </p>
          <p className="mt-1 text-sm text-slate-500">or choose a file from disk</p>
          <button
            type="button"
            className="btn-secondary mt-4"
            onClick={() => inputRef.current?.click()}
          >
            Browse files
          </button>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0] || null;
              setFile(selected);
              setError(null);
            }}
          />
          {file ? (
            <p className="mt-4 text-sm font-medium text-accent-dark">
              Selected: {file.name} ({Math.round(file.size / 1024)} KB)
            </p>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            className="btn-primary"
            disabled={!file || submitting}
            onClick={onStart}
          >
            {submitting ? "Starting..." : "Start verification"}
          </button>
          {file ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setFile(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
            >
              Clear file
            </button>
          ) : null}
        </div>

        {error ? (
          <p className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
        ) : null}
      </div>

      {job ? (
        <section className="card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm text-slate-500">Job</p>
              <p className="font-medium text-slate-900">{job.filename}</p>
              <p className="mt-1 font-mono text-xs text-slate-400">{job.job_id}</p>
            </div>
            <StatusBadge status={job.status} />
          </div>

          <div>
            <div className="mb-2 flex justify-between text-sm text-slate-600">
              <span>
                {job.processed} / {job.total} processed
              </span>
              <span>{job.progress_percent}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-accent to-accent-dark transition-all duration-500"
                style={{ width: `${job.progress_percent}%` }}
              />
            </div>
          </div>

          {["pending", "running"].includes(job.status) ? (
            <LoadingSpinner label="Validating emails..." />
          ) : null}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ["Valid", job.valid_count],
              ["Invalid", job.invalid_count],
              ["Risky", job.risky_count],
              ["Unknown", job.unknown_count],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl bg-slate-50 px-3 py-3 text-center">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {label}
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-slate-900">{value}</p>
              </div>
            ))}
          </div>

          {job.error_message ? (
            <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {job.error_message}
            </p>
          ) : null}

          {job.download_ready ? (
            <button
              type="button"
              className="btn-primary inline-flex"
              onClick={() => {
                void downloadBulkResults(
                  job.job_id,
                  `validated_${job.filename.replace(/\.csv$/i, "")}.csv`
                ).catch((err) =>
                  setError(err instanceof Error ? err.message : "Download failed")
                );
              }}
            >
              Download results CSV
            </button>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
