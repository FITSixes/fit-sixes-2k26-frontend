import type { Metadata } from "next";
import Link from "next/link";
import { fetchHowToRegisterData } from "@/lib/api";
import { SPONSORSHIP_COORDINATORS } from "@/lib/data";
import { RegistrationDeadlineBanner } from "@/components/RegistrationDeadlineBanner";
import { CoordinatorAvatar } from "@/components/portal/CoordinatorAvatar";
import { MarkdownGuide } from "@/components/portal/MarkdownGuide";
import { PortalPublicHeader } from "@/components/portal/PortalHeader";
import {
  formatDateTime,
  formatFreeTeams,
  formatLkr,
  formatTeamCount,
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
      "Sign up with your university or industry email address and verify it using the link sent to your inbox (check your spam folder if you don't see it).",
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

const GENERAL_INQUIRIES_EMAIL = "itfsu.fitsixes@gmail.com";

const SOCIAL_CHANNELS = [
  {
    label: "Facebook",
    href: "https://web.facebook.com/fitsixes",
    d: "M14 8.5V6.8c0-.8.5-1 1-1h2V2.2h-3c-3 0-4.3 2-4.3 4.3v2H7.5V12h2.2v9.8H14V12h2.7l.4-3.5Z",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/fitsixescricketfiesta",
    d: "M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4Zm4.5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.3-3.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z",
  },
  {
    label: "TikTok",
    href: "https://www.tiktok.com/@fitsixescricketfiesta",
    d: "M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.3 0 .6.04.88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1.04-.1Z",
  },
];

export default async function HowToRegisterPage() {
  const data = await fetchHowToRegisterData();
  const steps =
    data.steps && data.steps.length > 0 ? data.steps : DEFAULT_STEPS;
  const coordinators =
    data.coordinators && data.coordinators.length > 0
      ? data.coordinators
      : SPONSORSHIP_COORDINATORS;
  const generalEmail = data.contactEmail || GENERAL_INQUIRIES_EMAIL;
  const edition = data.editionYear ?? 2026;

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,var(--color-pale)_0%,var(--color-white)_360px)] text-text">
      <PortalPublicHeader active="how-to-register" />

      {/* Hero banner */}
      <section className="bg-night py-14 text-white">
        <div className="wrap flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <h1 className="big text-[clamp(3rem,7vw,5.5rem)] text-white">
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
        <RegistrationDeadlineBanner closeAt={data.registrationCloseAt} />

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
                  <th className="px-5 py-3.5">Teams</th>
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
                      {formatTeamCount(data.teamCounts?.[div.code]) ||
                        (div.maxTeams > 0 ? `${div.maxTeams} teams` : "Open")}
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

        {/* Company registration plans */}
        {data.registrationPlans && data.registrationPlans.length > 0 && (
          <section aria-labelledby="plans-heading">
            <div className="mb-5">
              <h2 id="plans-heading" className="big text-4xl text-night">
                Company Registration Plans
              </h2>
              <p className="mt-1 text-sm text-slate">
                Companies pick one plan, register all its teams together, and
                pay once.
              </p>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-azure/15 bg-white shadow-xs">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-azure/15 bg-pale/70 text-xs font-bold tracking-wider text-deep uppercase">
                    <th className="px-5 py-3.5">Plan</th>
                    <th className="px-5 py-3.5">Men&apos;s Teams</th>
                    <th className="px-5 py-3.5">Women&apos;s Teams</th>
                    <th className="px-5 py-3.5">Total</th>
                    {data.teamCounts && (
                      <th className="px-5 py-3.5">Team Spots</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-azure/10">
                  {data.registrationPlans.map((plan) => (
                    <tr key={plan.code} className="hover:bg-pale/30">
                      <td className="px-5 py-4 font-bold text-night">
                        {plan.label}
                        {plan.includesBronzePartnership && (
                          <span className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold">
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-900">
                              Bronze Partnership included
                            </span>
                            {plan.freeTeams ? (
                              <span className="text-azure">
                                {formatFreeTeams(plan.freeTeams)}
                              </span>
                            ) : null}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-text">{plan.mensTeams}</td>
                      <td className="px-5 py-4 text-text">
                        {plan.womensTeams}
                      </td>
                      <td className="px-5 py-4 font-bold text-azure">
                        {formatLkr(plan.totalFeeLkr)}
                      </td>
                      {data.teamCounts && (
                        <td className="px-5 py-4 text-xs text-text">
                          {[
                            plan.mensTeams > 0 && ["Men's", "MENS_INDUSTRY"],
                            plan.womensTeams > 0 && [
                              "Women's",
                              "WOMENS_INDUSTRY",
                            ],
                          ].map((entry) => {
                            if (!entry) return null;
                            const [label, code] = entry as [string, string];
                            const text = formatTeamCount(
                              data.teamCounts?.[code],
                              true,
                            );
                            return text ? (
                              <p key={code}>
                                <strong>{label}:</strong> {text}
                              </p>
                            ) : null;
                          })}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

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
              Need help with squad eligibility, payment verification,
              sponsorships, or general inquiries? Reach out to the FIT Sixes
              organizing team.
            </p>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex flex-wrap justify-between gap-2 border-b border-azure/10 pb-2">
                <dt className="font-semibold text-slate">General Inquiries</dt>
                <dd className="font-bold text-azure">
                  <a
                    href={`mailto:${generalEmail}`}
                    className="underline decoration-azure/40 underline-offset-2 hover:text-ocean"
                  >
                    {generalEmail}
                  </a>
                </dd>
              </div>
              {data.contactPhone ? (
                <div className="flex flex-wrap justify-between gap-2 border-b border-azure/10 pb-2">
                  <dt className="font-semibold text-slate">Contact Phone</dt>
                  <dd className="font-bold text-night">
                    <a
                      href={`tel:${data.contactPhone.replace(/[^\d+]/g, "")}`}
                      className="text-azure underline decoration-azure/40 underline-offset-2 hover:text-ocean"
                    >
                      {data.contactPhone}
                    </a>
                  </dd>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <dt className="font-semibold text-slate">Official Channels</dt>
                <dd className="flex flex-wrap items-center gap-2">
                  {SOCIAL_CHANNELS.map((social) => (
                    <a
                      key={social.label}
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={social.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-azure/20 bg-pale/60 px-3 py-1.5 text-xs font-semibold text-azure transition hover:bg-azure hover:text-white"
                    >
                      <svg viewBox="0 0 24 24" className="size-3.5 fill-current">
                        <path d={social.d} />
                      </svg>
                      <span>{social.label}</span>
                    </a>
                  ))}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Sponsorship Coordinators */}
        <section aria-labelledby="coordinators-heading">
          <div className="mb-5 text-center sm:text-left">
            <h2 id="coordinators-heading" className="big text-4xl text-night">
              Sponsorship Coordinators
            </h2>
            <p className="mt-1 text-sm text-slate">
              Contact our FIT Sixes {edition} sponsorship &amp; partnership
              coordinators directly for corporate team entries and partner
              inquiries.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            {coordinators.map((coord) => {
              const telHref =
                coord.phoneHref ??
                `tel:${coord.phone.replace(/[^\d+]/g, "")}`;
              return (
                <article
                  key={`${coord.name}-${coord.email}`}
                  className="flex w-full flex-col items-center rounded-2xl border border-azure/15 bg-white p-5 text-center shadow-xs sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.7rem)]"
                >
                  <CoordinatorAvatar src={coord.imageUrl} alt={coord.name} />
                  <h3 className="mt-4 text-lg font-bold text-night">
                    {coord.name}
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold tracking-wide text-azure uppercase">
                    {coord.role}
                  </p>
                  <div className="mt-4 flex w-full flex-col gap-1.5 border-t border-azure/10 pt-3.5">
                    <a
                      href={telHref}
                      className="inline-flex items-center justify-center gap-1.5 text-sm text-text transition-colors hover:text-azure"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        aria-hidden="true"
                        className="size-4 shrink-0 stroke-azure"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3.5 4.5a1 1 0 0 1 1-1h2.2a1 1 0 0 1 .98.8l.45 2.25a1 1 0 0 1-.29.93L6.6 8.72a11.5 11.5 0 0 0 4.68 4.68l1.24-1.24a1 1 0 0 1 .93-.29l2.25.45a1 1 0 0 1 .8.98v2.2a1 1 0 0 1-1 1h-.5C8.55 16.5 3.5 11.45 3.5 5v-.5Z" />
                      </svg>
                      <span className="font-medium">{coord.phone}</span>
                    </a>
                    <a
                      href={`mailto:${coord.email}`}
                      className="inline-flex items-center justify-center gap-1.5 break-all text-sm text-text transition-colors hover:text-azure"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        fill="none"
                        aria-hidden="true"
                        className="size-4 shrink-0 stroke-azure"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
                        <path d="m3.5 6 6.5 4.5L16.5 6" />
                      </svg>
                      <span>{coord.email}</span>
                    </a>
                  </div>
                </article>
              );
            })}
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
