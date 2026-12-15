"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import type { DivisionConfig, Team } from "@/lib/types";
import { getDivisionLabel, mapPortalApiError } from "./portalUtils";

export function TeamMetadataEditor({
  team,
  divisionsConfig,
  forApproval = false,
  onSaved,
  onCancel,
}: {
  team: Team;
  divisionsConfig?: DivisionConfig[];
  /** The edits wait for an admin: start from the ones already sent. */
  forApproval?: boolean;
  onSaved: (updated: Team) => void;
  onCancel: () => void;
}) {
  const initial = {
    ...team,
    ...(forApproval ? team.pendingChanges?.details : undefined),
  };
  const [teamName, setTeamName] = useState(initial.teamName);
  const [organizationName, setOrganizationName] = useState(
    initial.organizationName,
  );
  const [captainName, setCaptainName] = useState(initial.captainName);
  const [captainEmail, setCaptainEmail] = useState(initial.captainEmail);
  const [captainPhone, setCaptainPhone] = useState(initial.captainPhone);
  const [viceCaptainPhone, setViceCaptainPhone] = useState(
    initial.viceCaptainPhone ?? "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const updated = await apiFetch<Team>(`/api/v1/teams/${team.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          teamName: teamName.trim(),
          organizationName: organizationName.trim(),
          captainName: captainName.trim(),
          captainEmail: captainEmail.trim(),
          captainPhone: captainPhone.trim(),
          viceCaptainPhone: viceCaptainPhone.trim() || null,
        }),
      });
      onSaved(updated);
    } catch (err) {
      setError(
        mapPortalApiError(err, "Failed to update team information.").message,
      );
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-azure/25 bg-white px-3 py-2 text-sm text-night focus:border-azure focus:outline-none";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl border border-azure/20 bg-pale/45 p-4"
    >
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-night">
          Edit Team Info ({getDivisionLabel(team.division, divisionsConfig)})
        </h4>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-semibold text-slate hover:text-night"
        >
          Cancel
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Team Name *
          </label>
          <input
            type="text"
            required
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Organization Name *
          </label>
          <input
            type="text"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Captain Name *
          </label>
          <input
            type="text"
            required
            value={captainName}
            onChange={(e) => setCaptainName(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Captain Email *
          </label>
          <input
            type="email"
            required
            value={captainEmail}
            onChange={(e) => setCaptainEmail(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Captain Phone *
          </label>
          <input
            type="tel"
            required
            value={captainPhone}
            onChange={(e) => setCaptainPhone(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate">
            Vice-Captain Phone
          </label>
          <input
            type="tel"
            value={viceCaptainPhone}
            onChange={(e) => setViceCaptainPhone(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-azure/25 bg-white px-4 py-2 text-xs font-semibold text-slate hover:text-night"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-azure px-4 py-2 text-xs font-bold text-white hover:bg-ocean disabled:opacity-60"
        >
          {saving
            ? "Saving..."
            : forApproval
              ? "Send Changes for Approval"
              : "Save Team Details"}
        </button>
      </div>
    </form>
  );
}
