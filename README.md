# Cashelock site

The public site for Cashelock, a privacy-first personal finance app for
Android (`az.cashelock.app`). Static files served by GitHub Pages. The pages
make no third-party requests: fonts, images, scripts and the app demo are all
served from this repository. The demo itself, once a visitor starts it, asks
the same two hosts as the app for exchange rates.

## Layout

| Path | What it is |
|---|---|
| `index.html` | Landing page, Azerbaijani (the default language) |
| `en/`, `ru/`, `tr/` | Landing page in English, Russian and Turkish |
| `privacy/index.html` | Privacy policy, English and Azerbaijani |
| `app/` | The app's own web build, shown in the live demo |
| `assets/site.css` | Design tokens and all styles |
| `assets/site.js` | Navigation, privacy map, screen showcase, live demo, theme slider |
| `assets/shots/` | App screenshots (WebP), captured from the demo build: `az` at the top, `en/`, `ru/`, `tr/` below it |
| `assets/fonts/` | Geist and JetBrains Mono, with their OFL licences |
| `assets/og-<lang>.png` | Social preview images, 1200 × 630 |
| `tools/build.py` | Builds the four landing pages |
| `tools/i18n/*.json` | All page copy, one file per language |

## Editing

The four landing pages are generated. Do not edit them by hand.

1. Change copy in `tools/i18n/<lang>.json`. Change markup in `tools/build.py`.
2. Run `python tools/build.py` (standard library only).
3. When `site.css` or `site.js` change, bump `ASSET_VERSION` in
   `tools/build.py` so browsers fetch the new files.

Rules:

- Every claim must be true of the shipped app. Privacy and security copy is
  checked against the app code (`store/persistence.ts`,
  `services/backupCrypto.ts`, `services/fxRates.ts`, `app.json`).
- No ratings, reviews, user counts or certifications unless they are real.
- No Google Play link until the listing is live.
- Keep page links relative, so the site works at a domain root and under a
  project path. The head tags that must be absolute (canonical, hreflang,
  `og:url`, `og:image`) come from `SITE` in `tools/build.py`.
- `privacy/index.html` is generated in the app repository by
  `scripts/build-privacy-page.py`. Regenerate it there and copy it here.

## Design

Colour carries meaning. Jade marks what stays on the device (the "device
boundary"), gold marks public data that comes from outside (exchange rates).
Light sections follow the system dark mode; forest sections stay dark.

## The live demo (`app/`)

`app/` is an Expo web export of the app repository, built for one fixed base
path. Rebuild it if the site moves. Build it from the released code, so the
demo and the screenshots show only what the shipped app has.

In the app repository, add a temporary, uncommitted `app.config.js`:

```js
module.exports = ({ config }) => ({
  ...config,
  web: { ...config.web, output: "single" },
  experiments: { ...config.experiments, baseUrl: "/cashelock.github.io/app" },
});
```

Run `npx expo export -p web --output-dir <this repo>/app`, then delete
`app.config.js` and run `python tools/build.py`, which adds the Cyrillic
fallback font to `app/index.html`. For a site served at a domain root, use `baseUrl: "/app"`.

## Preview

The demo needs the published path, so serve the parent folder of a folder
named `cashelock.github.io`:

```bash
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/cashelock.github.io/`.
