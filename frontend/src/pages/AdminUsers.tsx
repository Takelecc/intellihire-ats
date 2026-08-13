import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../components/AuthContext";
import { useToast } from "../components/Toast";
import { ROLE_LABELS } from "../hooks/usePermissions";
import type { AuthUser, UserRole } from "../types";

const ROLES: UserRole[] = ["admin", "recruiter", "viewer"];

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function load() {
    setLoading(true);
    api
      .getUsers()
      .then(setUsers)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function changeRole(userId: number, role: UserRole) {
    try {
      const updated = await api.updateUserRole(userId, role);
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      showToast(`Role updated to ${ROLE_LABELS[role]}`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update role", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold">User Management</h2>
        <p className="mt-1 text-muted">Assign roles to control who can edit data in IntelliHire</p>
      </div>

      {error && (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-surface-border bg-surface-raised">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-surface-border text-muted">
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Joined</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-muted">
                  Loading users...
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="border-b border-surface-border last:border-0">
                  <td className="px-4 py-3 font-medium">{u.full_name}</td>
                  <td className="px-4 py-3 text-muted">{u.email}</td>
                  <td className="px-4 py-3">
                    <select
                      value={u.role}
                      onChange={(e) => changeRole(u.id, e.target.value as UserRole)}
                      disabled={u.id === currentUser?.id}
                      className="rounded-lg border border-surface-border bg-surface px-3 py-1.5 text-sm outline-none focus:border-accent disabled:opacity-50"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                    {u.id === currentUser?.id && (
                      <span className="ml-2 text-xs text-muted">(you)</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-surface-border bg-surface-raised p-4 text-sm text-muted">
        <p className="font-medium text-text">Role permissions</p>
        <ul className="mt-2 list-inside list-disc space-y-1">
          <li>
            <strong className="text-text">Admin</strong> — full access plus user management
          </li>
          <li>
            <strong className="text-text">Recruiter</strong> — create and edit jobs, candidates, and pipeline
          </li>
          <li>
            <strong className="text-text">Viewer</strong> — read-only access to dashboard, lists, and reports
          </li>
        </ul>
      </div>
    </div>
  );
}
