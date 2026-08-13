import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import MatchBadge from "../../components/MatchBadge";
import type { PortalApplication } from "../../types";
import { STAGE_LABELS } from "../../types";

function stageColor(stage: PortalApplication["stage"]) {
  switch (stage) {
    case "hired":
      return "bg-success/15 text-success";
    case "rejected":
      return "bg-danger/15 text-danger";
    case "interview":
    case "offer":
      return "bg-accent/15 text-accent";
    default:
      return "bg-surface text-muted";
  }
}

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function PortalApplications() {
  const [applications, setApplications] = useState<PortalApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getPortalApplications()
      .then(setApplications)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold">My Applications</h2>
          <p className="mt-1 text-muted">Track where you are in the hiring process</p>
        </div>
        <Link
          to="/portal/jobs"
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-dim"
        >
          Browse Jobs
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-muted">Loading applications...</p>
      ) : applications.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-surface-raised p-8 text-center">
          <p className="text-muted">You haven&apos;t applied to any jobs yet.</p>
          <Link to="/portal/jobs" className="mt-3 inline-block text-sm text-accent hover:underline">
            Find open positions →
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <article
              key={app.id}
              className="rounded-xl border border-surface-border bg-surface-raised p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-semibold">{app.job_title}</h3>
                  <p className="text-sm text-muted">
                    {app.job_department} · {app.job_location}
                  </p>
                  <p className="mt-1 text-xs text-muted">Applied {formatDate(app.applied_at)}</p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${stageColor(app.stage)}`}>
                    {STAGE_LABELS[app.stage]}
                  </span>
                  <MatchBadge score={app.match_score} />
                </div>
              </div>

              <div className="mt-4 rounded-lg border border-surface-border bg-surface p-4 text-sm">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">Status</p>
                <p className="mt-1">
                  Your application is currently in the{" "}
                  <strong className="text-text">{STAGE_LABELS[app.stage]}</strong> stage.
                </p>
                <p className="mt-2 text-xs text-muted">
                  Last updated {formatDate(app.updated_at)}
                </p>
              </div>

              {app.interview_at && (
                <div className="mt-4 rounded-lg border border-accent/30 bg-accent/5 p-4 text-sm">
                  <p className="font-medium text-accent">Interview scheduled</p>
                  <p className="mt-1 text-muted">{formatDate(app.interview_at)}</p>
                  {app.interview_location && (
                    <p className="mt-1 text-muted">{app.interview_location}</p>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
