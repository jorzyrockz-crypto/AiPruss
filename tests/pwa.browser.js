/*
 * Optional self-contained Chromium PWA regression. It starts a temporary local
 * static server with root and subdirectory deployments; no external services
 * are contacted. Install playwright-core and provide a Chromium executable:
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/pwa.browser.js
 *
 * OS installation dialogs and physical iPhone/iPad behavior still need a
 * device check. This suite exercises the real browser service-worker lifecycle.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");
const { shellAssets } = require("../scripts/update-pwa-cache.js");

const root = path.resolve(__dirname, "..");
const entry = "PapeRuss-v60.1.0-tablet-edition.html";
const entrySource = fs.readFileSync(path.join(root, entry), "utf8");
const bundleMatch = entrySource.match(/<script src="(assets\/bundle-10\.js\?v=\d+)"><\/script>/);
assert.ok(bundleMatch, "entry HTML must load the versioned bundle script");
const bundleSrc = bundleMatch[1];
const workerSource = fs.readFileSync(path.join(root, "paperuss-sw.js"), "utf8");
const baseRevision = workerSource.match(/const SHELL_REVISION = "([^"]+)";/)[1];
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;
const mounts = ["/nested/app/", "/neighbor/", "/"];
const state = { nestedRevision: "", failNestedAsset: false, injectEarlyPrompt: false, requests: [], privateCount: 0 };

function typeFor(file) {
  if (file.endsWith(".html")) return "text/html; charset=utf-8";
  if (file.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (file.endsWith(".css")) return "text/css; charset=utf-8";
  if (file.endsWith(".webmanifest")) return "application/manifest+json";
  if (file.endsWith(".png")) return "image/png";
  return "application/octet-stream";
}

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    state.requests.push({ method: req.method, path: url.pathname, search: url.search,
      authorization: !!req.headers.authorization, range: !!req.headers.range });
    if (url.pathname === "/nested/app/unrelated.html") {
      res.writeHead(200, { "content-type": "text/html", "cache-control": "no-store" });
      return res.end("<!doctype html><title>Unrelated page</title>");
    }
    if (url.pathname.endsWith("/api/private") || req.method !== "GET" ||
        req.headers.authorization || req.headers.range || url.searchParams.has("private")) {
      state.privateCount++;
      res.writeHead(200, { "content-type": "text/plain", "cache-control": "no-store" });
      return res.end(`network-only-${state.privateCount}`);
    }
    const mount = mounts.find(prefix => url.pathname.startsWith(prefix));
    const relative = decodeURIComponent(url.pathname.slice(mount.length));
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { "content-type": "text/plain", "cache-control": "no-store" });
      return res.end("Not found");
    }
    if (mount === "/nested/app/" && state.failNestedAsset && relative === "assets/bundle-13.js" &&
        req.headers["sec-fetch-dest"] !== "script") {
      // Model an incorrectly configured SPA host returning an HTML rewrite for a missing JS file.
      res.writeHead(200, { "content-type": "text/html", "cache-control": "public, no-cache" });
      return res.end("<!doctype html><title>Not a script</title>");
    }
    res.writeHead(200, { "content-type": typeFor(relative), "cache-control": "public, no-cache" });
    if (relative === "paperuss-sw.js") {
      const source = mount === "/nested/app/" && state.nestedRevision
        ? workerSource.replace(`const SHELL_REVISION = "${baseRevision}";`,
          `const SHELL_REVISION = "${baseRevision}-${state.nestedRevision}";`) + `\n// test deployment ${state.nestedRevision}\n`
        : workerSource;
      return res.end(source);
    }
    if (relative === entry && mount === "/nested/app/" && state.injectEarlyPrompt &&
        req.headers["sec-fetch-dest"] === "document") {
      const html = fs.readFileSync(file, "utf8");
      const bundle = `<script src="${bundleSrc}"></script>`;
      assert.ok(html.includes(bundle));
      const earlyScript = `<script>
        window.__earlyPromptCalls = 0;
        const event = new Event("beforeinstallprompt", { cancelable: true });
        event.prompt = () => { window.__earlyPromptCalls++; return Promise.resolve(); };
        event.userChoice = Promise.resolve({ outcome: "dismissed" });
        window.dispatchEvent(event);
        window.__earlyPromptPrevented = event.defaultPrevented;
      </script>`;
      return res.end(html.replace(bundle, bundle + earlyScript));
    }
    return res.end(fs.readFileSync(file));
  });
}

async function startServer(server) {
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  return `http://127.0.0.1:${server.address().port}`;
}

async function boot(page, url, control = true) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussSurfaceBridges,
    null, { timeout: 60000 });
  if (control) await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 });
  if (await page.evaluate(() => !!document.querySelector("#apWorkspaceDashboard.is-open"))) {
    await page.evaluate(() => window._paperussWorkspaceDashboard?.close?.());
    await page.waitForFunction(() => !document.querySelector("#apWorkspaceDashboard.is-open"), null, { timeout: 15000 });
  }
}

async function clickProfileMenu(page) {
  if (await page.evaluate(() => !!document.querySelector("#apWorkspaceDashboard.is-open"))) {
    await page.evaluate(() => window._paperussWorkspaceDashboard?.close?.());
    await page.waitForFunction(() => !document.querySelector("#apWorkspaceDashboard.is-open"), null, { timeout: 15000 });
  }
  await page.locator("#profileAvatarBtn").click();
}

async function cachedEntries(page, name) {
  return page.evaluate(async name => {
    const cache = await caches.open(name);
    return (await cache.keys()).map(request => request.url).sort();
  }, name);
}

async function updateState(page) {
  return page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration(location.href);
    return { active: registration?.active?.state || null, waiting: registration?.waiting?.state || null };
  });
}

async function triggerUpdate(page) {
  return page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration(location.href);
    if (!registration) throw new Error("No app service-worker registration");
    const result = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Worker update did not finish")), 30000);
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        if (!worker) { clearTimeout(timer); reject(new Error("No installing worker")); return; }
        const check = () => {
          if (worker.state === "installed" || worker.state === "redundant") {
            clearTimeout(timer);
            resolve(worker.state);
          }
        };
        worker.addEventListener("statechange", check);
        check();
      }, { once: true });
    });
    try { await registration.update(); } catch (_) { /* installation state is observed above */ }
    return result;
  });
}

async function createNote(page, title, marker) {
  return page.evaluate(async ({ title, marker }) => {
    const note = window.createNote({ title, content: `<p>${marker}</p>` });
    await window.selectNote(note.id);
    await window._paperussV33Test.flushPrimaryPersist({ requireIndexedDb: true });
    return note.id;
  }, { title, marker });
}

async function assertNote(page, id, marker) {
  await page.evaluate(id => window.selectNote(id), id);
  await page.waitForFunction(id => {
    const note = window._paperussSurfaceBridges.getCurrentNote();
    return note?.id === id && note.__paperussLazy !== true;
  }, id, { timeout: 30000 });
  const body = await page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote().documentModel.bodyHtml);
  assert.ok(body.includes(marker), `Expected persisted Note to contain ${marker}`);
}

async function main() {
  const server = createServer();
  const origin = await startServer(server);
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  let externalCalls = 0;
  try {
    const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    await context.route(/^https:\/\//, route => {
      if (route.request().url().startsWith("https://outside.invalid/")) {
        externalCalls++;
        return route.fulfill({ status: 200, body: `external-${externalCalls}`,
          headers: { "access-control-allow-origin": "*", "cache-control": "no-store" } });
      }
      return route.abort();
    });

    // Check the root deployment, the browser's own manifest parser, and the
    // native one-shot prompt hook without invoking an actual OS dialog.
    const rootPage = await context.newPage();
    await boot(rootPage, `${origin}/${entry}`);
    const rootScope = await rootPage.evaluate(async () => (await navigator.serviceWorker.getRegistration(location.href)).scope);
    assert.equal(rootScope, `${origin}/${entry}`);
    const cdp = await context.newCDPSession(rootPage);
    const parsed = await cdp.send("Page.getAppManifest");
    assert.equal(parsed.url, `${origin}/manifest.webmanifest`);
    assert.deepEqual(parsed.errors, []);
    assert.deepEqual((await cdp.send("Page.getInstallabilityErrors")).installabilityErrors, []);
    assert.equal(await rootPage.evaluate(() => {
      window.__installPromptCalls = 0;
      const event = new Event("beforeinstallprompt", { cancelable: true });
      event.prompt = () => { window.__installPromptCalls++; return Promise.resolve(); };
      event.userChoice = Promise.resolve({ outcome: "accepted" });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    }), true);
    await clickProfileMenu(rootPage);
    await rootPage.locator("#menuInstallBtn").click();
    await rootPage.waitForFunction(() => window.__installPromptCalls === 1);
    await rootPage.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
    assert.equal(await rootPage.locator("#installBtn").evaluate(el => el.style.display), "none");
    assert.equal(await rootPage.locator("#menuInstallBtn").evaluate(el => el.style.display), "none");
    await rootPage.close();
    console.log("PASS: root manifest, real Chromium installability and one-shot install controls");

    const page = await context.newPage();
    await boot(page, `${origin}/nested/app/${entry}`);
    const scope = `${origin}/nested/app/${entry}`;
    assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistration(location.href)).scope), scope);
    const prefix = "paperuss-shell:" + encodeURIComponent("/nested/app/" + entry) + ":";
    const activeCache = prefix + baseRevision;
    const expected = shellAssets().map(item => new URL(item, `${origin}/nested/app/`).href).sort();
    assert.deepEqual(await cachedEntries(page, activeCache), expected);
    const subManifest = await (await context.newCDPSession(page)).send("Page.getAppManifest");
    assert.equal(subManifest.url, `${origin}/nested/app/manifest.webmanifest`);
    assert.deepEqual(subManifest.errors, []);
    assert.deepEqual((await (await context.newCDPSession(page)).send("Page.getInstallabilityErrors")).installabilityErrors, []);

    const neighbor = await context.newPage();
    await boot(neighbor, `${origin}/neighbor/${entry}`);
    const neighborCache = "paperuss-shell:" + encodeURIComponent("/neighbor/" + entry) + ":" + baseRevision;
    assert.ok((await neighbor.evaluate(() => caches.keys())).includes(neighborCache));
    await neighbor.close();
    const monitor = await context.newPage();
    await monitor.goto(`${origin}/nested/app/unrelated.html`);
    assert.equal(await monitor.evaluate(() => !!navigator.serviceWorker.controller), false,
      "the app worker must not control unrelated pages in the same directory");
    await monitor.evaluate(async () => { await caches.open("unrelated-app-data"); });
    console.log("PASS: subdirectory scope, explicit entry URL and isolated neighboring app caches");

    // Every request below must reach the server or external route, even though
    // the page is controlled. Only exact, uncredentialed shell URLs are cached.
    const networkOnly = await page.evaluate(async (bundleSrc) => {
      const results = [];
      for (const [url, options] of [
        ["./api/private?token=test-secret", {}],
        ["./api/private?token=test-secret", {}],
        ["./api/private", { method: "POST", body: "private body" }],
        ["./PapeRuss-v60.1.0-tablet-edition.html?private=1", {}],
        ["./" + bundleSrc + "&private=1", {}],
        ["./" + bundleSrc, { headers: { authorization: "Bearer test-secret" } }],
        ["./" + bundleSrc, { headers: { range: "bytes=0-10" } }],
        ["https://outside.invalid/api", {}],
        ["https://outside.invalid/api", {}],
      ]) results.push(await (await fetch(url, options)).text());
      return results;
    }, bundleSrc);
    assert.deepEqual(networkOnly.slice(0, 7), Array.from({ length: 7 }, (_, i) => `network-only-${i + 1}`));
    assert.deepEqual(networkOnly.slice(7), ["external-1", "external-2"]);
    assert.equal(externalCalls, 2);
    assert.deepEqual(await cachedEntries(page, activeCache), expected);
    assert.ok(state.requests.some(item => item.authorization));
    assert.ok(state.requests.some(item => item.range));
    console.log("PASS: APIs, private queries, credentials, ranges and cross-origin traffic bypass the cache");

    const onlineNote = await createNote(page, "Online PWA note", "PWA_ONLINE_MARKER");
    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussSurfaceBridges,
      null, { timeout: 60000 });
    await assertNote(page, onlineNote, "PWA_ONLINE_MARKER");
    assert.deepEqual(await page.evaluate(async () => {
      const results = [];
      for (const url of ["./api/private?token=test-secret", "./PapeRuss-v60.1.0-tablet-edition.html?private=1"]) {
        try { await fetch(url); results.push("unexpected success"); } catch (_) { results.push("offline"); }
      }
      return results;
    }), ["offline", "offline"]);
    const offlineNote = await createNote(page, "Offline PWA note", "PWA_OFFLINE_MARKER");
    const launch = await context.newPage();
    await boot(launch, `${origin}/nested/app/${entry}`);
    await assertNote(launch, offlineNote, "PWA_OFFLINE_MARKER");
    await launch.close();
    console.log("PASS: offline reload and fresh launch preserve locally saved Notes");

    await context.setOffline(false);
    const second = await context.newPage();
    await boot(second, `${origin}/nested/app/${entry}`);
    await page.evaluate(() => { window.__stayOpen = "first"; });
    await second.evaluate(() => { window.__stayOpen = "second"; });

    state.nestedRevision = "bad-update";
    state.failNestedAsset = true;
    assert.equal(await triggerUpdate(page), "redundant", "an incomplete release must fail installation");
    assert.equal((await updateState(page)).waiting, null);
    let keys = await page.evaluate(() => caches.keys());
    assert.ok(keys.includes(activeCache));
    assert.ok(!keys.includes(prefix + baseRevision + "-bad-update"));
    assert.equal(await page.evaluate(() => window.__stayOpen), "first");

    state.failNestedAsset = false;
    state.nestedRevision = "good-update";
    assert.equal(await triggerUpdate(page), "installed");
    await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration(location.href))?.waiting?.state === "installed",
      null, { timeout: 30000 });
    await clickProfileMenu(page);
    await page.locator("#menuPwaUpdateBtn").waitFor({ state: "visible", timeout: 15000 });
    await page.locator("#menuPwaUpdateBtn").click();
    assert.match(await page.locator("#toast-container").innerText(), /close all AiPruss tabs and reopen/i);
    assert.equal(await page.evaluate(() => window.__stayOpen), "first", "update must not reload first editor");
    assert.equal(await second.evaluate(() => window.__stayOpen), "second", "update must not reload second editor");
    keys = await page.evaluate(() => caches.keys());
    assert.ok(keys.includes(activeCache) && keys.includes(prefix + baseRevision + "-good-update"));
    await page.close();
    assert.equal((await updateState(second)).waiting, "installed", "a second open editor keeps the update waiting");
    await second.close();

    await monitor.waitForFunction(async ({ scope, activeCache, nextCache, neighborCache }) => {
      const registration = await navigator.serviceWorker.getRegistration(scope);
      const names = await caches.keys();
      return registration?.active?.state === "activated" && !registration.waiting &&
        names.includes(nextCache) && !names.includes(activeCache) && names.includes(neighborCache);
    }, { scope, activeCache, nextCache: prefix + baseRevision + "-good-update", neighborCache }, { timeout: 30000 });
    assert.ok((await monitor.evaluate(() => caches.keys())).includes("unrelated-app-data"));
    const updated = await context.newPage();
    await boot(updated, scope);
    await assertNote(updated, offlineNote, "PWA_OFFLINE_MARKER");
    console.log("PASS: failed releases keep the old shell; updates wait for all editors and preserve other caches/data");

    // Reset must not unregister other workers or delete CacheStorage, and its
    // subsequent reload must still be possible without network access.
    await context.setOffline(true);
    await clickProfileMenu(updated);
    await updated.locator("#menuSettingsBtn").click();
    await updated.locator("#setResetAll").waitFor({ state: "visible", timeout: 30000 });
    await updated.locator("#setResetAll").click();
    const navigation = updated.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 60000 });
    await updated.locator("#mOk").click();
    await navigation;
    await updated.waitForFunction(() => window._paperussBootRecovery?.status?.().finished, null, { timeout: 60000 });
    assert.equal(await updated.evaluate(() => !!navigator.serviceWorker.controller), true);
    keys = await updated.evaluate(() => caches.keys());
    assert.ok(keys.includes("unrelated-app-data") && keys.includes(neighborCache) && keys.includes(prefix + baseRevision + "-good-update"));
    const neighborScope = `${origin}/neighbor/${entry}`;
    assert.equal(await updated.evaluate(async url => (await navigator.serviceWorker.getRegistration(url))?.scope, neighborScope), neighborScope);
    console.log("PASS: offline reset preserves app-shell and unrelated caches and workers");
    await context.close();

    // A fresh installation that cannot fetch a valid shell must not pretend
    // offline setup succeeded, while the normal online application still opens.
    state.nestedRevision = "initial-bad";
    state.failNestedAsset = true;
    const broken = await browser.newContext();
    await broken.route(/^https:\/\//, route => route.abort());
    const brokenPage = await broken.newPage();
    await boot(brokenPage, `${origin}/nested/app/${entry}`, false);
    await brokenPage.getByText("Offline setup could not finish.", { exact: false }).waitFor({ state: "visible", timeout: 30000 });
    assert.equal(await brokenPage.evaluate(() => !!navigator.serviceWorker.controller), false);
    assert.equal((await brokenPage.evaluate(() => caches.keys())).filter(name => name.startsWith(prefix)).length, 0);
    await broken.close();
    state.failNestedAsset = false;
    state.nestedRevision = "good-update";
    console.log("PASS: a failed first-time shell install warns without breaking the online app");

    // Dispatch after the bundle runs but before DOMContentLoaded/boot finishes.
    // A delayed listener would lose the browser's one-shot install event.
    state.injectEarlyPrompt = true;
    const early = await browser.newContext();
    await early.route(/^https:\/\//, route => route.abort());
    await early.addInitScript(() => window.addEventListener("beforeinstallprompt", event => {
      if (event.isTrusted) event.stopImmediatePropagation();
    }, true));
    const earlyPage = await early.newPage();
    await boot(earlyPage, `${origin}/nested/app/${entry}`);
    assert.equal(await earlyPage.evaluate(() => window.__earlyPromptPrevented), true);
    await clickProfileMenu(earlyPage);
    await earlyPage.locator("#menuInstallBtn").click();
    await earlyPage.waitForFunction(() => window.__earlyPromptCalls === 1);
    await early.close();
    state.injectEarlyPrompt = false;
    console.log("PASS: an install prompt arriving before app boot is retained");

    // Registration failures must not prevent the independent print hooks from
    // being installed, even if the browser throws synchronously.
    const denied = await browser.newContext();
    await denied.route(/^https:\/\//, route => route.abort());
    await denied.addInitScript(() => Object.defineProperty(navigator.serviceWorker, "register", {
      value: () => { throw new Error("Simulated service-worker denial"); }, configurable: true,
    }));
    const deniedPage = await denied.newPage();
    await boot(deniedPage, `${origin}/${entry}`, false);
    await deniedPage.getByText("Offline setup could not finish.", { exact: false }).waitFor({ state: "visible" });
    await createNote(deniedPage, "Print without PWA", "PRINT_WITHOUT_PWA");
    assert.equal(await deniedPage.evaluate(() => {
      window.dispatchEvent(new Event("beforeprint"));
      const prepared = document.body.classList.contains("paperuss-printing") && !!document.querySelector("#printSheet .print-page-card");
      window.dispatchEvent(new Event("afterprint"));
      return prepared;
    }), true);
    await denied.close();
    console.log("PASS: denied service-worker registration does not block printing");

    const ios = await browser.newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1",
    });
    await ios.route(/^https:\/\//, route => route.abort());
    await ios.addInitScript(() => window.addEventListener("beforeinstallprompt", event => event.stopImmediatePropagation(), true));
    const iosPage = await ios.newPage();
    await boot(iosPage, `${origin}/nested/app/${entry}`);
    await clickProfileMenu(iosPage);
    await iosPage.locator("#menuInstallBtn").click();
    assert.match(await iosPage.locator("#toast-container").innerText(), /Safari.*Share.*Add to Home Screen/i);
    await ios.close();

    const standalone = await browser.newContext();
    await standalone.route(/^https:\/\//, route => route.abort());
    await standalone.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true, configurable: true }));
    const standalonePage = await standalone.newPage();
    await boot(standalonePage, `${origin}/${entry}`);
    assert.equal(await standalonePage.locator("#menuInstallBtn").evaluate(el => el.style.display), "none");
    await standalone.close();
    console.log("PASS: emulated iOS install guidance and standalone-state controls");

    const fileContext = await browser.newContext();
    await fileContext.route(/^https:\/\//, route => route.abort());
    const filePage = await fileContext.newPage();
    await boot(filePage, pathToFileURL(path.join(root, entry)).href, false);
    await clickProfileMenu(filePage);
    await filePage.locator("#menuInstallBtn").click();
    assert.match(await filePage.locator("#toast-container").innerText(), /HTTPS.*localhost/i);
    assert.equal(await filePage.evaluate(() => !!navigator.serviceWorker?.controller), false);
    await fileContext.close();
    console.log("PASS: file URLs remain usable and explain why installation is unavailable");
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
