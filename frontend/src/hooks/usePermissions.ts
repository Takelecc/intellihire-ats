import { useAuth } from "../components/AuthContext";
import type { UserRole } from "../types";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  recruiter: "Recruiter",
  viewer: "Viewer",
  candidate: "Candidate",
};

export function usePermissions() {
  const { user } = useAuth();
  const role = user?.role ?? "viewer";

  return {
    role,
    canEdit: role === "admin" || role === "recruiter",
    isAdmin: role === "admin",
    isViewer: role === "viewer",
  };
}
