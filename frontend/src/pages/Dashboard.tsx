import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import MatchBadge from "../components/MatchBadge";
import StatCard from "../components/StatCard";
import type { DashboardStats } from "../types";
import { STAGE_LABELS } from "../types";

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getDashboard().then(setStats).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-danger">
        Failed to load dashboard. Is the backend running? ({error})
      </div>
    );
  }

  if (!stats) {
    return <p className="text-muted">Loading dashboard...</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-bold">Dashboard</h2>
        <p className="mt-1 text-muted">Overview of your hiring pipeline</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Open Jobs" value={stats.open_jobs} hint={`${stats.total_jobs} total`} />
        <StatCard label="Candidates" value={stats.total_candidates} />
        <StatCard label="Applications" value={stats.total_applications} />
        <StatCard
          label="In Interview"
          value={stats.applications_by_stage.interview ?? 0}
          hint="Active interviews"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-border bg-surface-raised p-6">
          <h3 className="font-display text-lg font-semibold">Pipeline Stages</h3>
          <div className="mt-4 space-y-3">
            {Object.entries(stats.applications_by_stage).map(([stage, count]) => (
              <div key={stage} className="flex items-center justify-between">
                <span className="text-sm text-muted">
                  {STAGE_LABELS[stage as keyof typeof STAGE_LABELS] ?? stage}
                </span>
                <div className="flex items-center gap-3">
                  <div className="h-2 w-32 overflow-hidden rounded-full bg-surface">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{
                        width: `${stats.total_applications ? (count / stats.total_applications) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <span className="w-6 text-right text-sm font-medium">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-surface-border bg-surface-raised p-6">
          <h3 className="font-display text-lg font-semibold">Top AI Matches</h3>
          <div className="mt-4 space-y-3">
            {stats.top_matches.length === 0 && (
              <p className="text-sm text-muted">No applications yet.</p>
            )}
            {stats.top_matches.map((app) => (
              <Link
                key={app.id}
                to={`/applications/${app.id}`}
                className="flex items-center justify-between rounded-lg border border-surface-border bg-surface p-3 transition-colors hover:border-accent/50"
              >
                <div>
                  <p className="font-medium">{app.candidate_name}</p>
                  <p className="text-xs text-muted">{app.job_title}</p>
                  {app.notes && (
                    <p className="mt-1 text-xs text-muted line-clamp-1">{app.notes}</p>
                  )}
                </div>
                <MatchBadge score={app.match_score} />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
