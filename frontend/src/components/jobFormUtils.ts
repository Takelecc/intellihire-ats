import type { JobStatus } from "../types";

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

export function formatJobDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso.slice(0, 10) + "T00:00:00").toLocaleDateString(undefined, {
    dateStyle: "medium",
  });
}

export interface JobFormData {
  title: string;
  department: string;
  location: string;
  description: string;
  requirements: string;
  required_skills: string;
  status: JobStatus;
  active_date: string;
  expired_date: string;
}

export const emptyJobForm: JobFormData = {
  title: "",
  department: "",
  location: "Remote",
  description: "",
  requirements: "",
  required_skills: "",
  status: "open",
  active_date: todayIsoDate(),
  expired_date: "",
};
