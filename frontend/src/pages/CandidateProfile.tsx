import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import MatchBadge from "../components/MatchBadge";
import { useToast } from "../components/Toast";
import type { CandidateDetail, Job, MatchResult } from "../types";
import { STAGE_LABELS } from "../types";

export default function CandidateProfile() {
  const { id } = useParams<{ id: string }>();
  const candidateId = Number(id);
  const { showToast } = useToast();

  const [candidate, setCandidate] = useState<CandidateDetail | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState(0);
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [showResume, setShowResume] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id || Number.isNaN(candidateId)) return;
    setLoading(true);
    Promise.all([api.getCandidate(candidateId), api.getJobs()])
      .then(([candidateData, jobsData]) => {
        setCandidate(candidateData);
        setJobs(jobsData);
        if (jobsData.length) setSelectedJob(jobsData[0].id);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, candidateId]);

  async function runMatch() {
    if (!selectedJob) return;
    try {
      const result = await api.matchCandidate(candidateId, selectedJob);
      setMatch(result);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Match failed", "error");
    }
  }

  async function applyToJob() {
    if (!selectedJob) return;
    try {
      const app = await api.createApplication({
        job_id: selectedJob,
        candidate_id: candidateId,
      });
      showToast(`Applied — ${app.match_score}% match`, "success");
      const refreshed = await api.getCandidate(candidateId);
      setCandidate(refreshed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to apply", "error");
    }
  }

  if (!id || Number.isNaN(candidateId)) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-danger">
        Invalid candidate ID.
      </div>
    );
  }

  if (loading) return <p className="text-muted">Loading profile...</p>;

  if (error || !candidate) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-danger">
        {error || "Candidate not found."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link to="/candidates" className="text-sm text-muted transition-colors hover:text-accent">
          ← Back to Candidates
        </Link>
        <h2 className="mt-2 font-display text-3xl font-bold">{candidate.full_name}</h2>
        <p className="mt-1 text-muted">Candidate profile</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-surface-border bg-surface-raised p-6 lg:col-span-1">
          <h3 className="font-display text-lg font-semibold">Contact</h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-xs text-muted">Email</dt>
              <dd>{candidate.email}</dd>
            </div>
            {candidate.phone && (
              <div>
                <dt className="text-xs text-muted">Phone</dt>
                <dd>{candidate.phone}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs text-muted">Experience</dt>
              <dd>{candidate.experience_years} years</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Added</dt>
              <dd>{new Date(candidate.created_at).toLocaleDateString()}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-surface-border bg-surface-raised p-6 lg:col-span-2">
          <h3 className="font-display text-lg font-semibold">Skills</h3>
          {candidate.skills ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {candidate.skills.split(",").map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg bg-surface px-3 py-1 text-sm text-muted"
                >
                  {skill.trim()}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">No skills extracted from resume.</p>
          )}

          <button
            type="button"
            onClick={() => setShowResume(!showResume)}
            className="mt-6 text-sm text-accent hover:underline"
          >
            {showResume ? "Hide resume text" : "View resume text"}
          </button>
          {showResume && candidate.resume_text && (
            <pre className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg border border-surface-border bg-surface p-4 text-xs text-muted">
              {candidate.resume_text}
            </pre>
          )}
        </section>
      </div>

      {jobs.length > 0 && (
        <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
          <h3 className="font-display text-lg font-semibold">AI Match</h3>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div>
              <label className="text-xs text-muted" htmlFor="match-job">
                Compare against job
              </label>
              <select
                id="match-job"
                value={selectedJob}
                onChange={(e) => {
                  setSelectedJob(Number(e.target.value));
                  setMatch(null);
                }}
                className="mt-1 block rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none"
              >
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={runMatch}
              className="rounded-lg border border-surface-border px-4 py-2 text-sm hover:border-accent hover:text-accent"
            >
              Run AI Match
            </button>
            <button
              type="button"
              onClick={applyToJob}
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim"
            >
              Apply to Job
            </button>
          </div>
          {match && (
            <div className="mt-4 rounded-lg border border-surface-border bg-surface p-4">
              <div className="flex items-center gap-3">
                <MatchBadge score={match.match_score} />
                <p className="text-sm">{match.summary}</p>
              </div>
              {match.matched_skills.length > 0 && (
                <p className="mt-2 text-xs text-success">
                  Matched: {match.matched_skills.join(", ")}
                </p>
              )}
              {match.missing_skills.length > 0 && (
                <p className="mt-1 text-xs text-warning">
                  Missing: {match.missing_skills.join(", ")}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
        <h3 className="font-display text-lg font-semibold">Applications</h3>
        {candidate.applications.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No applications yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {candidate.applications.map((app) => (
              <Link
                key={app.id}
                to={`/applications/${app.id}`}
                className="flex items-center justify-between rounded-lg border border-surface-border bg-surface p-4 transition-colors hover:border-accent/50"
              >
                <div>
                  <p className="font-medium">{app.job_title}</p>
                  <p className="text-xs text-muted">
                    {STAGE_LABELS[app.stage]} · Applied{" "}
                    {new Date(app.applied_at).toLocaleDateString()}
                  </p>
                  {app.notes && (
                    <p className="mt-1 text-xs text-muted line-clamp-1">{app.notes}</p>
                  )}
                </div>
                <MatchBadge score={app.match_score} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
