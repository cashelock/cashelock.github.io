# Cashelock site

The public site for Cashelock, a privacy-first personal finance app for
Android (`az.cashelock.app`). Static files served by GitHub Pages at
`https://cashelock.github.io/`. That address exists only while a GitHub
organisation named `cashelock` owns this repository. The pages
make no third-party requests: fonts, images, scripts and the app demo are all
served from this repository. The demo itself, once a visitor starts it, asks
the same two hosts as the app for exchange rates.

## Layout

| Path | What it is |
|---|---|
| `index.html` | Landing page, Azerbaijani (the default language) |
| `en/`, `ru/`, `tr/` | Landing page in English, Russian and Turkish |
| `support/`, `<lang>/support/` | Support page: contact address and the common problems. The stores ask for its address |
| `privacy/index.html` | Privacy policy, English and Azerbaijani. The stores and the app link to it |
| `app/` | The app's own web build, shown in the phone when a visitor starts it |
| `assets/site.css` | Colours, type and all styles |
| `assets/site.js` | The three bars, the live app, the month |
| `assets/screens/<lang>/` | App screens (WebP, 880 px wide), light and dark, taken from the build in `app/` |
| `assets/fonts/` | Roboto Flex (one narrow cut), Geist and Space Grotesk, with their OFL licences |
| `assets/og-<lang>.png` | Social preview images, 1200 × 630 |
| `tools/build.py` | Builds every page |
| `tools/i18n/*.json` | All page copy, one file per language |
| `tools/privacy-source.html` | The policy text, generated in the app repository |

## Editing

Every HTML file outside `app/` is generated. Do not edit them by hand.

1. Change copy in `tools/i18n/<lang>.json`. The four files have the same
   keys. Change markup in `tools/build.py`.
2. Run `python tools/build.py` (standard library only).
3. When `site.css` or `site.js` change, bump `ASSET_VERSION` in
   `tools/build.py` so browsers fetch the new files.

The policy text comes from the app repository: run
`scripts/build-privacy-page.py` there, copy its page to
`tools/privacy-source.html`, and build. The support pages take the contact
address from the same file, so it is written in one place.

Rules:

- Every claim must be true of the shipped app. Privacy and security copy is
  checked against the app code (`store/persistence.ts`,
  `services/backupCrypto.ts`, `services/fxRates.ts`, `app.json`).
- The app does use the network: it downloads exchange rates. Never write that
  it makes no requests.
- No ratings, reviews, user counts or certifications unless they are real.
- No Google Play link or badge until the listing is live.
- Keep page links relative, so the site works at a domain root and under a
  project path. The head tags that must be absolute (canonical, hreflang,
  `og:url`, `og:image`) come from `SITE` in `tools/build.py`.

## Design

The three rising bars of the app icon are the page. Each bar carries one
phrase of the tagline and does what the phrase says: Money picks the screen,
Device holds the phone, Control changes the theme, the language and the lock.

- Violet marks what is on the phone. Amber marks the one thing that leaves it,
  the exchange rate request. Neither is used for anything else.
- Roboto Flex at its narrowest width is for headlines and large figures,
  Geist for text, Space Grotesk only inside pieces of the app's own screens.
- The amounts in "One month" add up to the balance on the phone's screen.
  Change one and the other has to follow (`DAYS` in `tools/build.py`,
  `sampleMonth` in `assets/site.js`).
- From 700 to 1099 px the phrases stand beside the phone and the two sets of
  controls share a row under them.
- Below 700 px, and on a phone turned on its side, there is no picture of a
  phone: the visitor's own is the frame. The three bars lie on their side with
  one promise each, and the app opens over the page. The browser's Back closes
  it.
- The pages follow the system theme. The theme buttons (in the header of every
  page) change the page and the phone together, and last until the tab is
  closed. The change goes over the page as the three bars: dark rises, light
  lets it sink. On a phone a theme picked inside the app is the page's theme
  too, so it is still there after closing the app.
- With no theme chosen the app is on "System": it follows the device by itself
  and is not restarted.
- Every page says `color-scheme: only light` when it is light. Without `only`,
  Chrome's "Dark theme for websites" on Android greys a page set to light.
- The lock is opened by the lock button only. A view picked while it is locked
  is shown after unlocking.
- The demo follows the language of the page it is opened from, and its sample
  entries stay inside the current month.

## The live demo (`app/`)

`app/` is an Expo web export of the app repository, built for one fixed base
path. Rebuild it if the site moves. Build it from the released code, so the
demo and the screenshots show only what the shipped app has.

The build here is from app commit `41189ae`. The screens in
`assets/screens/` are photographs of the same build, with the sample month
that `site.js` puts in, so retake them when `app/` changes.

In the app repository, add a temporary, uncommitted `app.config.js`:

```js
module.exports = ({ config }) => ({
  ...config,
  web: { ...config.web, output: "single" },
  experiments: { ...config.experiments, baseUrl: "/app" },
});
```

Run `npx expo export -p web --output-dir <this repo>/app`, then delete
`app.config.js` and run `python tools/build.py`, which adds the Cyrillic
fallback font to `app/index.html`, keeps that page out of search results,
stops the browser from darkening it and mends two things the web build shows
differently from Android (`demo_page`). `/app` is right for a site at a domain
root; under a project path it needs that path in front.

## Publishing

GitHub Pages serves the root of `main` ("Deploy from a branch"). A push to
`main` is live in a minute or two, so work on a branch and merge when the
change may be public.

The app opens `privacy/` and `support/` from its Settings, and the Play listing
names the same addresses. Never move or remove those pages: installed copies of
the app keep the old links.

## Preview

Serve this folder itself, because the demo expects to be at `/app`:

```bash
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/`.
