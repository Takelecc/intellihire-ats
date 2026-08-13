import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import JobForm, { emptyJobForm, toDateInputValue, type JobFormData } from "../components/JobForm";
import { useToast } from "../components/Toast";
import { usePermissions } from "../hooks/usePermissions";

export default function JobDetail() {
  const { canEdit } = usePermissions();
  const { id } = useParams<{ id: string }>();
  const jobId = Number(id);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState<JobFormData>(emptyJobForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id || Number.isNaN(jobId)) return;
    setLoading(true);
    api
      .getJob(jobId)
      .then((job) => {
        setForm({
          title: job.title,
          department: job.department,
          location: job.location,
          description: job.description,
          requirements: job.requirements,
          required_skills: job.required_skills,
          status: job.status,
          active_date: toDateInputValue(job.active_date),
          expired_date: toDateInputValue(job.expired_date),
        });
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, jobId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (Number.isNaN(jobId)) return;
    if (form.expired_date && form.active_date && form.expired_date < form.active_date) {
      showToast("Expired date must be on or after active date", "error");
      return;
    }
    setSaving(true);
    try {
      await api.updateJob(jobId, {
        ...form,
        active_date: form.active_date || null,
        expired_date: form.expired_date || null,
      });
      showToast("Job updated successfully", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update job", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this job? This cannot be undone.")) return;
    try {
      await api.deleteJob(jobId);
      showToast("Job deleted", "success");
      navigate("/jobs");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete job", "error");
    }
  }

  if (!id || Number.isNaN(jobId)) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-danger">
        Invalid job ID.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/jobs" className="text-sm text-muted transition-colors hover:text-accent">
            ← Back to Jobs
          </Link>
          <h2 className="mt-2 font-display text-3xl font-bold">
            {canEdit ? "Edit Job" : "Job Details"}
          </h2>
          <p className="mt-1 text-muted">
            {canEdit ? "Update job details and requirements" : "View job details and requirements"}
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={handleDelete}
            className="rounded-lg border border-danger/30 px-4 py-2 text-sm text-danger hover:bg-danger/10"
          >
            Delete Job
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-muted">Loading job...</p>
      ) : (
        <JobForm
          form={form}
          onChange={setForm}
          onSubmit={handleSubmit}
          submitLabel="Save Changes"
          saving={saving}
          readOnly={!canEdit}
        />
      )}
    </div>
  );
}
