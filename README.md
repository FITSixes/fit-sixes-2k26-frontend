# FIT Sixes 2K26

Standalone event landing page based on the approved `design-share/fit-sixes-2k26-design-final.html`. The page includes the scroll-driven stadium hero, seven-photo ring, event statistics, gallery, past winners and 2025 partners.

## Run locally

Use Node.js 22.12 or newer and run these commands from this folder.

```sh
npm ci
npm run dev
```

For a production build, run `npm run build`. The resulting `dist/` directory can be served by a static host such as Cloudflare Pages. Run `npm run preview` to inspect the build locally.

## Edit the page

- `index.html` contains the page sections, navigation and stadium artwork.
- `src/site.css` sets the layout, responsive styles and motion preferences.
- `src/main.js` handles the hero animation, countdown, photo ring, winners and partners.
- `public/images/` and `public/fonts/` contain the local artwork and fonts. Font licenses are included alongside the fonts.

The date is pending. Once confirmed, update the date badge and countdown label in `index.html` and set `EVENT_DATE` in `src/main.js` with the event time and UTC offset. Login, sign-up and registration currently point to the registration section, as in the approved preview.
