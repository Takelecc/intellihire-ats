import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api";
import { useAuth } from "../../components/AuthContext";
import { formatJobDate } from "../../components/jobFormUtils";
import { useToast } from "../../components/Toast";
import type { PortalJob } from "../../types";

export default function PortalJobDetail() {
  const { id } = useParams<{ id: string }>();
  const jobId = Number(id);
  const { isCandidate } = useAuth();
  const { showToast } = useToast();

  const [job, setJob] = useState<PortalJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    notes: "",
    resume: null as File | null,
  });
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id || Number.isNaN(jobId)) return;
    api
      .getPortalJob(jobId)
      .then(setJob)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, jobId]);

  useEffect(() => {
    if (!isCandidate) return;
    api
      .getPortalProfile()
      .then((profile) => {
        setForm((prev) => ({
          ...prev,
          full_name: profile.full_name,
          email: profile.email,
          phone: profile.phone || "",
        }));
      })
      .catch(() => {
        // Profile optional for pre-fill
      });
  }, [isCandidate]);

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!job || !form.resume) {
      showToast("Please upload your resume", "error");
      return;
    }

    setApplying(true);
    try {
      const fd = new FormData();
      fd.append("full_name", form.full_name);
      fd.append("email", form.email);
      if (form.phone) fd.append("phone", form.phone);
      if (form.notes) fd.append("notes", form.notes);
      fd.append("resume", form.resume);

      const app = await api.publicApplyToJob(job.id, fd);
      setMatchScore(Math.round(app.match_score));
      setSubmitted(true);
      showToast("Application submitted!", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Application failed", "error");
    } finally {
      setApplying(false);
    }
  }

  if (!id || Number.isNaN(jobId)) {
    return <p className="text-danger">Invalid job ID.</p>;
  }

  if (loading) return <p className="text-muted">Loading job...</p>;

  if (error || !job) {
    return (
      <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
        {error || "Job not found"}
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="space-y-6">
        <div className="rounded-xl border border-success/30 bg-success/10 p-8 text-center">
          <h2 className="font-display text-2xl font-bold text-success">Application submitted!</h2>
          <p className="mt-2 text-muted">
            Your application for <strong className="text-text">{job.title}</strong> was received.
            {matchScore !== null && ` Match score: ${matchScore}%.`}
          </p>
          <p className="mt-4 text-sm text-muted">
            A recruiter will review your application. You can track status by creating a free account
            with the same email.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/portal/jobs"
              className="rounded-lg border border-surface-border px-4 py-2 text-sm hover:border-accent hover:text-accent"
            >
              Browse more jobs
            </Link>
            {isCandidate ? (
              <Link
                to="/portal/applications"
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim"
              >
                My Applications
              </Link>
            ) : (
              <Link
                to="/portal/register"
                className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim"
              >
                Create account to track status
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/portal/jobs" className="text-sm text-muted hover:text-accent">
        ← Back to jobs
      </Link>

      <div>
        <h2 className="font-display text-3xl font-bold">{job.title}</h2>
        <p className="mt-1 text-muted">
          {job.department} · {job.location}
        </p>
        {(job.active_date || job.expired_date) && (
          <p className="mt-1 text-sm text-muted">
            Active {formatJobDate(job.active_date)}
            {job.expired_date ? ` · Closes ${formatJobDate(job.expired_date)}` : ""}
          </p>
        )}
      </div>

      <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
        <h3 className="text-sm font-semibold">Description</h3>
        <p className="mt-3 whitespace-pre-wrap text-sm text-muted">{job.description}</p>
      </section>

      <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
        <h3 className="text-sm font-semibold">Requirements</h3>
        <p className="mt-3 whitespace-pre-wrap text-sm text-muted">{job.requirements}</p>
        {job.required_skills && (
          <div className="mt-4 flex flex-wrap gap-1">
            {job.required_skills.split(",").map((skill) => (
              <span
                key={skill}
                className="rounded bg-accent/10 px-2 py-0.5 text-xs text-accent"
              >
                {skill.trim()}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
        <h3 className="text-sm font-semibold">Apply for this job</h3>
        <p className="mt-1 text-sm text-muted">
          No account needed — fill in your details and upload a resume. Recruiters will see your
          application immediately.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleApply(e);
          }}
          className="mt-4 grid gap-4 md:grid-cols-2"
        >
          <div>
            <label className="text-xs text-muted" htmlFor="full_name">Full name</label>
            <input
              id="full_name"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="text-xs text-muted" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="text-xs text-muted" htmlFor="phone">Phone (optional)</label>
            <input
              id="phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="text-xs text-muted" htmlFor="resume">Resume (PDF or TXT)</label>
            <input
              id="resume"
              type="file"
              accept=".pdf,.txt"
              required
              onChange={(e) => setForm({ ...form, resume: e.target.files?.[0] ?? null })}
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-accent file:px-3 file:py-1 file:text-white"
            />
          </div>
          <div className="md:col-span-2">
            <label className="text-xs text-muted" htmlFor="notes">Cover note (optional)</label>
            <textarea
              id="notes"
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Brief message to the hiring team..."
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
          <button
            type="submit"
            disabled={applying}
            className="rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-accent-dim disabled:opacity-50 md:col-span-2 md:w-fit"
          >
            {applying ? "Submitting..." : "Submit Application"}
          </button>
        </form>

        {!isCandidate && (
          <p className="mt-4 text-xs text-muted">
            Want to track your application status?{" "}
            <Link to="/portal/register" className="text-accent hover:underline">
              Create a free account
            </Link>{" "}
            with the same email after applying.
          </p>
        )}
      </section>
    </div>
  );
}
