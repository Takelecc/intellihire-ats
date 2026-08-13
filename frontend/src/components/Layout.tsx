import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import MobileHeader, { type HeaderNavLink } from "./MobileHeader";
import ThemeToggle from "./ThemeToggle";
import { ROLE_LABELS, usePermissions } from "../hooks/usePermissions";

const baseLinks: HeaderNavLink[] = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/jobs", label: "Jobs" },
  { to: "/candidates", label: "Candidates" },
  { to: "/pipeline", label: "Pipeline" },
  { to: "/reports", label: "Reports" },
  { to: "/portal/jobs", label: "Public Jobs" },
];

function HeaderActions({
  fullName,
  role,
  onLogout,
  stacked = false,
}: {
  fullName?: string;
  role: string;
  onLogout: () => void;
  stacked?: boolean;
}) {
  const wrap = stacked ? "flex flex-col gap-3" : "flex items-center gap-3";
  return (
    <div className={wrap}>
      <div className={`flex items-center gap-3 ${stacked ? "justify-between" : ""}`}>
        {!stacked && <ThemeToggle />}
        {stacked && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{fullName}</span>
            <ThemeToggle />
          </div>
        )}
        {!stacked && <span className="hidden text-sm text-muted lg:inline">{fullName}</span>}
        <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted">
          {ROLE_LABELS[role as keyof typeof ROLE_LABELS] ?? role}
        </span>
      </div>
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

export default function Layout() {
  const { user, logout } = useAuth();
  const { isAdmin, role } = usePermissions();
  const navigate = useNavigate();

  const links = isAdmin
    ? [...baseLinks, { to: "/admin/users", label: "Users" }]
    : baseLinks;

  function handleLogout() {
    logout();
    navigate("/login");
  }

  const actions = (
    <HeaderActions fullName={user?.full_name} role={role} onLogout={handleLogout} />
  );

  const mobileActions = (
    <HeaderActions
      fullName={user?.full_name}
      role={role}
      onLogout={handleLogout}
      stacked
    />
  );

  return (
    <div className="min-h-screen">
      <MobileHeader
        homeTo="/"
        subtitle="Recruiter Dashboard"
        links={links}
        trailing={actions}
        mobileTrailing={mobileActions}
      />
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">
        <Outlet />
      </main>
    </div>
  );
}
