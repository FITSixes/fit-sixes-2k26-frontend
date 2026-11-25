# FIT Sixes 2K26

Event landing page for FIT Sixes 2K26, built with Next.js (App Router), TypeScript, Tailwind CSS v4 and GSAP. The page includes the scroll-driven stadium hero, the 3D photo ring, event statistics, gallery, past winners and 2025 partners.

## Run locally

Use Node.js 20.9 or newer and run these commands from this folder.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build`, then `npm start`. Run `npm run typecheck` to check types.

## Deploy to Vercel

Import the repository in Vercel. It detects Next.js automatically, and no settings need changing.

## Edit the page

- `src/lib/data.ts` holds the content: event date, gallery photos, ring photos, winners, partners, stats and nav links.
- `src/app/page.tsx` puts the sections together. Each section is a component in `src/components/`.
- `src/app/globals.css` sets the Tailwind theme (colours, fonts, animations), the `tablet` (≤1040px) and `phone` (≤760px) breakpoints, and a few custom utilities.
- GSAP drives the hero ball flight (`Hero.tsx`), the gallery parallax (`Gallery.tsx`) and the stat counters (`Stats.tsx`), using ScrollTrigger and `@gsap/react`.
- `public/images/` contains the artwork. Fonts and their licenses are in `src/app/fonts/` and are loaded with `next/font/local`.

The date is pending. Once it is confirmed, set `EVENT_DATE` in `src/lib/data.ts` with the event time and UTC offset, and update the "Date announcing soon" badge in `src/components/Hero.tsx`. Login, sign-up and registration currently point to the registration section.
