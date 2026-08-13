import type {
  AdvancedReport,
  Application,
  ApplicationDetail,
  ApplicationFilters,
  AuthUser,
  Candidate,
  CandidateDetail,
  CandidateProfile,
  DashboardStats,
  Job,
  JobStatus,
  MatchResult,
  PortalApplication,
  PortalJob,
  UserRole,
} from "./types";

const BASE = "/api";

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setAuthToken(token: string | null) {
  authToken = token;
}

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

function authHeaders(extra?: HeadersInit): HeadersInit {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (authToken) headers.Authorization = `Bearer ${authToken}`;
  return { ...headers, ...extra };
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== "") qs.set(key, String(val));
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: authHeaders(options?.headers as HeadersInit | undefined),
  });
  if (res.status === 401) {
    onUnauthorized?.();
    throw new Error("Session expired. Please sign in again.");
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    const detail = err.detail;
    throw new Error(typeof detail === "string" ? detail : "Request failed");
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export const api = {
  login: (email: string, password: string) =>
    request<TokenResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (full_name: string, email: string, password: string) =>
    request<TokenResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ full_name, email, password }),
    }),

  me: () => request<AuthUser>("/auth/me"),

  getDashboard: () => request<DashboardStats>("/analytics/dashboard"),
  getAdvancedReport: () => request<AdvancedReport>("/analytics/reports"),

  getJobs: (params?: { q?: string; status?: JobStatus; department?: string }) =>
    request<Job[]>(`/jobs${buildQuery(params ?? {})}`),
  getJob: (id: number) => request<Job>(`/jobs/${id}`),
  createJob: (data: Partial<Job>) =>
    request<Job>("/jobs", { method: "POST", body: JSON.stringify(data) }),
  updateJob: (id: number, data: Partial<Job>) =>
    request<Job>(`/jobs/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteJob: (id: number) => request<void>(`/jobs/${id}`, { method: "DELETE" }),

  getCandidates: (params?: { q?: string; skill?: string; min_experience?: number }) =>
    request<Candidate[]>(`/candidates${buildQuery(params ?? {})}`),
  getCandidate: (id: number) => request<CandidateDetail>(`/candidates/${id}`),
  createCandidate: (data: Partial<Candidate>) =>
    request<Candidate>("/candidates", { method: "POST", body: JSON.stringify(data) }),
  uploadCandidate: (formData: FormData) =>
    fetch(`${BASE}/candidates/upload`, {
      method: "POST",
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      body: formData,
    }).then(async (res) => {
      if (res.status === 401) {
        onUnauthorized?.();
        throw new Error("Session expired. Please sign in again.");
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(err.detail || "Upload failed");
      }
      return res.json() as Promise<Candidate>;
    }),
  deleteCandidate: (id: number) =>
    request<void>(`/candidates/${id}`, { method: "DELETE" }),
  matchCandidate: (candidateId: number, jobId: number) =>
    request<MatchResult>(`/candidates/${candidateId}/match/${jobId}`),

  getApplications: (filters?: ApplicationFilters) =>
    request<Application[]>(
      `/applications${buildQuery((filters ?? {}) as Record<string, string | number | boolean | undefined>)}`,
    ),
  getUpcomingInterviews: () => request<Application[]>("/applications/interviews/upcoming"),
  scheduleInterview: (
    id: number,
    data: {
      interview_at: string | null;
      interview_location: string;
      interview_duration_minutes: number;
    },
  ) =>
    request<Application>(`/applications/${id}/interview`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  downloadInterviewCalendar: async (id: number) => {
    const res = await fetch(`${BASE}/applications/${id}/calendar.ics`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
    });
    if (!res.ok) throw new Error("Failed to download calendar file");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `interview-${id}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  },
  getApplication: (id: number) => request<ApplicationDetail>(`/applications/${id}`),
  createApplication: (data: { job_id: number; candidate_id: number; notes?: string }) =>
    request<Application>("/applications", { method: "POST", body: JSON.stringify(data) }),
  updateApplicationStage: (id: number, stage: string, notes?: string) =>
    request<Application>(`/applications/${id}/stage`, {
      method: "PATCH",
      body: JSON.stringify({ stage, notes }),
    }),
  updateApplicationNotes: (id: number, notes: string) =>
    request<Application>(`/applications/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ notes }),
    }),

  recalculateScores: () =>
    request<{ updated: number }>("/applications/recalculate-scores", { method: "POST" }),

  getUsers: () => request<AuthUser[]>("/users"),
  updateUserRole: (userId: number, role: UserRole) =>
    request<AuthUser>(`/users/${userId}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),

  portalRegister: (full_name: string, email: string, password: string, phone?: string) =>
    request<TokenResponse>("/portal/register", {
      method: "POST",
      body: JSON.stringify({ full_name, email, password, phone: phone || null }),
    }),

  portalLogin: (email: string, password: string) =>
    request<TokenResponse>("/portal/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  getPortalJobs: () => request<PortalJob[]>("/portal/jobs"),
  getPortalJob: (id: number) => request<PortalJob>(`/portal/jobs/${id}`),
  getPortalProfile: () => request<CandidateProfile>("/portal/me"),
  uploadPortalResume: (formData: FormData) =>
    fetch(`${BASE}/portal/me/resume`, {
      method: "POST",
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      body: formData,
    }).then(async (res) => {
      if (res.status === 401) {
        onUnauthorized?.();
        throw new Error("Session expired. Please sign in again.");
      }
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        throw new Error(err.detail || "Upload failed");
      }
      return res.json() as Promise<CandidateProfile>;
    }),
  getPortalApplications: () => request<PortalApplication[]>("/portal/applications"),
  getPortalApplication: (id: number) => request<PortalApplication>(`/portal/applications/${id}`),
  applyToJob: (job_id: number, notes?: string) =>
    request<PortalApplication>("/portal/applications", {
      method: "POST",
      body: JSON.stringify({ job_id, notes: notes || "" }),
    }),

  publicApplyToJob: (jobId: number, formData: FormData) => {
    formData.set("job_id", String(jobId));
    return fetch(`${BASE}/portal/apply`, {
      method: "POST",
      body: formData,
    }).then(async (res) => {
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }));
        const detail = err.detail;
        if (detail === "Not Found") {
          throw new Error(
            "Apply endpoint not available. Restart the backend server (uvicorn) and try again.",
          );
        }
        throw new Error(typeof detail === "string" ? detail : "Application failed");
      }
      return res.json() as Promise<PortalApplication>;
    });
  },
};
