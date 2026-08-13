import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import MatchBadge from "../components/MatchBadge";
import StatCard from "../components/StatCard";
import type { AdvancedReport } from "../types";
import { STAGE_LABELS } from "../types";

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max ? (value / max) * 100 : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="font-medium">{value}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-surface">
        <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function Reports() {
  const [report, setReport] = useState<AdvancedReport | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getAdvancedReport().then(setReport).catch((e) => setError(e.message));
  }, []);

  if (error) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-danger">{error}</div>
    );
  }

  if (!report) return <p className="text-muted">Loading reports...</p>;

  const maxFunnel = Math.max(...Object.values(report.stage_funnel), 1);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-3xl font-bold">Reports</h2>
        <p className="mt-1 text-muted">Advanced hiring analytics and upcoming interviews</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Hire Rate" value={`${report.hire_rate}%`} hint={`${report.total_hired} hired`} />
        <StatCard label="Rejection Rate" value={`${report.rejection_rate}%`} hint={`${report.total_rejected} rejected`} />
        <StatCard label="Avg Match Score" value={`${report.avg_match_score}%`} />
        <StatCard
          label="Applications (30d)"
          value={report.recent_applications_30d}
          hint={`${report.avg_days_in_pipeline} avg days in pipeline`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
          <h3 className="font-display text-lg font-semibold">Stage Funnel</h3>
          <div className="mt-4 space-y-3">
            {Object.entries(report.stage_funnel).map(([stage, count]) => (
              <Bar
                key={stage}
                label={STAGE_LABELS[stage as keyof typeof STAGE_LABELS] ?? stage}
                value={count}
                max={maxFunnel}
              />
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
          <h3 className="font-display text-lg font-semibold">By Department</h3>
          <div className="mt-4 space-y-3">
            {Object.entries(report.applications_by_department).length === 0 && (
              <p className="text-sm text-muted">No data yet.</p>
            )}
            {Object.entries(report.applications_by_department).map(([dept, count]) => (
              <Bar key={dept} label={dept} value={count} max={report.total_applications} />
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
        <h3 className="font-display text-lg font-semibold">Performance by Job</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-surface-border text-muted">
                <th className="pb-2 pr-4">Job</th>
                <th className="pb-2 pr-4">Dept</th>
                <th className="pb-2 pr-4">Apps</th>
                <th className="pb-2 pr-4">Hired</th>
                <th className="pb-2 pr-4">Rejected</th>
                <th className="pb-2 pr-4">Avg Match</th>
                <th className="pb-2">Conversion</th>
              </tr>
            </thead>
            <tbody>
              {report.applications_by_job.map((row) => (
                <tr key={row.job_id} className="border-b border-surface-border/50">
                  <td className="py-3 pr-4 font-medium">{row.job_title}</td>
                  <td className="py-3 pr-4 text-muted">{row.department}</td>
                  <td className="py-3 pr-4">{row.applications}</td>
                  <td className="py-3 pr-4 text-success">{row.hired}</td>
                  <td className="py-3 pr-4 text-danger">{row.rejected}</td>
                  <td className="py-3 pr-4">{row.avg_match_score}%</td>
                  <td className="py-3">{row.conversion_rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-surface-border bg-surface-raised p-6">
        <h3 className="font-display text-lg font-semibold">Upcoming Interviews</h3>
        {report.upcoming_interviews.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No interviews scheduled.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {report.upcoming_interviews.map((app) => (
              <Link
                key={app.id}
                to={`/applications/${app.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-surface-border bg-surface p-4 hover:border-accent/50"
              >
                <div>
                  <p className="font-medium">{app.candidate_name}</p>
                  <p className="text-xs text-muted">{app.job_title}</p>
                  <p className="mt-1 text-xs text-accent">
                    {app.interview_at
                      ? new Date(app.interview_at).toLocaleString()
                      : ""}
                    {app.interview_location ? ` · ${app.interview_location}` : ""}
                  </p>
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
