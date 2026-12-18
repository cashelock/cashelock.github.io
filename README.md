# Cashelock site

The public site for Cashelock, a personal finance ledger for Android
(`az.cashelock.app`). Plain static files, served by GitHub Pages. No build
step, no scripts, no third-party requests: fonts and images are served from
this repository.

| Path | What it is |
|---|---|
| `index.html` | Landing page, Azerbaijani (the default language) |
| `en/index.html` | Landing page, English |
| `privacy/index.html` | Privacy policy, English and Azerbaijani |
| `assets/site.css` | Styles for the two landing pages |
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

## Preview

```bash
python -m http.server 8765 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8765/`.
