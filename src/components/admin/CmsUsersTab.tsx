"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { User, UserRole } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  SuccessBanner,
  adminInputClass,
} from "./AdminUi";
import { formatDateTime, getErrorMessage } from "./admin-utils";

const ROLES: UserRole[] = ["CAPTAIN", "SCORER", "REVIEWER", "ADMIN"];

export function CmsUsersTab() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<User[]>("/api/v1/admin/users", {
        method: "GET",
      });
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load users."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (targetUser: User, nextRole: UserRole) => {
    if (targetUser.role === nextRole) return;
    if (
      currentUser?.id === targetUser.id &&
      nextRole !== "ADMIN" &&
      !window.confirm(
        "Warning: Changing your own role away from ADMIN will remove your admin privileges. Continue?",
      )
    ) {
      return;
    }

    setUpdatingId(targetUser.id);
    setError(null);
    setSuccess(null);
    try {
      const updated = await apiFetch<User>(
        `/api/v1/admin/users/${targetUser.id}/role`,
        {
          method: "PATCH",
          body: JSON.stringify({ role: nextRole }),
        },
      );
      setUsers((prev) =>
        prev.map((item) =>
          item.id === targetUser.id
            ? { ...item, role: updated?.role ?? nextRole }
            : item,
        ),
      );
      setSuccess(`Updated ${targetUser.fullName}'s role to ${nextRole}.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update user role."));
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePartnerToggle = async (targetUser: User, isPartner: boolean) => {
    setUpdatingId(targetUser.id);
    setError(null);
    setSuccess(null);
    try {
      await apiFetch<unknown>(
        `/api/v1/admin/users/${targetUser.id}/partner`,
        {
          method: "PATCH",
          body: JSON.stringify({ isPartner }),
        },
      );
      setUsers((prev) =>
        prev.map((item) =>
          item.id === targetUser.id ? { ...item, isPartner } : item,
        ),
      );
      setSuccess(
        `${targetUser.fullName} ${isPartner ? "is now" : "is no longer"} a partner account.`,
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update partner status."));
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (roleFilter && u.role !== roleFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.organizationName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <ErrorBanner message={error} onDismiss={() => setError(null)} />
      <SuccessBanner message={success} onDismiss={() => setSuccess(null)} />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-azure/15 bg-white p-4 shadow-xs">
        <div className="flex flex-1 flex-wrap gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, email, or organization..."
            className={`${adminInputClass} max-w-sm`}
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className={`${adminInputClass} max-w-[180px]`}
          >
            <option value="">All Roles</option>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => void loadUsers()}
          className="rounded-lg border border-azure/25 bg-white px-3 py-2 text-xs font-semibold text-text hover:bg-pale"
        >
          Refresh
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-azure/15 bg-white shadow-xs">
        {loading ? (
          <LoadingState label="Loading users..." />
        ) : filteredUsers.length === 0 ? (
          <p className="p-6 text-sm text-slate">No matching users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-pale/60 text-xs font-semibold text-slate uppercase">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3">Verified</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-azure/10">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-pale/25">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-text">
                        {u.fullName}
                        {currentUser?.id === u.id ? " (You)" : ""}
                      </p>
                      <p className="text-xs text-slate">
                        {u.email} · {u.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-text">{u.organizationName}</p>
                      <p className="text-xs text-slate">
                        {u.organizationType}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {u.organizationType === "INDUSTRY" ? (
                        <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-text">
                          <input
                            type="checkbox"
                            disabled={updatingId === u.id}
                            checked={Boolean(u.isPartner)}
                            onChange={(e) =>
                              void handlePartnerToggle(u, e.target.checked)
                            }
                          />
                          Partner
                        </label>
                      ) : (
                        <span className="text-slate">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {u.emailVerifiedAt ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                          Verified
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
                          Unverified
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate">
                      {formatDateTime(u.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Role for ${u.fullName}`}
                        disabled={updatingId === u.id}
                        value={u.role}
                        onChange={(e) =>
                          void handleRoleChange(u, e.target.value as UserRole)
                        }
                        className="rounded-lg border border-azure/25 bg-white px-2.5 py-1.5 text-xs font-semibold text-text focus:border-azure focus:outline-none disabled:opacity-50"
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
