import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import MatchBadge from "../components/MatchBadge";
import { useToast } from "../components/Toast";
import { usePermissions } from "../hooks/usePermissions";
import type { Candidate, Job, MatchResult } from "../types";

export default function Candidates() {
  const { canEdit } = usePermissions();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [matchResults, setMatchResults] = useState<Record<number, MatchResult>>({});
  const [selectedJob, setSelectedJob] = useState<number>(0);
  const [applyNotes, setApplyNotes] = useState("");
  const [search, setSearch] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [minExp, setMinExp] = useState("");
  const [error, setError] = useState("");
  const { showToast } = useToast();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    resume: null as File | null,
  });

  const load = () => {
    api
      .getCandidates({
        q: search || undefined,
        skill: skillFilter || undefined,
        min_experience: minExp ? Number(minExp) : undefined,
      })
      .then(setCandidates)
      .catch((e) => setError(e.message));
    api.getJobs().then((data) => {
      setJobs(data);
      if (data.length && !selectedJob) setSelectedJob(data[0].id);
    });
  };

  useEffect(() => {
    load();
  }, [search, skillFilter, minExp]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!form.resume) return;

    const fd = new FormData();
    fd.append("full_name", form.full_name);
    fd.append("email", form.email);
    if (form.phone) fd.append("phone", form.phone);
    fd.append("resume", form.resume);

    try {
      await api.uploadCandidate(fd);
      setForm({ full_name: "", email: "", phone: "", resume: null });
      setShowForm(false);
      showToast("Resume uploaded and parsed successfully", "success");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    }
  }

  async function runMatch(candidateId: number) {
    if (!selectedJob) return;
    const result = await api.matchCandidate(candidateId, selectedJob);
    setMatchResults((prev) => ({ ...prev, [candidateId]: result }));
  }

  async function applyCandidate(candidateId: number) {
    if (!selectedJob) return;
    try {
      const app = await api.createApplication({
        job_id: selectedJob,
        candidate_id: candidateId,
        notes: applyNotes.trim() || undefined,
      });
      setError("");
      setApplyNotes("");
      showToast(`Application created — ${app.match_score}% match`, "success");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to apply");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-3xl font-bold">Candidates</h2>
          <p className="mt-1 text-muted">Upload resumes and run AI matching</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim"
          >
            {showForm ? "Cancel" : "+ Add Candidate"}
          </button>
        )}
      </div>

      {canEdit && jobs.length > 0 && (
        <div className="space-y-3 rounded-xl border border-surface-border bg-surface-raised p-4">
          <div className="flex items-center gap-3">
            <label className="text-sm text-muted">Match against job:</label>
            <select
              value={selectedJob}
              onChange={(e) => setSelectedJob(Number(e.target.value))}
              className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none"
            >
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm text-muted" htmlFor="apply-notes">
              Application notes (optional)
            </label>
            <textarea
              id="apply-notes"
              rows={2}
              value={applyNotes}
              onChange={(e) => setApplyNotes(e.target.value)}
              placeholder="Initial screening notes when applying..."
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-surface-border bg-surface-raised p-4 md:grid-cols-3">
        <input
          placeholder="Search name, email, skills..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          placeholder="Filter by skill"
          value={skillFilter}
          onChange={(e) => setSkillFilter(e.target.value)}
          className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <input
          type="number"
          placeholder="Min years experience"
          min={0}
          value={minExp}
          onChange={(e) => setMinExp(e.target.value)}
          className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </div>

      {showForm && (
        <form
          onSubmit={handleUpload}
          className="grid gap-4 rounded-xl border border-surface-border bg-surface-raised p-6 md:grid-cols-2"
        >
          <input
            placeholder="Full name"
            required
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="rounded-lg border border-surface-border bg-surface px-4 py-2 outline-none focus:border-accent"
          />
          <input
            type="email"
            placeholder="Email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-lg border border-surface-border bg-surface px-4 py-2 outline-none focus:border-accent"
          />
          <input
            placeholder="Phone (optional)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="rounded-lg border border-surface-border bg-surface px-4 py-2 outline-none focus:border-accent"
          />
          <input
            type="file"
            accept=".pdf,.txt"
            required
            onChange={(e) =>
              setForm({ ...form, resume: e.target.files?.[0] ?? null })
            }
            className="rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-accent file:px-3 file:py-1 file:text-white"
          />
          <button
            type="submit"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim md:col-span-2 md:w-fit"
          >
            Upload & Parse Resume
          </button>
        </form>
      )}

      <div className="space-y-4">
        {candidates.map((candidate) => {
          const match = matchResults[candidate.id];
          return (
            <article
              key={candidate.id}
              className="rounded-xl border border-surface-border bg-surface-raised p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <Link
                    to={`/candidates/${candidate.id}`}
                    className="font-display text-lg font-semibold hover:text-accent"
                  >
                    {candidate.full_name}
                  </Link>
                  <p className="text-sm text-muted">{candidate.email}</p>
                  <p className="mt-1 text-xs text-muted">
                    {candidate.experience_years} yrs experience
                  </p>
                  <Link
                    to={`/candidates/${candidate.id}`}
                    className="mt-1 inline-block text-xs text-accent hover:underline"
                  >
                    View profile →
                  </Link>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => runMatch(candidate.id)}
                    className="rounded-lg border border-surface-border px-3 py-1.5 text-xs hover:border-accent hover:text-accent"
                  >
                    AI Match
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => applyCandidate(candidate.id)}
                      className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-dim"
                    >
                      Apply to Job
                    </button>
                  )}
                </div>
              </div>

              {candidate.skills && (
                <div className="mt-3 flex flex-wrap gap-1">
                  {candidate.skills.split(",").map((skill) => (
                    <span
                      key={skill}
                      className="rounded bg-surface px-2 py-0.5 text-xs text-muted"
                    >
                      {skill.trim()}
                    </span>
                  ))}
                </div>
              )}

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
            </article>
          );
        })}
      </div>
    </div>
  );
}
