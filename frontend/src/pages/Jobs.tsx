import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import JobForm, { emptyJobForm, formatJobDate, type JobFormData } from "../components/JobForm";
import { useToast } from "../components/Toast";
import { usePermissions } from "../hooks/usePermissions";

export default function Jobs() {
  const { canEdit } = usePermissions();
  const [jobs, setJobs] = useState<Awaited<ReturnType<typeof api.getJobs>>>([]);
  const [form, setForm] = useState<JobFormData>(emptyJobForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [error, setError] = useState("");
  const { showToast } = useToast();

  const load = () =>
    api
      .getJobs({
        q: search || undefined,
        status: (statusFilter as "open" | "closed" | "draft") || undefined,
      })
      .then(setJobs)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, [search, statusFilter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.expired_date && form.active_date && form.expired_date < form.active_date) {
      setError("Expired date must be on or after active date");
      return;
    }
    try {
      await api.createJob({
        ...form,
        active_date: form.active_date || null,
        expired_date: form.expired_date || null,
      });
      setForm(emptyJobForm);
      setShowForm(false);
      showToast("Job created", "success");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create job");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-3xl font-bold">Jobs</h2>
          <p className="mt-1 text-muted">Manage open positions</p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim"
          >
            {showForm ? "Cancel" : "+ New Job"}
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          placeholder="Search jobs..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border border-surface-border bg-surface-raised px-4 py-2 text-sm outline-none focus:border-accent"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-surface-border bg-surface-raised px-4 py-2 text-sm outline-none"
        >
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="closed">Closed</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {showForm && (
        <JobForm
          form={form}
          onChange={setForm}
          onSubmit={handleSubmit}
          submitLabel="Create Job"
        />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {jobs.map((job) => (
          <article
            key={job.id}
            className="rounded-xl border border-surface-border bg-surface-raised p-5"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold">{job.title}</h3>
                <p className="text-sm text-muted">
                  {job.department} · {job.location}
                </p>
                {(job.active_date || job.expired_date) && (
                  <p className="mt-1 text-xs text-muted">
                    Active {formatJobDate(job.active_date)}
                    {job.expired_date ? ` · Expires ${formatJobDate(job.expired_date)}` : ""}
                  </p>
                )}
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  job.status === "open"
                    ? "bg-success/15 text-success"
                    : "bg-muted/15 text-muted"
                }`}
              >
                {job.status}
              </span>
            </div>
            <p className="mt-3 line-clamp-2 text-sm text-muted">{job.description}</p>
            {job.required_skills && (
              <div className="mt-3 flex flex-wrap gap-1">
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
            <div className="mt-4 flex gap-3">
              <Link
                to={`/jobs/${job.id}`}
                className="text-xs text-accent hover:underline"
              >
                {canEdit ? "Edit job →" : "View job →"}
              </Link>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => api.deleteJob(job.id).then(load)}
                  className="text-xs text-danger hover:underline"
                >
                  Delete
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
