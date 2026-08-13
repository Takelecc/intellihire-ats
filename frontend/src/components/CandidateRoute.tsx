import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";

export default function CandidateRoute() {
  const { token, loading, isCandidate } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface text-muted">
        Loading...
      </div>
    );
  }

  if (!token) {
    return <Navigate to="/portal/login" replace />;
  }

  if (!isCandidate) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
