import { useEffect, useState } from "react";
import { api } from "../api";
import MatchBadge from "./MatchBadge";
import { useToast } from "./Toast";
import { usePermissions } from "../hooks/usePermissions";
import type { ApplicationDetail, ApplicationStage } from "../types";
import { STAGES, STAGE_LABELS } from "../types";

interface Props {
  applicationId: number;
  onUpdate?: (application: ApplicationDetail) => void;
}

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function toDatetimeLocal(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ApplicationDetailPanel({ applicationId, onUpdate }: Props) {
  const { canEdit } = usePermissions();
  const [detail, setDetail] = useState<ApplicationDetail | null>(null);
  const [notes, setNotes] = useState("");
  const [stage, setStage] = useState<ApplicationStage>("applied");
  const [interviewAt, setInterviewAt] = useState("");
  const [interviewLocation, setInterviewLocation] = useState("");
  const [interviewDuration, setInterviewDuration] = useState(60);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { showToast } = useToast();

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .getApplication(applicationId)
      .then((data) => {
        setDetail(data);
        setNotes(data.notes);
        setStage(data.stage);
        setInterviewAt(toDatetimeLocal(data.interview_at));
        setInterviewLocation(data.interview_location || "");
        setInterviewDuration(data.interview_duration_minutes || 60);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [applicationId]);

  async function saveInterview() {
    if (!detail) return;
    setSaving(true);
    try {
      const updated = await api.scheduleInterview(detail.id, {
        interview_at: interviewAt ? new Date(interviewAt).toISOString() : null,
        interview_location: interviewLocation,
        interview_duration_minutes: interviewDuration,
      });
      const next = {
        ...detail,
        ...updated,
        interview_at: updated.interview_at,
        stage: updated.stage,
      };
      setDetail(next);
      setStage(updated.stage);
      onUpdate?.(next);
      showToast("Interview scheduled", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to schedule interview", "error");
    } finally {
      setSaving(false);
    }
  }

  async function saveNotes() {
    if (!detail) return;
    setSaving(true);
    try {
      const updated = await api.updateApplicationNotes(detail.id, notes);
      const next = { ...detail, notes: updated.notes, updated_at: updated.updated_at };
      setDetail(next);
      onUpdate?.(next);
      showToast("Notes saved", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save notes", "error");
    } finally {
      setSaving(false);
    }
  }

  async function saveStage(nextStage: ApplicationStage) {
    if (!detail) return;
    try {
      const updated = await api.updateApplicationStage(detail.id, nextStage, notes);
      const next = {
        ...detail,
        stage: updated.stage,
        notes: updated.notes,
        updated_at: updated.updated_at,
      };
      setDetail(next);
      setStage(updated.stage);
      onUpdate?.(next);
      showToast(`Stage updated to ${STAGE_LABELS[nextStage]}`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update stage", "error");
    }
  }

  if (loading) return <p className="text-muted">Loading application...</p>;

  if (error) {
    return (
      <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
        {error}
      </div>
    );
  }

  if (!detail) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <MatchBadge score={detail.match_score} />
        {canEdit ? (
          <select
            value={stage}
            onChange={(e) => {
              const next = e.target.value as ApplicationStage;
              setStage(next);
              saveStage(next);
            }}
            className="rounded-lg border border-surface-border bg-surface px-3 py-1.5 text-sm outline-none focus:border-accent"
          >
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
        ) : (
          <span className="rounded-lg border border-surface-border bg-surface px-3 py-1.5 text-sm">
            {STAGE_LABELS[stage]}
          </span>
        )}
        <span className="text-xs text-muted">Applied {formatDate(detail.applied_at)}</span>
      </div>

      <p className="text-sm">{detail.match_summary}</p>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-surface-border bg-surface-raised p-4">
          <h3 className="text-sm font-semibold">Candidate</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-xs text-muted">Name</dt>
              <dd className="font-medium">{detail.candidate_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Email</dt>
              <dd>{detail.candidate_email}</dd>
            </div>
            {detail.candidate_phone && (
              <div>
                <dt className="text-xs text-muted">Phone</dt>
                <dd>{detail.candidate_phone}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-muted">Experience</dt>
              <dd>{detail.candidate_experience_years ?? 0} years</dd>
            </div>
          </dl>
          {detail.candidate_skills ? (
            <div className="mt-3 flex flex-wrap gap-1">
              {detail.candidate_skills.split(",").map((skill) => (
                <span
                  key={skill}
                  className="rounded bg-surface px-2 py-0.5 text-xs text-muted"
                >
                  {skill.trim()}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-muted">No skills extracted from resume.</p>
          )}
        </section>

        <section className="rounded-lg border border-surface-border bg-surface-raised p-4">
          <h3 className="text-sm font-semibold">Job</h3>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-xs text-muted">Title</dt>
              <dd className="font-medium">{detail.job_title}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Department</dt>
              <dd>{detail.job_department}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Location</dt>
              <dd>{detail.job_location}</dd>
            </div>
          </dl>
          {detail.job_required_skills ? (
            <div className="mt-3 flex flex-wrap gap-1">
              {detail.job_required_skills.split(",").map((skill) => (
                <span
                  key={skill}
                  className="rounded bg-accent/10 px-2 py-0.5 text-xs text-accent"
                >
                  {skill.trim()}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-muted">No required skills listed.</p>
          )}
        </section>
      </div>

      <section className="rounded-lg border border-surface-border bg-surface-raised p-4">
        <h3 className="text-sm font-semibold">Skill Match Breakdown</h3>
        <div className="mt-3 space-y-2 text-sm">
          {detail.matched_skills.length > 0 && (
            <p className="text-success">Matched: {detail.matched_skills.join(", ")}</p>
          )}
          {detail.missing_skills.length > 0 && (
            <p className="text-warning">Missing: {detail.missing_skills.join(", ")}</p>
          )}
          {detail.matched_skills.length === 0 && detail.missing_skills.length === 0 && (
            <p className="text-muted">No skill requirements defined for this job.</p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
        <h3 className="text-sm font-semibold">Interview Schedule</h3>
        <p className="mt-1 text-xs text-muted">
          Schedule an interview and download a calendar invite (.ics) for Google Calendar or Outlook.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="text-xs text-muted" htmlFor="interview-at">Date & time</label>
            <input
              id="interview-at"
              type="datetime-local"
              value={interviewAt}
              onChange={(e) => setInterviewAt(e.target.value)}
              disabled={!canEdit}
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm outline-none focus:border-accent disabled:opacity-60"
            />
          </div>
          <div>
            <label className="text-xs text-muted" htmlFor="interview-duration">Duration (minutes)</label>
            <input
              id="interview-duration"
              type="number"
              min={15}
              max={480}
              value={interviewDuration}
              onChange={(e) => setInterviewDuration(Number(e.target.value))}
              disabled={!canEdit}
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm outline-none focus:border-accent disabled:opacity-60"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-muted" htmlFor="interview-location">Location / video link</label>
            <input
              id="interview-location"
              placeholder="Office, Zoom link, etc."
              value={interviewLocation}
              onChange={(e) => setInterviewLocation(e.target.value)}
              disabled={!canEdit}
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm outline-none focus:border-accent disabled:opacity-60"
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={saveInterview}
              disabled={saving}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim disabled:opacity-50"
            >
              Save Interview
            </button>
          )}
          {detail.interview_at && (
            <button
              type="button"
              onClick={() => api.downloadInterviewCalendar(detail.id)}
              className="rounded-lg border border-surface-border px-4 py-2 text-sm hover:border-accent hover:text-accent"
            >
              Download .ics
            </button>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
        <label className="text-sm font-semibold" htmlFor="application-notes">
          Recruiter Notes
        </label>
        <p className="mt-1 text-xs text-muted">
          Track interview feedback, screening results, and next steps.
        </p>
        <textarea
          id="application-notes"
          rows={6}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          disabled={!canEdit}
          placeholder="Interview feedback, screening notes, next steps..."
          className="mt-3 w-full rounded-lg border border-surface-border bg-surface px-4 py-3 text-sm outline-none focus:border-accent disabled:opacity-60"
        />
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-muted">Last updated {formatDate(detail.updated_at)}</span>
          {canEdit && (
            <button
              type="button"
              onClick={saveNotes}
              disabled={saving || notes === detail.notes}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Notes"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
