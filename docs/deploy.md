# Static deployment

Deploy `PapeRuss-v60.1.0-tablet-edition.html`, `manifest.webmanifest`, `paperuss-sw.js` and the `assets/` directory together.

Open or redirect users to the explicit HTML entry. The repository's `index.html` is only a redirect to that entry; it is not an offline fallback and it is not in the worker cache.

The manifest and worker use relative URLs, so root and subdirectory deployments both work. Keep the entry filename and location stable: the manifest pins it as `id` and `start_url`, and the worker registers with it as its narrow scope.

## Serve

- Serve the shell as public, non-personalized files with correct HTML, JavaScript, CSS, manifest and PNG MIME types.
- Shell precaching omits credentials and refuses redirects, `Cache-Control: private` or `no-store`, and incorrect MIME types.
- Serve the worker, entry and manifest with revalidation, for example `Cache-Control: no-cache`.
- Deploy releases atomically.
- `file://` can open the app, but it cannot provide PWA installation or service-worker offline support.

## Worker scope

The worker controls the explicit entry rather than the whole origin. It intercepts only the exact shell URLs, including their version queries.

- Arbitrary query strings and other navigations are network-only.
- Fragment links stay within the entry.
- External and API traffic is left to the browser.

## Releases

When you change a shell file:

1. Update its version query in the HTML and in the worker list where applicable.
2. Add any new required local script, stylesheet or icon to `SHELL_ASSETS` in `paperuss-sw.js`.
3. Run `node scripts/update-pwa-cache.js`.

The content-derived revision makes the browser discover and install a fresh shell. The Node tests check that the list and revision are current.

Do not force `skipWaiting` on a release while editors may be open.
