"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";
import type {
  DivisionCode,
  DivisionConfig,
  IdentifierType,
  Player,
  PlayerRole,
  TshirtSize,
} from "@/lib/types";
import {
  IDENTIFIER_TYPE_OPTIONS,
  PLAYER_ROLE_OPTIONS,
  TSHIRT_SIZE_OPTIONS,
  getSquadBounds,
  mapPortalApiError,
  validateSquadDraft,
  type SquadDraftInput,
} from "./portalUtils";

interface SquadRow extends SquadDraftInput {
  _key: string;
}

function defaultIdentifierTypeForDivision(
  division: DivisionCode,
): IdentifierType {
  if (String(division).includes("UNIVERSITY")) return "UNIVERSITY_ID";
  return "NIC";
}

function makeEmptyRow(
  index: number,
  division: DivisionCode,
  captainName?: string,
): SquadRow {
  return {
    _key: `row-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
    fullName: index === 0 && captainName ? captainName : "",
    role: "BATTER",
    isCaptain: index === 0,
    isSubstitute: false,
    identifierType: defaultIdentifierTypeForDivision(division),
    identifierNumber: "",
    jerseyNumber: "",
    tshirtSize: "",
  };
}

function toSquadRows(
  players: Player[] | undefined,
  division: DivisionCode,
  minPlayers: number,
  captainName?: string,
): SquadRow[] {
  if (players && players.length > 0) {
    return players.map((p, idx) => ({
      _key: p.id || `existing-${idx}`,
      fullName: p.fullName,
      role: p.role,
      isCaptain: p.isCaptain,
      isSubstitute: p.isSubstitute,
      identifierType: p.identifierType,
      identifierNumber: p.identifierNumber,
      jerseyNumber:
        p.jerseyNumber !== null && p.jerseyNumber !== undefined
          ? String(p.jerseyNumber)
          : "",
      tshirtSize: p.tshirtSize ?? "",
    }));
  }

  return Array.from({ length: minPlayers }, (_, i) =>
    makeEmptyRow(i, division, captainName),
  );
}

export interface SquadEditorProps {
  teamId: string;
  division: DivisionCode;
  divisionsConfig?: DivisionConfig[];
  initialPlayers?: Player[];
  captainName?: string;
  disabled?: boolean;
  disabledReason?: string;
  submitLabel?: string;
  onSaved?: (players: Player[]) => void;
}

export function SquadEditor({
  teamId,
  division,
  divisionsConfig,
  initialPlayers,
  captainName,
  disabled = false,
  disabledReason,
  submitLabel = "Save Squad Roster",
  onSaved,
}: SquadEditorProps) {
  const bounds = useMemo(
    () => getSquadBounds(division, divisionsConfig),
    [division, divisionsConfig],
  );

  const [rows, setRows] = useState<SquadRow[]>(() =>
    toSquadRows(initialPlayers, division, bounds.minPlayers, captainName),
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setRows(
      toSquadRows(initialPlayers, division, bounds.minPlayers, captainName),
    );
  }, [teamId, initialPlayers, division, bounds.minPlayers, captainName]);

  const validation = useMemo(
    () => validateSquadDraft(rows, bounds),
    [rows, bounds],
  );

  function updateRow(index: number, patch: Partial<SquadRow>) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
    );
  }

  function setCaptainRow(index: number) {
    setErrorMsg(null);
    setSuccessMsg(null);
    setRows((prev) =>
      prev.map((row, idx) => ({
        ...row,
        isCaptain: idx === index,
      })),
    );
  }

  function addPlayer(asSubstitute = false) {
    if (rows.length >= bounds.maxPlayers) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setRows((prev) => [
      ...prev,
      {
        ...makeEmptyRow(prev.length, division),
        isCaptain: prev.every((p) => !p.isCaptain) && prev.length === 0,
        isSubstitute: asSubstitute,
      },
    ]);
  }

  function removePlayer(index: number) {
    if (rows.length <= 1) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setRows((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (next.length > 0 && !next.some((p) => p.isCaptain)) {
        next[0] = { ...next[0], isCaptain: true };
      }
      return next;
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (disabled) return;

    setErrorMsg(null);
    setErrorDetails([]);
    setSuccessMsg(null);

    if (validation.errors.length > 0) {
      setErrorMsg(validation.errors[0]);
      setErrorDetails(validation.errors.slice(1));
      return;
    }

    const payload = rows.map((row) => {
      const jerseyRaw = String(row.jerseyNumber ?? "").trim();
      return {
        fullName: row.fullName.trim(),
        role: row.role as PlayerRole,
        isCaptain: row.isCaptain,
        isSubstitute: row.isSubstitute,
        identifierType: row.identifierType,
        identifierNumber: row.identifierNumber.trim(),
        ...(jerseyRaw !== "" ? { jerseyNumber: Number(jerseyRaw) } : {}),
        ...(row.tshirtSize ? { tshirtSize: row.tshirtSize as TshirtSize } : {}),
      };
    });

    setSaving(true);
    try {
      const result = await apiFetch<
        Player[] | { players?: Player[] }
      >(`/api/v1/teams/${teamId}/players`, {
        method: "PUT",
        body: JSON.stringify({ players: payload }),
      });

      const savedPlayers = Array.isArray(result)
        ? result
        : Array.isArray(result?.players)
          ? result.players
          : payload.map((p, idx) => ({
              id: rows[idx]?._key || `saved-${idx}`,
              teamId,
              ...p,
            }));

      setSuccessMsg(
        `Squad saved (${savedPlayers.length} players).`,
      );
      onSaved?.(savedPlayers);
    } catch (error) {
      const mapped = mapPortalApiError(
        error,
        "Unable to save squad roster. Please review the player details.",
      );
      setErrorMsg(mapped.message);
      setErrorDetails(mapped.details);
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-azure/25 bg-white px-3 py-2 text-sm text-night placeholder:text-slate/60 focus:border-azure focus:outline-none disabled:bg-pale/50 disabled:text-slate";

  return (
    <form onSubmit={handleSave} className="space-y-5">
      {disabled && disabledReason && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          {disabledReason}
        </div>
      )}

      {/* Live squad rules summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-azure/15 bg-pale/60 px-4 py-3 text-xs font-semibold">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 ${
              validation.total >= bounds.minPlayers &&
              validation.total <= bounds.maxPlayers
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            Total: {validation.total} / {bounds.minPlayers}–{bounds.maxPlayers}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 ${
              validation.playing === bounds.playingCount
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            Playing: {validation.playing} / {bounds.playingCount}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 ${
              validation.substitutes <= bounds.maxSubstitutes
                ? "bg-emerald-100 text-emerald-800"
                : "bg-rose-100 text-rose-800"
            }`}
          >
            Substitutes: {validation.substitutes} / max {bounds.maxSubstitutes}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 ${
              validation.captains === 1
                ? "bg-emerald-100 text-emerald-800"
                : "bg-rose-100 text-rose-800"
            }`}
          >
            Captain: {validation.captains === 1 ? "Selected" : "Required (1)"}
          </span>
        </div>

        {!disabled && rows.length < bounds.maxPlayers && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                addPlayer(validation.playing >= bounds.playingCount)
              }
              className="rounded-lg border border-azure bg-white px-3 py-1.5 text-xs font-bold text-azure transition hover:bg-azure hover:text-white"
            >
              + Add {validation.playing >= bounds.playingCount ? "Substitute" : "Player"}
            </button>
          </div>
        )}
      </div>

      {/* Player rows */}
      <div className="space-y-3">
        {rows.map((row, idx) => (
          <div
            key={row._key}
            className={`rounded-xl border p-4 transition ${
              row.isCaptain
                ? "border-azure/45 bg-pale/35"
                : "border-azure/15 bg-white"
            }`}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex size-6 items-center justify-center rounded-full bg-night text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <span className="text-sm font-bold text-night">
                  {row.isSubstitute ? "Substitute Player" : "Playing Squad Member"}
                </span>
                {row.isCaptain && (
                  <span className="rounded-full bg-azure px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">
                    Captain
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-night">
                  <input
                    type="radio"
                    name={`captain-${teamId}`}
                    checked={row.isCaptain}
                    disabled={disabled}
                    onChange={() => setCaptainRow(idx)}
                    className="accent-azure"
                  />
                  Team Captain
                </label>

                <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate">
                  <input
                    type="checkbox"
                    checked={row.isSubstitute}
                    disabled={disabled}
                    onChange={(e) =>
                      updateRow(idx, { isSubstitute: e.target.checked })
                    }
                    className="accent-azure"
                  />
                  Substitute
                </label>

                {!disabled && rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removePlayer(idx)}
                    className="text-rose-600 hover:text-rose-800"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-6">
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={disabled}
                  value={row.fullName}
                  onChange={(e) =>
                    updateRow(idx, { fullName: e.target.value })
                  }
                  placeholder="Player full name"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate">
                  Role *
                </label>
                <select
                  disabled={disabled}
                  value={row.role}
                  onChange={(e) =>
                    updateRow(idx, { role: e.target.value as PlayerRole })
                  }
                  className={inputClass}
                >
                  {PLAYER_ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate">
                  ID Type *
                </label>
                <select
                  disabled={disabled}
                  value={row.identifierType}
                  onChange={(e) =>
                    updateRow(idx, {
                      identifierType: e.target.value as IdentifierType,
                    })
                  }
                  className={inputClass}
                >
                  {IDENTIFIER_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate">
                  ID Number *
                </label>
                <input
                  type="text"
                  required
                  disabled={disabled}
                  value={row.identifierNumber}
                  onChange={(e) =>
                    updateRow(idx, { identifierNumber: e.target.value })
                  }
                  placeholder="e.g. 200123456789"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate">
                    Jersey #
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    disabled={disabled}
                    value={row.jerseyNumber ?? ""}
                    onChange={(e) =>
                      updateRow(idx, { jerseyNumber: e.target.value })
                    }
                    placeholder="7"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate">
                    Tee Size
                  </label>
                  <select
                    disabled={disabled}
                    value={row.tshirtSize ?? ""}
                    onChange={(e) =>
                      updateRow(idx, {
                        tshirtSize: (e.target.value || "") as TshirtSize | "",
                      })
                    }
                    className={inputClass}
                  >
                    <option value="">—</option>
                    {TSHIRT_SIZE_OPTIONS.map((size) => (
                      <option key={size} value={size}>
                        {size}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <p className="font-semibold">{errorMsg}</p>
          {errorDetails.length > 0 && (
            <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-xs">
              {errorDetails.map((detail, i) => (
                <li key={i}>{detail}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {successMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          {successMsg}
        </div>
      )}

      {!disabled && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="text-xs text-slate">
            Note: Player IDs are verified on match day and cannot overlap with
            another active team in the same division.
          </p>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center rounded-lg bg-azure px-6 py-2.5 text-sm font-bold text-white transition hover:bg-ocean disabled:opacity-60"
          >
            {saving ? "Saving Squad..." : submitLabel}
          </button>
        </div>
      )}
    </form>
  );
}
