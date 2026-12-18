# Cashelock site

The public site for Cashelock, a personal finance ledger for Android
(`az.cashelock.app`). Static files, served by GitHub Pages. The pages make no
third-party requests: fonts, images, three.js and the app demo are all served
from this repository.

| Path | What it is |
|---|---|
| `index.html` | Landing page, Azerbaijani (the default language) |
| `en/index.html` | Landing page, English |
| `privacy/index.html` | Privacy policy, English and Azerbaijani |
| `assets/site.css` | Styles for the two landing pages |
| `assets/scene.js` | The three.js scene: two phones that follow the scroll |
| `assets/demo.js` | Loads the live app demo into the device frame on request |
| `assets/vendor/` | three.js r170 (MIT), with its licence |
| `app/` | The app's own web build, shown inside the device frame |
| `assets/shots/` | App screenshots, resized from the store set |
| `assets/fonts/` | Space Grotesk and JetBrains Mono, with their OFL licences |

## Rules for changes

- Every claim on the landing pages must be true of the shipped app. The copy
  follows the Google Play listing; change both together.
- `privacy/index.html` is generated in the app repository by
  `scripts/build-privacy-page.py`. Regenerate it there and copy it here; do
  not edit it by hand.
- Keep all links relative, so the site works at a domain root and under a
  project path.
- Change the Azerbaijani and English pages together.

## The live demo (`app/`)

`app/` is an Expo web export of the app repository. It is built for one fixed
base path, so it must be rebuilt if the site moves to another address.

In the app repository, add a temporary, uncommitted `app.config.js`:

```js
module.exports = ({ config }) => ({
  ...config,
  web: { ...config.web, output: "single" },
  experiments: { ...config.experiments, baseUrl: "/cashelock.github.io/app" },
});
```

Then run `npx expo export -p web --output-dir <path to this repo>/app` and
delete `app.config.js`. For a site served at a domain root, use
`baseUrl: "/app"`.

The demo stores its records in the visitor's browser. It has no encryption,
no biometric lock and no receipt scanner; the page says so next to the demo.

## Preview

The demo needs the published path, so serve the parent folder of a folder
named `cashelock.github.io`.

```bash
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/cashelock.github.io/`.
