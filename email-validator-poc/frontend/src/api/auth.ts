import { apiRequest, setStoredToken } from "./http";

export type UserRole = "admin" | "user";

export type AuthUser = {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
};

export type TokenResponse = {
  access_token: string;
  token_type: string;
  user: AuthUser;
};

export type UsersListResponse = {
  items: AuthUser[];
  total: number;
};

export type AdminOverview = {
  total_users: number;
  active_users: number;
  admin_users: number;
  disabled_users: number;
  active_sessions: number;
  total_verifications: number;
  total_bulk_jobs: number;
  privacy_admin_can_view_all: boolean;
  database: string;
  app_version: string;
  environment: string;
};

export type AdminSession = {
  id: string;
  user_id: number;
  user_email: string;
  user_role: string;
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
  ip_address: string | null;
  user_agent: string | null;
  is_active: boolean;
};

export type AdminSessionsResponse = {
  items: AdminSession[];
  total: number;
};

export async function login(email: string, password: string): Promise<TokenResponse> {
  const data = await apiRequest<TokenResponse>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  setStoredToken(data.access_token);
  return data;
}

export async function register(
  email: string,
  password: string,
  full_name: string
): Promise<TokenResponse> {
  const data = await apiRequest<TokenResponse>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, full_name }),
  });
  setStoredToken(data.access_token);
  return data;
}

export async function fetchMe(): Promise<AuthUser> {
  return apiRequest<AuthUser>("/api/v1/auth/me");
}

export async function logoutServer(): Promise<void> {
  try {
    await apiRequest<void>("/api/v1/auth/logout", { method: "POST" });
  } catch {
    // Local logout still proceeds if network fails
  }
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  return apiRequest("/api/v1/admin/overview");
}

export async function fetchAdminSessions(activeOnly = true): Promise<AdminSessionsResponse> {
  return apiRequest(`/api/v1/admin/sessions?active_only=${activeOnly}`);
}

export async function revokeAdminSession(sessionId: string): Promise<void> {
  await apiRequest(`/api/v1/admin/sessions/${sessionId}/revoke`, { method: "POST" });
}

export async function listUsers(page = 1, pageSize = 50): Promise<UsersListResponse> {
  return apiRequest(`/api/v1/admin/users?page=${page}&page_size=${pageSize}`);
}

export async function createUser(payload: {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
}): Promise<AuthUser> {
  return apiRequest("/api/v1/admin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateUser(
  userId: number,
  payload: Partial<{ full_name: string; role: UserRole; is_active: boolean; password: string }>
): Promise<AuthUser> {
  return apiRequest(`/api/v1/admin/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}
