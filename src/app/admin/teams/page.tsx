"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { apiFetchPaginated } from "@/lib/api";
import type { ApiPagination, Team } from "@/lib/types";
import {
  ErrorBanner,
  LoadingState,
  PaginationBar,
  StatusBadge,
  adminInputClass,
  adminLabelClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "@/components/admin/AdminUi";
import { TeamDetailDrawer } from "@/components/admin/TeamDetailDrawer";
import {
  DIVISION_OPTIONS,
  TEAM_STATUS_BADGES,
  TEAM_STATUS_OPTIONS,
  formatCurrencyLkr,
  formatDateTime,
  formatDivisionLabel,
  getErrorMessage,
} from "@/components/admin/admin-utils";

export default function AdminTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [pagination, setPagination] = useState<ApiPagination | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>("");
  const [divisionFilter, setDivisionFilter] = useState<string>("");
  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(20);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);

  const loadTeams = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set("status", statusFilter);
      params.set("division", divisionFilter);
      params.set("search", appliedSearch);
      if (pendingOnly) params.set("hasPendingChanges", "true");
      params.set("page", String(page));
      params.set("limit", String(limit));

      const res = await apiFetchPaginated<Team>(
        `/api/v1/admin/teams?${params.toString()}`,
        { method: "GET" },
      );
      setTeams(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load team registrations."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, divisionFilter, appliedSearch, pendingOnly, page, limit]);

  useEffect(() => {
    void loadTeams();
  }, [loadTeams]);

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    setPage(1);
    setAppliedSearch(searchInput.trim());
  };

  const handleResetFilters = () => {
    setStatusFilter("");
    setDivisionFilter("");
    setSearchInput("");
    setAppliedSearch("");
    setPendingOnly(false);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="big text-4xl text-text sm:text-5xl">Team Reviews</h1>
          <p className="mt-1 text-sm text-slate">
            Inspect submitted squads, preview payment slips via 60s signed URLs,
            and record committee verification decisions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadTeams()}
          className={adminSecondaryBtnClass}
        >
          Refresh Queue
        </button>
      </div>

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      <form
        onSubmit={handleSearchSubmit}
        className="grid gap-3 rounded-2xl border border-azure/15 bg-white p-4 shadow-xs md:grid-cols-12"
      >
        <div className="md:col-span-4">
          <label htmlFor="team-search" className={adminLabelClass}>
            Search
          </label>
          <input
            id="team-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Team, organization, code, or captain..."
            className={adminInputClass}
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="team-status-filter" className={adminLabelClass}>
            Status
          </label>
          <select
            id="team-status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className={adminInputClass}
          >
            <option value="">All Statuses</option>
            {TEAM_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="team-division-filter" className={adminLabelClass}>
            Division
          </label>
          <select
            id="team-division-filter"
            value={divisionFilter}
            onChange={(e) => {
              setDivisionFilter(e.target.value);
              setPage(1);
            }}
            className={adminInputClass}
          >
            <option value="">All Divisions</option>
            {DIVISION_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2 md:col-span-2">
          <button type="submit" className={`${adminPrimaryBtnClass} flex-1`}>
            Search
          </button>
          <button
            type="button"
            onClick={handleResetFilters}
            className={adminSecondaryBtnClass}
          >
            Reset
          </button>
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-text md:col-span-12">
          <input
            type="checkbox"
            checked={pendingOnly}
            onChange={(e) => {
              setPendingOnly(e.target.checked);
              setPage(1);
            }}
            className="accent-azure"
          />
          Only teams with changes waiting for approval
        </label>
      </form>

      <div className="overflow-hidden rounded-2xl border border-azure/15 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-azure/15 px-4 py-3">
          <span className="text-sm font-semibold text-text">
            {pagination
              ? `${pagination.total} registration${pagination.total === 1 ? "" : "s"}`
              : `${teams.length} registration${teams.length === 1 ? "" : "s"}`}
          </span>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate">
            Rows:
            <select
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
              className="rounded-md border border-azure/25 bg-white px-2 py-1 text-xs text-text"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
          </label>
        </div>

        {loading ? (
          <LoadingState label="Loading team registrations..." />
        ) : teams.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate">
            No teams match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-pale/60 text-xs font-semibold text-slate uppercase">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Team &amp; Organization</th>
                  <th className="px-4 py-3">Division</th>
                  <th className="px-4 py-3">Captain</th>
                  <th className="px-4 py-3">Fee</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-azure/10">
                {teams.map((team) => {
                  const badge = TEAM_STATUS_BADGES[team.status];
                  return (
                    <tr key={team.id} className="hover:bg-pale/30">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-text">
                        {team.registrationCode || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-text">
                          {team.teamName}
                        </p>
                        <p className="text-xs text-slate">
                          {team.organizationName}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-text">
                        {formatDivisionLabel(team.division)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-semibold text-text">
                          {team.captainName}
                        </p>
                        <p className="text-xs text-slate">
                          {team.captainEmail}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-text">
                        {formatCurrencyLkr(
                          team.planTotalLkr ?? team.feeAmountLkr,
                        )}
                        {team.registrationPlan && (
                          <span className="block font-mono text-[10px] font-bold text-azure">
                            {team.registrationPlan}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          label={badge?.label ?? team.status}
                          className={
                            badge?.className ??
                            "border-slate/30 bg-white text-slate"
                          }
                        />
                        {team.pendingChanges && (
                          <span className="mt-1 block text-xs font-semibold whitespace-nowrap text-amber-800">
                            Changes waiting
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap text-slate">
                        {formatDateTime(team.submittedAt || team.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedTeamId(team.id)}
                          className="rounded-lg bg-azure px-3 py-1.5 text-xs font-semibold text-white hover:bg-ocean"
                        >
                          Inspect / Review
                        </button>
                      </td>
                    </tr>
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

      <TeamDetailDrawer
        teamId={selectedTeamId}
        onClose={() => setSelectedTeamId(null)}
        onReviewed={() => void loadTeams()}
      />
    </div>
  );
}
