import { Link, useParams } from "react-router-dom";
import ApplicationDetailPanel from "../components/ApplicationDetailPanel";

export default function ApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const applicationId = Number(id);

  if (!id || Number.isNaN(applicationId)) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger/10 p-6 text-danger">
        Invalid application ID.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/pipeline"
          className="text-sm text-muted transition-colors hover:text-accent"
        >
          ← Back to Pipeline
        </Link>
        <h2 className="mt-2 font-display text-3xl font-bold">Application Details</h2>
        <p className="mt-1 text-muted">Review match score, update stage, and add recruiter notes</p>
      </div>

      <ApplicationDetailPanel applicationId={applicationId} />
    </div>
  );
}
