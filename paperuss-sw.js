/*
 * AiPruss offline app shell. This worker intentionally has a narrow scope and
 * never runtime-caches documents, APIs, authentication, or external resources.
 * After changing any shell file or this list, run scripts/update-pwa-cache.js.
 */
"use strict";


const SHELL_REVISION = "sha256-43418d307084b6763bc9";

const SHELL_ASSETS = [
  "./PapeRuss-v60.1.0-tablet-edition.html",
  "./manifest.webmanifest",
  "./assets/bundle-1.js?v=6599",
  "./assets/bundle-3.js?v=6599",
  "./assets/bundle-4.js?v=6599",

  "./assets/paperuss-docs.css?v=6599",
  "./assets/bundle-10.js?v=6599",
  "./assets/canopy-blog.js?v=6599",
  "./assets/doc-surface-adapter.js?v=6599",
  "./assets/dev-keys-loader.js?v=6599",
  "./assets/bundle-13.js?v=6599",

  "./assets/vendor/pdfjs-5.7.284/pdf.min.js",
  "./assets/vendor/pdfjs-5.7.284/pdf.worker.js",
  "./assets/vendor/pdflib-1.17.1/pdf-lib.min.js",
  "./assets/icons/paperuss-192.png",
  "./assets/icons/paperuss-512.png",
  "./assets/icons/paperuss-maskable-512.png",
  "./assets/icons/paperuss-apple-touch.png",
  "./assets/butterflai-companion-sheet.webp",
  "./assets/butterflai-skin-teal.webp",
  "./assets/butterflai-skin-orange.webp",
  "./assets/butterflai-skin-violet.webp"
];

// The script lives at the deployment root, regardless of the entry-file scope.
const APP_BASE = new URL("./", self.location.href);
const SHELL_URLS = new Set(SHELL_ASSETS.map(path => new URL(path, APP_BASE).href));
// CacheStorage is origin-wide. Include the exact registration scope so an
// update under one subdirectory cannot delete another installation's cache.
const CACHE_PREFIX = "paperuss-shell:" + encodeURIComponent(new URL(self.registration.scope).pathname) + ":";
const CACHE_NAME = CACHE_PREFIX + SHELL_REVISION;

function shellContentTypeIsValid(url, response) {
  const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  const path = new URL(url).pathname;
  if (path.endsWith(".html")) return type === "text/html";
  if (path.endsWith(".js")) return /^(text|application)\/(x-)?(java|ecma)script$/.test(type);
  if (path.endsWith(".css")) return type === "text/css";
  if (path.endsWith(".webmanifest")) return ["application/manifest+json", "application/json", "text/json"].includes(type);
  if (path.endsWith(".png")) return type === "image/png";
  if (path.endsWith(".webp")) return type === "image/webp";
  return false;
}

async function fetchShellAsset(url) {
  // Static app files must be public. Omit credentials so a personalized or
  // authenticated response cannot be saved as an app-shell resource.
  const request = new Request(url, { credentials: "omit", cache: "reload", redirect: "error" });
  const response = await fetch(request);
  const cacheControl = response.headers.get("cache-control") || "";
  if (!response.ok || response.redirected || response.type !== "basic" ||
      /(?:^|,)\s*(?:private|no-store)(?:\s|,|=|$)/i.test(cacheControl) ||
      !shellContentTypeIsValid(url, response)) {
    throw new Error("AiPruss app shell could not safely cache " + new URL(url).pathname);
  }
  return { request, response };
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const alreadyExists = (await caches.keys()).includes(CACHE_NAME);
    const existing = alreadyExists ? await caches.open(CACHE_NAME) : null;
    const missing = [];
    for (const url of SHELL_URLS) {
      if (!existing || !(await existing.match(url))) missing.push(url);
    }
    // Fetch and validate the whole missing set before writing anything. A new
    // revision is never activated if one of its required files is unavailable.
    const assets = await Promise.all(missing.map(fetchShellAsset));
    const cache = existing || await caches.open(CACHE_NAME);
    try {
      for (const { request, response } of assets) await cache.put(request, response);
    } catch (error) {
      // Do not delete an existing cache: it may still serve an active worker.
      if (!alreadyExists) await caches.delete(CACHE_NAME);
      throw error;
    }
    // Deliberately do not skipWaiting: other open editors keep their old shell
    // until every controlled AiPruss tab/window has closed.
  })());
});

self.addEventListener("message", event => {
  const data = event && event.data ? event.data : {};
  // Opt-in only: a tab that explicitly asks to apply the already-downloaded
  // update skips waiting, and the page reloads onto the new shell. Every
  // other window keeps the default flow (close all tabs and reopen), so the
  // install-time guarantee above still holds for them.
  if (data.type === "PAPERUSS_APPLY_UPDATE") {
    event.waitUntil(Promise.resolve(self.skipWaiting()).catch(() => {}));
  }
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("authorization") || request.headers.has("range")) return;
  const url = new URL(request.url);
  // Exact URLs only, including the known asset version queries. Arbitrary
  // queries, navigations, uploads, private files and cross-origin calls pass
  // straight through to the browser/network and are never cached here.
  if (url.origin !== APP_BASE.origin || !SHELL_URLS.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    return await cache.match(request) || fetch(request);
  })());
});
