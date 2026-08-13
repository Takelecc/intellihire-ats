import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";
import { formatJobDate } from "../../components/jobFormUtils";
import type { PortalJob } from "../../types";

export default function PortalJobs() {
  const [jobs, setJobs] = useState<PortalJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .getPortalJobs()
      .then(setJobs)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold">Open Jobs</h2>
        <p className="mt-1 text-muted">Anyone can apply — no account required</p>
      </div>

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-muted">Loading jobs...</p>
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-surface-border bg-surface-raised p-8 text-center text-muted">
          No open jobs right now. Check back later.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {jobs.map((job) => (
            <article
              key={job.id}
              className="rounded-xl border border-surface-border bg-surface-raised p-5"
            >
              <h3 className="font-display text-lg font-semibold">{job.title}</h3>
              <p className="text-sm text-muted">
                {job.department} · {job.location}
              </p>
              {(job.active_date || job.expired_date) && (
                <p className="mt-1 text-xs text-muted">
                  Active {formatJobDate(job.active_date)}
                  {job.expired_date ? ` · Closes ${formatJobDate(job.expired_date)}` : ""}
                </p>
              )}
              <p className="mt-3 line-clamp-3 text-sm text-muted">{job.description}</p>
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
              <Link
                to={`/portal/jobs/${job.id}`}
                className="mt-4 inline-block text-sm text-accent hover:underline"
              >
                View & apply →
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
