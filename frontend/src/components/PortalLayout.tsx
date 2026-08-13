import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import MobileHeader, { type HeaderNavLink } from "./MobileHeader";
import ThemeToggle from "./ThemeToggle";

const portalLinks: HeaderNavLink[] = [
  { to: "/portal/jobs", label: "Open Jobs" },
  { to: "/portal/applications", label: "My Applications" },
];

function GuestActions({ hasToken, stacked = false }: { hasToken: boolean; stacked?: boolean }) {
  const linkClass = stacked
    ? "block rounded-lg px-4 py-3 text-base text-text hover:bg-surface"
    : "rounded-lg px-3 py-1.5 text-sm text-muted hover:bg-surface hover:text-text";
  const primaryClass = stacked
    ? "block rounded-lg bg-accent px-4 py-3 text-center text-base font-medium text-white hover:bg-accent-dim"
    : "rounded-lg bg-accent px-3 py-1.5 text-sm font-medium text-white hover:bg-accent-dim";

  return (
    <div className={stacked ? "flex flex-col gap-2" : "flex items-center gap-2"}>
      {!stacked && <ThemeToggle />}
      {stacked && (
        <div className="mb-2 flex items-center justify-end">
          <ThemeToggle />
        </div>
      )}
      <Link to="/portal/login" className={linkClass}>
        Sign in
      </Link>
      {!hasToken && (
        <Link to="/portal/register" className={primaryClass}>
          Register
        </Link>
      )}
      <Link to="/login" className={linkClass}>
        Recruiter login
      </Link>
    </div>
  );
}

function CandidateActions({
  fullName,
  onLogout,
  stacked = false,
}: {
  fullName?: string;
  onLogout: () => void;
  stacked?: boolean;
}) {
  return (
    <div className={stacked ? "flex flex-col gap-3" : "flex items-center gap-3"}>
      {stacked ? (
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{fullName}</span>
          <ThemeToggle />
        </div>
      ) : (
        <>
          <ThemeToggle />
          <span className="hidden text-sm text-muted sm:inline">{fullName}</span>
        </>
      )}
      <button
        type="button"
        onClick={onLogout}
        className={`rounded-lg text-sm text-muted hover:bg-surface hover:text-text ${
          stacked ? "w-full py-3 text-left" : "px-3 py-1.5"
        }`}
      >
        Sign out
      </button>
    </div>
  );
}

export default function PortalLayout() {
  const { user, logout, token, isCandidate } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/portal/login");
  }

  const trailing = isCandidate ? (
    <CandidateActions fullName={user?.full_name} onLogout={handleLogout} />
  ) : (
    <GuestActions hasToken={!!token} />
  );

  const mobileTrailing = isCandidate ? (
    <CandidateActions fullName={user?.full_name} onLogout={handleLogout} stacked />
  ) : (
    <GuestActions hasToken={!!token} stacked />
  );

  return (
    <div className="min-h-screen">
      <MobileHeader
        homeTo="/portal/jobs"
        subtitle="Candidate Portal"
        links={portalLinks}
        trailing={trailing}
        mobileTrailing={mobileTrailing}
      />
      <main className="mx-auto max-w-5xl px-4 py-6 md:px-6 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
