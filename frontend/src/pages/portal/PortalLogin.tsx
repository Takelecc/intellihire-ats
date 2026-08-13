import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../components/AuthContext";
import ThemeToggle from "../../components/ThemeToggle";
import { useToast } from "../../components/Toast";

export default function PortalLogin() {
  const { portalLogin, token, isCandidate } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  if (token && isCandidate) return <Navigate to="/portal/jobs" replace />;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await portalLogin(email, password);
      showToast("Welcome back!", "success");
      navigate("/portal/jobs");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Login failed", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md rounded-xl border border-surface-border bg-surface-raised p-8 shadow-sm">
        <h1 className="font-display text-2xl font-bold">
          Intelli<span className="text-accent">Hire</span>
        </h1>
        <p className="mt-1 text-sm text-muted">Sign in to browse jobs and track applications</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="text-xs text-muted" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 outline-none focus:border-accent"
            />
          </div>
          <div>
            <label className="text-xs text-muted" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-surface-border bg-surface px-4 py-2 outline-none focus:border-accent"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-accent py-2.5 text-sm font-medium text-white hover:bg-accent-dim disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          New candidate?{" "}
          <Link to="/portal/register" className="text-accent hover:underline">
            Create account
          </Link>
        </p>
        <p className="mt-2 text-center text-sm text-muted">
          Recruiter?{" "}
          <Link to="/login" className="text-accent hover:underline">
            Staff sign in
          </Link>
          {" · "}
          <Link to="/portal/jobs" className="text-accent hover:underline">
            Browse jobs without account
          </Link>
        </p>
      </div>
    </div>
  );
}
