"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { DivisionCode, Team } from "@/lib/types";
import {
  ErrorBanner,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "@/components/admin/AdminUi";
import { TeamDetailDrawer } from "@/components/admin/TeamDetailDrawer";
import {
  formatDivisionLabel,
  getErrorMessage,
} from "@/components/admin/admin-utils";
import { FormField, extractFieldErrors } from "@/components/ui/FormField";

const EMPTY_FORM = {
  teamName: "",
  organizationName: "",
  captainName: "",
  captainEmail: "",
  captainPhone: "",
  viceCaptainPhone: "",
};

type Gender = "MENS" | "WOMENS";
type OrganizationType = "INDUSTRY" | "UNIVERSITY";

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold text-text">{label}</legend>
      <div className="flex rounded-xl border border-azure/20 bg-pale p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              value === option.value
                ? "bg-night text-white"
                : "text-text hover:bg-white"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function AdminAddTeamPage() {
  const { user } = useAuth();
  const [gender, setGender] = useState<Gender>("MENS");
  const [type, setType] = useState<OrganizationType>("INDUSTRY");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [added, setAdded] = useState<Team | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (user?.role !== "ADMIN") {
    return <ErrorBanner message="Only admins can add a team." />;
  }

  const field = (name: keyof typeof EMPTY_FORM) => ({
    name,
    value: form[name],
    error: fieldErrors[name],
    onChange: (event: { target: { value: string } }) =>
      setForm((current) => ({ ...current, [name]: event.target.value })),
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFieldErrors({});
    try {
      const division: DivisionCode = `${gender}_${type}`;
      const team = await apiFetch<Team>("/api/v1/admin/teams", {
        method: "POST",
        body: JSON.stringify({ division, ...form }),
      });
      setAdded(team);
      setForm(EMPTY_FORM);
    } catch (err) {
      const errors = extractFieldErrors(err);
      setFieldErrors(errors);
      // An error about a field is shown at that field.
      if (!Object.keys(errors).some((name) => name in EMPTY_FORM)) {
        setError(getErrorMessage(err, "Failed to add the team."));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="big text-4xl text-text sm:text-5xl">Add Team</h1>
        <p className="mt-1 text-sm text-slate">
          Add a team yourself, also after registration has closed. It is
          approved right away and joins the team draw.
        </p>
      </div>

      {added ? (
        <section
          role="status"
          className="rounded-2xl border border-emerald-300 bg-white p-6 shadow-xs"
        >
          <p className="text-sm font-semibold text-emerald-800">
            Team added and approved
          </p>
          <h2 className="big mt-1 text-3xl break-words text-text">
            {added.teamName}
          </h2>
          <p className="mt-1 text-sm text-slate">
            {added.registrationCode} · {formatDivisionLabel(added.division)} ·{" "}
            {added.organizationName}
          </p>
          <p className="mt-4 text-sm text-text">
            {added.captainUserId === user.id
              ? `${added.captainEmail} has no verified account here, so only admins can manage this team.`
              : `The team is linked to the account of ${added.captainEmail}, so the captain can see it after signing in.`}{" "}
            No email was sent.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={adminPrimaryBtnClass}
            >
              Add players or payment slip
            </button>
            <button
              type="button"
              onClick={() => setAdded(null)}
              className={adminSecondaryBtnClass}
            >
              Add another team
            </button>
            <Link href="/admin/draw" className={adminSecondaryBtnClass}>
              Go to Team Draw
            </Link>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-azure/15 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Choice
              label="Category"
              value={gender}
              onChange={setGender}
              options={[
                { value: "MENS", label: "Men's" },
                { value: "WOMENS", label: "Women's" },
              ]}
            />
            <Choice
              label="Team from"
              value={type}
              onChange={setType}
              options={[
                { value: "INDUSTRY", label: "Company" },
                { value: "UNIVERSITY", label: "University" },
              ]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Team name"
              required
              maxLength={100}
              {...field("teamName")}
            />
            <FormField
              label={type === "INDUSTRY" ? "Company name" : "University name"}
              required
              maxLength={150}
              {...field("organizationName")}
            />
            <FormField
              label="Captain name"
              required
              maxLength={120}
              {...field("captainName")}
            />
            <FormField
              label="Captain email"
              type="email"
              required
              {...field("captainEmail")}
            />
            <FormField
              label="Captain phone"
              type="tel"
              required
              {...field("captainPhone")}
            />
            <FormField
              label="Vice-captain phone (optional)"
              type="tel"
              {...field("viceCaptainPhone")}
            />
          </div>

          <ErrorBanner message={error} onDismiss={() => setError(null)} />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-azure/15 pt-5">
            <p className="text-sm text-slate">
              You can add players and the payment slip after this step.
            </p>
            <button
              type="submit"
              disabled={saving}
              className={adminPrimaryBtnClass}
            >
              {saving ? "Adding..." : "Add team"}
            </button>
          </div>
        </form>
      )}

      <TeamDetailDrawer
        teamId={drawerOpen && added ? added.id : null}
        onClose={() => setDrawerOpen(false)}
        onReviewed={() => undefined}
      />
    </div>
  );
}
