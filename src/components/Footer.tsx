import Link from "next/link";
import type { EventConfig } from "@/lib/types";

const SOCIALS = [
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

export default function Footer({ eventConfig }: { eventConfig: EventConfig }) {
  return (
    <footer className="bg-pale py-[26px] text-text">
      <div className="wrap grid grid-cols-3 items-center gap-5 phone:grid-cols-1 phone:justify-items-center phone:text-center">
        <div>
          <img
            src="/images/it-faculty-students-union.webp"
            alt="IT Faculty Students' Union"
            loading="lazy"
            className="mb-2 h-[68px] w-auto phone:mx-auto"
          />
          <b>Proudly presented by</b>
          <br />
          <small>IT Faculty Students&apos; Union of University of Moratuwa</small>
        </div>

        <div className="flex flex-col items-center gap-1.5 text-center phone:order-first">
          <img src="/images/fit-sixes-mark.webp" alt="FIT Sixes" loading="lazy" className="mx-auto mb-1 w-[150px]" />
          {eventConfig.isPreviewMode === true && eventConfig.previewNoticeText && (
            <small className="text-[0.86rem]">{eventConfig.previewNoticeText}</small>
          )}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[0.9rem] font-semibold">
            <Link href="/how-to-register" className="text-azure hover:underline">
              How to register
            </Link>
            {eventConfig.contactEmail && (
              <a href={`mailto:${eventConfig.contactEmail}`} className="text-slate hover:text-azure hover:underline">
                {eventConfig.contactEmail}
              </a>
            )}
            {eventConfig.contactPhone && (
              <a href={`tel:${eventConfig.contactPhone}`} className="text-slate hover:text-azure hover:underline">
                {eventConfig.contactPhone}
              </a>
            )}
          </div>
        </div>

        <div className="justify-self-end text-center font-display text-[1.7rem] leading-none font-extrabold uppercase phone:justify-self-center">
          Follow us
          <div className="mt-2.5 flex gap-2.5">
            {SOCIALS.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.label}
                className="grid size-[46px] place-items-center rounded-full bg-white text-azure shadow-[0_0_0_1px_rgba(11,127,209,0.22)] hover:bg-azure hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="size-[22px] fill-current">
                  <path d={s.d} />
                </svg>
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
