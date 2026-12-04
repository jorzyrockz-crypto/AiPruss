# Vendored third-party assets

Files in this folder are committed copies of pinned third-party releases so
the app keeps working with the network unplugged. Nothing here is edited by
hand; upgrades follow the steps at the bottom of each entry.

## pdfjs-5.7.284

Mozilla **pdf.js** (pdfjs-dist 5.7.284), Apache License 2.0 — see `LICENSE`
in this folder. This is the exact version the app already loaded from
jsDelivr; vendoring it makes the Herbarium viewer, PDF form filling and the
PDF-to-Leaves conversion work offline.

- `pdf.min.js` — `build/pdf.min.mjs` from the npm tarball, renamed so every
  static host serves it as `text/javascript`. It is still an ES module, and
  pdf.js spawns its worker with `new Worker(url, {type:"module"})`, so the
  file name extension does not matter — only the served MIME type does.
- `pdf.worker.js` — `build/pdf.worker.min.mjs`, likewise renamed.
- Loaded **local-first** by `ensurePdfJsRuntime` (assets/bundle-10.js) and
  `ensurePdfTextRuntime` (assets/bundle-13.js). The pinned jsDelivr URLs
  remain as the network fallback for installs that predate this folder.
- `cmaps/` and `standard_fonts/` are intentionally **not** vendored. The
  `getDocument` calls that need them still point at jsDelivr, so CJK and
  standard-font rendering degrades gracefully offline while extraction of
  embedded text — the common case — stays fully local.

### To upgrade

1. `curl -sL -o pdfjs-dist.tgz https://registry.npmjs.org/pdfjs-dist/-/pdfjs-dist-<version>.tgz`
2. Replace both build files from `package/build/` (keep the `.js` names) and
   refresh `LICENSE` from `package/LICENSE`.
3. Rename the folder, then update the version in the `PDFJS_*` constants of
   both bundles and in the `SHELL_ASSETS` list of `paperuss-sw.js`.
4. Run `node scripts/update-pwa-cache.js` and bump `?v=` per house rules.
