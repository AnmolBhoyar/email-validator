import type {
  BulkJobCreateResponse,
  BulkJobStatusResponse,
  HistoryResponse,
  StatsResponse,
  VerifyResponse,
} from "../types";
import { apiDownload, apiRequest, getApiBase } from "./http";

export { getApiBase };

export async function verifyEmail(email: string): Promise<VerifyResponse> {
  return apiRequest<VerifyResponse>("/api/v1/verify", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function getStats(): Promise<StatsResponse> {
  return apiRequest<StatsResponse>("/api/v1/stats");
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
  return apiRequest<HistoryResponse>(`/api/v1/history${qs ? `?${qs}` : ""}`);
}

export async function createBulkJob(file: File): Promise<BulkJobCreateResponse> {
  const form = new FormData();
  form.append("file", file);
  return apiRequest<BulkJobCreateResponse>("/api/v1/bulk", {
    method: "POST",
    body: form,
  });
}

export async function getBulkJob(jobId: string): Promise<BulkJobStatusResponse> {
  return apiRequest<BulkJobStatusResponse>(`/api/v1/bulk/${jobId}`);
}

export async function downloadBulkResults(jobId: string, filename: string): Promise<void> {
  await apiDownload(`/api/v1/bulk/${jobId}/download`, filename);
}

/** @deprecated Prefer downloadBulkResults — bare URLs cannot send auth headers */
export function getBulkDownloadUrl(jobId: string): string {
  return `${getApiBase()}/api/v1/bulk/${jobId}/download`;
}

export async function checkHealth(): Promise<{
  status: string;
  smtp_check_enabled: boolean;
  database?: string;
  database_ok?: boolean;
}> {
  return apiRequest("/health");
}
