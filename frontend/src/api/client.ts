import type {
  BulkJobCreateResponse,
  BulkJobStatusResponse,
  HistoryResponse,
  StatsResponse,
  VerifyResponse,
} from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (!response.ok) {
    let detail = "Request failed";
    try {
      const data = await response.json();
      detail = data.detail || detail;
      if (Array.isArray(detail)) {
        detail = detail.map((d: { msg?: string }) => d.msg || "Validation error").join(", ");
      }
    } catch {
      detail = response.statusText || detail;
    }
    if (response.status === 429) {
      throw new Error(
        typeof detail === "string" ? detail : "Too many requests. Please wait and try again."
      );
    }
    throw new Error(typeof detail === "string" ? detail : "Request failed");
  }
  return response.json() as Promise<T>;
}

export function getApiBase(): string {
  return API_BASE;
}

export async function verifyEmail(email: string): Promise<VerifyResponse> {
  return request<VerifyResponse>("/api/v1/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export async function getStats(): Promise<StatsResponse> {
  return request<StatsResponse>("/api/v1/stats");
}

export async function getHistory(params: {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
}): Promise<HistoryResponse> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.page_size) query.set("page_size", String(params.page_size));
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  const qs = query.toString();
  return request<HistoryResponse>(`/api/v1/history${qs ? `?${qs}` : ""}`);
}

export async function createBulkJob(file: File): Promise<BulkJobCreateResponse> {
  const form = new FormData();
  form.append("file", file);
  return request<BulkJobCreateResponse>("/api/v1/bulk", {
    method: "POST",
    body: form,
  });
}

export async function getBulkJob(jobId: string): Promise<BulkJobStatusResponse> {
  return request<BulkJobStatusResponse>(`/api/v1/bulk/${jobId}`);
}

export function getBulkDownloadUrl(jobId: string): string {
  return `${API_BASE}/api/v1/bulk/${jobId}/download`;
}

export async function checkHealth(): Promise<{ status: string; smtp_check_enabled: boolean }> {
  return request("/health");
}
