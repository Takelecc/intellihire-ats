import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import MatchBadge from "../components/MatchBadge";
import { useToast } from "../components/Toast";
import { usePermissions } from "../hooks/usePermissions";
import type { Application, ApplicationStage } from "../types";
import { STAGES, STAGE_LABELS } from "../types";

export default function Pipeline() {
  const { canEdit } = usePermissions();
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<{ id: number; title: string }[]>([]);
  const [search, setSearch] = useState("");
  const [filterStage, setFilterStage] = useState<ApplicationStage | "">("");
  const [filterJob, setFilterJob] = useState<number | "">("");
  const [minScore, setMinScore] = useState("");
  const [error, setError] = useState("");
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropTarget, setDropTarget] = useState<ApplicationStage | null>(null);
  const draggedRef = useRef(false);
  const { showToast } = useToast();

  const load = () =>
    api
      .getApplications({
        q: search || undefined,
        stage: filterStage || undefined,
        job_id: filterJob || undefined,
        min_score: minScore ? Number(minScore) : undefined,
      })
      .then(setApplications)
      .catch((e) => setError(e.message));

  useEffect(() => {
    async function init() {
      try {
        await api.recalculateScores();
      } catch {
        // Backend may be unavailable on first load
      }
      api.getJobs().then((data) => setJobs(data.map((j) => ({ id: j.id, title: j.title }))));
      load();
    }
    init();
  }, []);

  useEffect(() => {
    load();
  }, [search, filterStage, filterJob, minScore]);

  async function moveStage(appId: number, stage: ApplicationStage) {
    try {
      await api.updateApplicationStage(appId, stage);
      setApplications((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, stage } : app)),
      );
      showToast(`Moved to ${STAGE_LABELS[stage]}`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update stage", "error");
    }
  }

  function handleDragStart(appId: number) {
    draggedRef.current = false;
    setDraggingId(appId);
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDropTarget(null);
    setTimeout(() => {
      draggedRef.current = false;
    }, 0);
  }

  function handleDragOver(e: React.DragEvent, stage: ApplicationStage) {
    if (!canEdit) return;
    e.preventDefault();
    draggedRef.current = true;
    setDropTarget(stage);
  }

  function handleDrop(e: React.DragEvent, stage: ApplicationStage) {
    if (!canEdit) return;
    e.preventDefault();
    const appId = Number(e.dataTransfer.getData("application/id"));
    if (appId) moveStage(appId, stage);
    handleDragEnd();
  }

  const byStage = STAGES.reduce(
    (acc, stage) => {
      acc[stage] = applications.filter((a) => a.stage === stage);
      return acc;
    },
    {} as Record<ApplicationStage, Application[]>,
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold">Pipeline</h2>
        <p className="mt-1 text-muted">
          {canEdit ? "Drag candidates between hiring stages" : "View candidates across hiring stages"}
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-surface-border bg-surface-raised p-4 md:grid-cols-4">
        <input
          placeholder="Search candidate or job..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
        />
        <select
          value={filterStage}
          onChange={(e) => setFilterStage(e.target.value as ApplicationStage | "")}
          className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none"
        >
          <option value="">All stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>{STAGE_LABELS[s]}</option>
          ))}
        </select>
        <select
          value={filterJob}
          onChange={(e) => setFilterJob(e.target.value ? Number(e.target.value) : "")}
          className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none"
        >
          <option value="">All jobs</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>{j.title}</option>
          ))}
        </select>
        <input
          type="number"
          placeholder="Min match %"
          min={0}
          max={100}
          value={minScore}
          onChange={(e) => setMinScore(e.target.value)}
          className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
        />
      </div>

      <div className="grid gap-4 overflow-x-auto lg:grid-cols-6">
        {STAGES.map((stage) => (
          <div
            key={stage}
            onDragOver={(e) => handleDragOver(e, stage)}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(e) => handleDrop(e, stage)}
            className={`min-w-[200px] rounded-xl border p-3 transition-colors ${
              dropTarget === stage
                ? "border-accent bg-accent/5"
                : "border-surface-border bg-surface-raised"
            }`}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">{STAGE_LABELS[stage]}</h3>
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted">
                {byStage[stage].length}
              </span>
            </div>
            <div className="space-y-2">
              {byStage[stage].map((app) => (
                <div
                  key={app.id}
                  draggable={canEdit}
                  onDragStart={(e) => {
                    if (!canEdit) return;
                    e.dataTransfer.setData("application/id", String(app.id));
                    handleDragStart(app.id);
                  }}
                  onDragEnd={handleDragEnd}
                  className={`rounded-lg border border-surface-border bg-surface p-3 ${
                    draggingId === app.id ? "opacity-50" : ""
                  }`}
                >
                  <p className="text-sm font-medium">{app.candidate_name}</p>
                  <p className="text-xs text-muted">{app.job_title}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <MatchBadge score={app.match_score} />
                    {canEdit ? (
                      <select
                        value={app.stage}
                        onChange={(e) =>
                          moveStage(app.id, e.target.value as ApplicationStage)
                        }
                        className="rounded border border-surface-border bg-surface-raised px-1 py-0.5 text-xs outline-none"
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {STAGE_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-xs text-muted">{STAGE_LABELS[app.stage]}</span>
                    )}
                  </div>
                  {app.notes && (
                    <p className="mt-2 text-xs text-muted line-clamp-2">{app.notes}</p>
                  )}
                  <Link
                    to={`/applications/${app.id}`}
                    draggable={false}
                    onClick={(e) => e.stopPropagation()}
                    className="mt-2 inline-block text-xs text-accent hover:underline"
                  >
                    View details & notes →
                  </Link>
                </div>
              ))}
              {byStage[stage].length === 0 && canEdit && (
                <p className="py-4 text-center text-xs text-muted">Drop here</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
