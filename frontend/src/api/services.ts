import type { StatsResponse, VerifyResponse } from "../types";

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
    throw new Error(typeof detail === "string" ? detail : "Request failed");
  }
  return response.json() as Promise<T>;
}

export type FinderCandidate = {
  email: string;
  pattern: string;
  status: string;
  score: number;
  risk: string;
  syntax_valid: boolean;
  domain_valid: boolean;
  mx_valid: boolean;
  smtp_status: string;
  reason: string | null;
};

export type FinderResponse = {
  ok: boolean;
  domain: string;
  candidates: FinderCandidate[];
  note: string;
};

export type ServerTestResponse = {
  domain: string;
  score: number;
  grade: string;
  mx: { ok: boolean; hosts: Array<{ host: string; preference: number }> };
  spf: { ok: boolean; records: string[] };
  dkim: { ok: boolean; selectors: Array<{ selector: string; record: string }> };
  dmarc: {
    ok: boolean;
    records: string[];
    policy: Record<string, string | null>;
  };
  issues: string[];
};

export type BlacklistResponse = {
  target: string;
  ip: string | null;
  resolved_from?: string | null;
  listed: Array<{ zone: string; codes: string }>;
  clean: string[];
  unknown: string[];
  listed_count: number;
  summary: string;
};

export type DmarcResponse = {
  domain: string;
  present: boolean;
  policy: Record<string, string | null>;
  records: string[];
  recommendations: string[];
};

export type ActivityResponse = {
  email: string;
  activity_score: number;
  band: string;
  signals: string[];
  validation_status: string;
  validation_score: number;
  disclaimer: string;
};

export async function runServerTest(domain: string): Promise<ServerTestResponse> {
  return request("/api/v1/services/server-test", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ domain }),
  });
}

export async function runDmarcCheck(domain: string): Promise<DmarcResponse> {
  return request("/api/v1/services/dmarc", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ domain }),
  });
}

export async function runBlacklistCheck(target: string): Promise<BlacklistResponse> {
  return request("/api/v1/services/blacklist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target }),
  });
}

export async function runEmailFinder(input: {
  first_name: string;
  last_name: string;
  domain: string;
}): Promise<FinderResponse> {
  return request("/api/v1/services/finder", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
}

export async function runActivityEstimate(email: string): Promise<ActivityResponse> {
  return request("/api/v1/services/activity", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export async function verifyForScoring(email: string): Promise<VerifyResponse> {
  return request("/api/v1/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export async function fetchDeliverabilityStats(): Promise<StatsResponse> {
  return request("/api/v1/stats");
}
