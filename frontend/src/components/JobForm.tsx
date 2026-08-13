import type { JobStatus } from "../types";
import { type JobFormData } from "./jobFormUtils";

export type { JobFormData };
export { emptyJobForm, formatJobDate, toDateInputValue } from "./jobFormUtils";

interface Props {
  form: JobFormData;
  onChange: (form: JobFormData) => void;
  onSubmit: (e: React.FormEvent) => void;
  submitLabel: string;
  saving?: boolean;
  readOnly?: boolean;
}

const inputClass =
  "rounded-lg border border-surface-border bg-surface px-4 py-2 outline-none focus:border-accent";
const labelClass = "text-xs text-muted";

export default function JobForm({ form, onChange, onSubmit, submitLabel, saving, readOnly }: Props) {
  const disabled = readOnly || saving;
  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-xl border border-surface-border bg-surface-raised p-6 md:grid-cols-2">
      <div>
        <label className={labelClass} htmlFor="job-title">Title</label>
        <input
          id="job-title"
          placeholder="Job title"
          required
          value={form.title}
          onChange={(e) => onChange({ ...form, title: e.target.value })}
          disabled={readOnly}
          className={`mt-1 w-full ${inputClass}`}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="job-department">Department</label>
        <input
          id="job-department"
          placeholder="Department"
          required
          value={form.department}
          onChange={(e) => onChange({ ...form, department: e.target.value })}
          disabled={readOnly}
          className={`mt-1 w-full ${inputClass}`}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="job-location">Location</label>
        <input
          id="job-location"
          placeholder="Location"
          value={form.location}
          onChange={(e) => onChange({ ...form, location: e.target.value })}
          disabled={readOnly}
          className={`mt-1 w-full ${inputClass}`}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="job-status">Status</label>
        <select
          id="job-status"
          value={form.status}
          onChange={(e) => onChange({ ...form, status: e.target.value as JobStatus })}
          disabled={readOnly}
          className={`mt-1 w-full ${inputClass}`}
        >
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="draft">Draft</option>
        </select>
      </div>
      <div>
        <label className={labelClass} htmlFor="job-active-date">Active date</label>
        <input
          id="job-active-date"
          type="date"
          value={form.active_date}
          onChange={(e) => onChange({ ...form, active_date: e.target.value })}
          disabled={readOnly}
          className={`mt-1 w-full ${inputClass}`}
        />
      </div>
      <div>
        <label className={labelClass} htmlFor="job-expired-date">Expired date</label>
        <input
          id="job-expired-date"
          type="date"
          min={form.active_date || undefined}
          value={form.expired_date}
          onChange={(e) => onChange({ ...form, expired_date: e.target.value })}
          disabled={readOnly}
          className={`mt-1 w-full ${inputClass}`}
        />
      </div>
      <div className="md:col-span-2">
        <label className={labelClass} htmlFor="job-skills">Required skills</label>
        <input
          id="job-skills"
          placeholder="Comma-separated, e.g. React, Python, SQL"
          value={form.required_skills}
          onChange={(e) => onChange({ ...form, required_skills: e.target.value })}
          disabled={readOnly}
          className={`mt-1 w-full ${inputClass}`}
        />
      </div>
      <div className="md:col-span-2">
        <label className={labelClass} htmlFor="job-description">Description</label>
        <textarea
          id="job-description"
          placeholder="Job description"
          required
          rows={4}
          value={form.description}
          onChange={(e) => onChange({ ...form, description: e.target.value })}
          disabled={readOnly}
          className={`mt-1 w-full ${inputClass}`}
        />
      </div>
      <div className="md:col-span-2">
        <label className={labelClass} htmlFor="job-requirements">Requirements</label>
        <textarea
          id="job-requirements"
          placeholder="Requirements"
          required
          rows={4}
          value={form.requirements}
          onChange={(e) => onChange({ ...form, requirements: e.target.value })}
          disabled={readOnly}
          className={`mt-1 w-full ${inputClass}`}
        />
      </div>
      {!readOnly && (
        <button
          type="submit"
          disabled={disabled}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim disabled:opacity-50 md:col-span-2 md:w-fit"
        >
          {saving ? "Saving..." : submitLabel}
        </button>
      )}
    </form>
  );
}
