import type { Metadata } from "next";
import Link from "next/link";
import { fetchHowToRegisterData } from "@/lib/api";
import { MarkdownGuide } from "@/components/portal/MarkdownGuide";
import { PortalPublicHeader } from "@/components/portal/PortalHeader";
import {
  formatDateTime,
  formatLkr,
  getDivisionLabel,
} from "@/components/portal/portalUtils";

export const metadata: Metadata = {
  title: "How to Register | FIT Sixes 2K26",
  description:
    "Registration steps, division fees, squad rules, key dates, and bank transfer details for FIT Sixes 2K26.",
};

const DEFAULT_STEPS = [
  {
    stepNumber: 1,
    title: "Create & Verify Your Captain Account",
    description:
      "Sign up with your university or industry email address and verify it using the link sent to your inbox.",
  },
  {
    stepNumber: 2,
    title: "Enter Team Details & Division",
    description:
      "Select your tournament division and provide your team name, organization, and captain contact numbers.",
  },
  {
    stepNumber: 3,
    title: "Build Your 6–8 Player Squad",
    description:
      "Add 6 playing members plus up to 2 optional substitutes, designate 1 team captain, and enter valid NIC / ID numbers.",
  },
  {
    stepNumber: 4,
    title: "Pay Entry Fee & Submit Slip",
    description:
      "Transfer the division entry fee to the official bank account, upload your payment slip (image or PDF up to 5 MB), and submit for committee verification.",
  },
];

export default async function HowToRegisterPage() {
  const data = await fetchHowToRegisterData();
  const steps =
    data.steps && data.steps.length > 0 ? data.steps : DEFAULT_STEPS;
  const edition = data.editionYear ?? 2026;

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,var(--color-pale)_0%,var(--color-white)_360px)] text-text">
      <PortalPublicHeader active="how-to-register" />

      {/* Hero banner */}
      <section className="bg-night py-14 text-white">
        <div className="wrap flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-sky/40 bg-deep px-3.5 py-1 text-xs font-bold tracking-wider text-ice uppercase">
              <span
                className={`size-2 rounded-full ${
                  data.registrationOpen ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              {data.registrationOpen
                ? `FIT Sixes ${edition} Registration Open`
                : `FIT Sixes ${edition} Registration Guide`}
            </span>
            <h1 className="big mt-4 text-[clamp(3rem,7vw,5.5rem)] text-white">
              How to Register
            </h1>
            <p className="mt-3 max-w-2xl text-base text-ice/85">
              Everything captains need to know to enter a squad for the Faculty
              of Information Technology six-a-side cricket tournament at
              University of Moratuwa.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex min-h-[48px] -skew-x-12 items-center border border-white/40 bg-deep px-6 py-3 text-sm font-bold text-white transition hover:border-sky hover:text-sky"
            >
              <span className="skew-x-12">Captain Dashboard</span>
            </Link>
            <Link
              href="/register"
              className="inline-flex min-h-[48px] -skew-x-12 items-center bg-azure px-7 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-sky hover:text-night"
            >
              <span className="skew-x-12">Register Your Team</span>
            </Link>
          </div>
        </div>
      </section>

      <main className="wrap space-y-12 py-12">
        {/* Key Dates */}
        <section aria-labelledby="key-dates-heading">
          <h2
            id="key-dates-heading"
            className="big mb-5 text-4xl text-night"
          >
            Key Dates &amp; Deadlines
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
              <p className="text-xs font-bold tracking-wider text-slate uppercase">
                Registration Opens
              </p>
              <p className="mt-2 text-lg font-bold text-night">
                {formatDateTime(data.registrationOpenAt)}
              </p>
            </div>
            <div className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
              <p className="text-xs font-bold tracking-wider text-slate uppercase">
                Registration Closes
              </p>
              <p className="mt-2 text-lg font-bold text-night">
                {formatDateTime(data.registrationCloseAt)}
              </p>
            </div>
            <div className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs">
              <p className="text-xs font-bold tracking-wider text-slate uppercase">
                Squad Roster Lock
              </p>
              <p className="mt-2 text-lg font-bold text-night">
                {formatDateTime(data.squadLockAt)}
              </p>
              <p className="mt-1 text-xs text-slate">
                Approved squads can be updated until this deadline.
              </p>
            </div>
          </div>
        </section>

        {/* Registration Steps */}
        <section aria-labelledby="steps-heading">
          <h2 id="steps-heading" className="big mb-5 text-4xl text-night">
            Registration Process
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <div
                key={`${step.title}-${index}`}
                className="rounded-2xl border border-azure/15 bg-white p-5 shadow-xs"
              >
                <span className="inline-flex size-8 items-center justify-center rounded-lg bg-azure font-display text-xl font-black text-white">
                  {step.stepNumber ?? index + 1}
                </span>
                <h3 className="mt-3 text-base font-bold text-night">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Divisions Table */}
        <section aria-labelledby="divisions-heading">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="divisions-heading" className="big text-4xl text-night">
                Divisions, Fees &amp; Squad Limits
              </h2>
              <p className="mt-1 text-sm text-slate">
                Entry fees and team caps are configured per tournament division.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-azure/15 bg-white shadow-xs">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-azure/15 bg-pale/70 text-xs font-bold tracking-wider text-deep uppercase">
                  <th className="px-5 py-3.5">Division</th>
                  <th className="px-5 py-3.5">Entry Fee</th>
                  <th className="px-5 py-3.5">Max Teams</th>
                  <th className="px-5 py-3.5">Squad Size</th>
                  <th className="px-5 py-3.5">Playing + Subs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-azure/10">
                {data.divisionsConfig.map((div) => (
                  <tr key={div.code} className="hover:bg-pale/30">
                    <td className="px-5 py-4">
                      <p className="font-bold text-night">
                        {getDivisionLabel(div.code, data.divisionsConfig)}
                      </p>
                      <p className="font-mono text-xs text-slate">{div.code}</p>
                    </td>
                    <td className="px-5 py-4 font-bold text-azure">
                      {formatLkr(div.entryFeeLkr)}
                    </td>
                    <td className="px-5 py-4 font-semibold text-night">
                      {div.maxTeams > 0 ? `${div.maxTeams} teams` : "Open"}
                      {div.waitlistEnabled ? (
                        <span className="ml-2 rounded-full bg-pale px-2 py-0.5 text-[11px] font-semibold text-azure">
                          Waitlist enabled
                        </span>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 text-text">
                      {div.minPlayers}–{div.maxPlayers} players
                    </td>
                    <td className="px-5 py-4 text-text">
                      {div.playingCount} playing + max {div.maxSubstitutes}{" "}
                      substitutes
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Bank Details + Contact Info */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-azure/15 bg-white p-6 shadow-xs">
            <h2 className="big text-3xl text-night">Bank Transfer Details</h2>
            {data.bankDetails ? (
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex flex-wrap justify-between gap-2 border-b border-azure/10 pb-2">
                  <dt className="font-semibold text-slate">Bank Name</dt>
                  <dd className="font-bold text-night">
                    {data.bankDetails.bankName}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 border-b border-azure/10 pb-2">
                  <dt className="font-semibold text-slate">Account Name</dt>
                  <dd className="font-bold text-night">
                    {data.bankDetails.accountName}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 border-b border-azure/10 pb-2">
                  <dt className="font-semibold text-slate">Account Number</dt>
                  <dd className="font-mono text-base font-bold text-azure">
                    {data.bankDetails.accountNumber}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2 border-b border-azure/10 pb-2">
                  <dt className="font-semibold text-slate">Branch</dt>
                  <dd className="font-bold text-night">
                    {data.bankDetails.branch}
                  </dd>
                </div>
                {data.bankDetails.referenceFormat && (
                  <div className="rounded-xl bg-pale/70 p-3 text-xs text-deep">
                    <strong>Reference format:</strong>{" "}
                    {data.bankDetails.referenceFormat}
                  </div>
                )}
              </dl>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-slate">
                Official bank account details for {edition} will be published
                shortly. Once available, captains can transfer the division
                entry fee and upload the deposit or transfer slip inside Step 3
                of the registration wizard.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-azure/15 bg-white p-6 shadow-xs">
            <h2 className="big text-3xl text-night">Organizing Committee</h2>
            <p className="mt-2 text-sm text-slate">
              Need help with squad eligibility, payment verification, or
              division capacity? Reach out to the FIT Sixes organizing team.
            </p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex flex-wrap justify-between gap-2 border-b border-azure/10 pb-2">
                <dt className="font-semibold text-slate">Contact Email</dt>
                <dd className="font-bold text-azure">
                  {data.contactEmail ? (
                    <a
                      href={`mailto:${data.contactEmail}`}
                      className="underline decoration-azure/40 underline-offset-2 hover:text-ocean"
                    >
                      {data.contactEmail}
                    </a>
                  ) : (
                    <span className="font-normal text-slate">
                      To be announced
                    </span>
                  )}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-azure/10 pb-2">
                <dt className="font-semibold text-slate">Contact Phone</dt>
                <dd className="font-bold text-night">
                  {data.contactPhone ? (
                    <a
                      href={`tel:${data.contactPhone}`}
                      className="text-azure underline decoration-azure/40 underline-offset-2 hover:text-ocean"
                    >
                      {data.contactPhone}
                    </a>
                  ) : (
                    <span className="font-normal text-slate">
                      To be announced
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Rules & Markdown Guide */}
        {data.howToRegisterMd.trim() && (
          <section
            aria-labelledby="rules-heading"
            className="rounded-2xl border border-azure/15 bg-white p-6 shadow-xs sm:p-8"
          >
            <h2 id="rules-heading" className="big mb-4 text-4xl text-night">
              Rules &amp; Guidelines
            </h2>
            <MarkdownGuide content={data.howToRegisterMd} />
          </section>
        )}

        {/* Bottom CTA */}
        <section className="rounded-2xl bg-azure px-6 py-10 text-center text-white shadow-sm sm:px-10">
          <h2 className="big text-[clamp(2.6rem,5vw,4.5rem)]">
            Ready to Bring Your Squad?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ice">
            Start your team registration now, save your squad draft at any
            stage, and track approval status from your captain dashboard.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/register"
              className="inline-flex min-h-[48px] -skew-x-12 items-center bg-white px-7 py-3 text-base font-bold text-azure transition hover:bg-ice"
            >
              <span className="skew-x-12">Start Team Registration</span>
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-[48px] -skew-x-12 items-center border border-white/60 px-6 py-3 text-base font-bold text-white transition hover:bg-white/10"
            >
              <span className="skew-x-12">View My Teams</span>
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
