"use client";

import { Fragment, useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetchPaginated } from "@/lib/api";
import type { ApiPagination, AuditLog } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  PaginationBar,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "./AdminUi";
import { formatDateTime, getErrorMessage } from "./admin-utils";

export function CmsAuditLogsTab() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [pagination, setPagination] = useState<ApiPagination | null>(null);
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");
  const [actorId, setActorId] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        params.set("page", String(targetPage));
        params.set("limit", "20");
        if (entityType.trim()) {
          params.set("entityType", entityType.trim().toLowerCase());
        }
        if (action.trim()) params.set("action", action.trim().toUpperCase());
        if (actorId.trim()) params.set("actorId", actorId.trim());

        const res = await apiFetchPaginated<AuditLog>(
          `/api/v1/admin/audit-logs?${params.toString()}`,
          { method: "GET" },
        );
        setLogs(res.data);
        setPagination(res.pagination);
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load audit logs."));
      } finally {
        setLoading(false);
      }
    },
    [entityType, action, actorId],
  );

  useEffect(() => {
    void loadLogs(page);
  }, [loadLogs, page]);

  const handleFilter = (event: FormEvent) => {
    event.preventDefault();
    if (page !== 1) {
      setPage(1);
    } else {
      void loadLogs(1);
    }
  };

  const handleReset = () => {
    setEntityType("");
    setAction("");
    setActorId("");
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      <form
        onSubmit={handleFilter}
        className="grid gap-3 rounded-2xl border border-azure/15 bg-white p-4 shadow-xs sm:grid-cols-4"
      >
        <input
          type="text"
          placeholder="Entity type (e.g. TEAM, EVENT_CONFIG)"
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          className={adminInputClass}
        />
        <input
          type="text"
          placeholder="Action (e.g. TEAM_APPROVED)"
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className={adminInputClass}
        />
        <input
          type="text"
          placeholder="Actor User ID"
          value={actorId}
          onChange={(e) => setActorId(e.target.value)}
          className={adminInputClass}
        />
        <div className="flex gap-2">
          <button type="submit" className={adminPrimaryBtnClass}>
            Apply
          </button>
          <button
            type="button"
            onClick={handleReset}
            className={adminSecondaryBtnClass}
          >
            Reset
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-azure/15 bg-white shadow-xs">
        {loading ? (
          <LoadingState label="Loading audit logs..." />
        ) : logs.length === 0 ? (
          <p className="p-6 text-sm text-slate">No audit logs found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-pale/60 text-xs font-semibold text-slate uppercase">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">IP</th>
                  <th className="px-4 py-3 text-right">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-azure/10">
                {logs.map((log) => {
                  const expanded = expandedId === log.id;
                  return (
                    <Fragment key={log.id}>
                      <tr className="hover:bg-pale/25">
                        <td className="px-4 py-3 text-xs whitespace-nowrap text-slate">
                          {formatDateTime(log.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-semibold text-text">
                            {log.actorName || log.actorUserId || "System"}
                          </p>
                          {log.actorEmail && (
                            <p className="text-slate">{log.actorEmail}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-azure">
                          {log.action}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <span className="font-semibold text-text">
                            {log.entityType}
                          </span>
                          <p className="font-mono text-[11px] text-slate">
                            {log.entityId}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate">
                          {log.ipAddress || "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedId(expanded ? null : log.id)
                            }
                            className="rounded-md border border-azure/25 px-2.5 py-1 text-xs font-semibold text-azure hover:bg-pale"
                          >
                            {expanded ? "Hide Diff" : "View Diff"}
                          </button>
                        </td>
                      </tr>
                      {expanded && (
                        <tr key={`${log.id}-diff`} className="bg-pale/30">
                          <td colSpan={6} className="p-4">
                            <div className="grid gap-4 md:grid-cols-2">
                              <div>
                                <p className="mb-1 text-xs font-semibold text-slate uppercase">
                                  Before State
                                </p>
                                <pre className="max-h-60 overflow-auto rounded-lg bg-night p-3 text-xs text-ice">
                                  {log.beforeState
                                    ? JSON.stringify(log.beforeState, null, 2)
                                    : "null"}
                                </pre>
                              </div>
                              <div>
                                <p className="mb-1 text-xs font-semibold text-slate uppercase">
                                  After State
                                </p>
                                <pre className="max-h-60 overflow-auto rounded-lg bg-night p-3 text-xs text-ice">
                                  {log.afterState
                                    ? JSON.stringify(log.afterState, null, 2)
                                    : "null"}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <PaginationBar
          pagination={pagination}
          onPageChange={setPage}
          disabled={loading}
        />
      </div>
    </div>
  );
}
