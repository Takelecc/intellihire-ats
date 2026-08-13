export type JobStatus = "open" | "closed" | "draft";
export type ApplicationStage =
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "hired"
  | "rejected";

export type UserRole = "admin" | "recruiter" | "viewer" | "candidate";

export interface AuthUser {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
}

export interface Job {
  id: number;
  title: string;
  department: string;
  location: string;
  description: string;
  requirements: string;
  required_skills: string;
  status: JobStatus;
  active_date: string | null;
  expired_date: string | null;
  created_at: string;
}

export interface Candidate {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  resume_text: string;
  skills: string;
  experience_years: number;
  created_at: string;
}

export interface CandidateDetail extends Candidate {
  applications: Application[];
}

export interface Application {
  id: number;
  job_id: number;
  candidate_id: number;
  stage: ApplicationStage;
  match_score: number;
  notes: string;
  applied_at: string;
  updated_at: string;
  interview_at: string | null;
  interview_location: string;
  interview_duration_minutes: number;
  job_title?: string;
  candidate_name?: string;
  candidate_email?: string;
}

export interface ApplicationDetail extends Application {
  job_department?: string;
  job_location?: string;
  job_required_skills?: string;
  candidate_phone?: string | null;
  candidate_skills?: string;
  candidate_experience_years?: number;
  matched_skills: string[];
  missing_skills: string[];
  match_summary: string;
}

export interface DashboardStats {
  total_jobs: number;
  open_jobs: number;
  total_candidates: number;
  total_applications: number;
  applications_by_stage: Record<string, number>;
  top_matches: Application[];
}

export interface JobReportRow {
  job_id: number;
  job_title: string;
  department: string;
  applications: number;
  hired: number;
  rejected: number;
  avg_match_score: number;
  conversion_rate: number;
}

export interface AdvancedReport {
  total_applications: number;
  total_hired: number;
  total_rejected: number;
  hire_rate: number;
  rejection_rate: number;
  avg_match_score: number;
  avg_days_in_pipeline: number;
  stage_funnel: Record<string, number>;
  applications_by_job: JobReportRow[];
  applications_by_department: Record<string, number>;
  upcoming_interviews: Application[];
  recent_applications_30d: number;
}

export interface ApplicationFilters {
  q?: string;
  job_id?: number;
  stage?: ApplicationStage;
  min_score?: number;
  max_score?: number;
  has_interview?: boolean;
}

export interface MatchResult {
  candidate_id: number;
  job_id: number;
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  summary: string;
}

export const STAGES: ApplicationStage[] = [
  "applied",
  "screening",
  "interview",
  "offer",
  "hired",
  "rejected",
];

export const STAGE_LABELS: Record<ApplicationStage, string> = {
  applied: "Applied",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Rejected",
};

export interface PortalJob {
  id: number;
  title: string;
  department: string;
  location: string;
  description: string;
  requirements: string;
  required_skills: string;
  active_date: string | null;
  expired_date: string | null;
  created_at: string;
}

export interface PortalApplication {
  id: number;
  job_id: number;
  stage: ApplicationStage;
  match_score: number;
  applied_at: string;
  updated_at: string;
  interview_at: string | null;
  interview_location: string;
  interview_duration_minutes: number;
  job_title: string | null;
  job_department: string | null;
  job_location: string | null;
}

export interface CandidateProfile {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  skills: string;
  experience_years: number;
}
