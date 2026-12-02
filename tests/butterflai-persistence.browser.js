/*
 * Optional Chromium integration test. Start a static server at the repository
 * root, install playwright-core and Chromium, then run for example:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/butterflai-persistence.browser.js
 *
 * This checks the app's normal asynchronous IndexedDB saves, then waits for
 * startup hydration before reading the restored Note after each reload.
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const url = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;
const marker = "AI storage marker";
const answer = `# Field Notes\n\n${marker} with **bold**.\n\n[Unsafe link](javascript:alert(1))`;

async function waitForHydratedNote(page, noteId) {
  await page.waitForFunction(id => {
    const note = window._paperussSurfaceBridges?.getCurrentNote?.();
    return note?.id === id && note.__paperussLazy !== true &&
      window._paperussBootRecovery?.status?.().coreReady === true;
  }, noteId, { timeout: 15000 });
}

async function waitForStoredCopies(page, noteId, expected) {
  await page.waitForFunction(async ({ noteId, expected, marker }) => {
    try {
      const db = await window._paperussStorage.open();
      if (!db) return false;
      const rows = await new Promise((resolve, reject) => {
        const store = db.transaction("leaves", "readonly").objectStore("leaves");
        const request = store.index("noteId").getAll(noteId);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return rows.some(row => String(row.data?.documentModel?.bodyHtml || "").split(marker).length - 1 >= expected);
    } catch (_) { return false; }
  }, { noteId, expected, marker }, { timeout: 15000, polling: 200 });
}

async function currentBody(page) {
  return page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote()?.leaves?.[0]?.documentModel?.bodyHtml || "");
}

async function reloadAndCheck(page, noteId, expected) {
  await page.reload({ waitUntil: "load" });
  await waitForHydratedNote(page, noteId);
  const html = await currentBody(page);
  assert.ok(html.split(marker).length - 1 >= expected, `expected ${expected} saved response copies after reload`);
  assert.ok(html.includes("<strong>bold</strong>"));
  assert.ok(!html.includes('href="javascript:'));
}

async function openSavedResponse(page) {
  await page.evaluate(() => window._paperussAI.open());
  await page.locator("[data-ai-history]").click();
  await page.locator("[data-load-thread=test-thread]").click();
}

async function main() {
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(text => {
    localStorage.setItem("paperuss_ai_threads", JSON.stringify([{
      id: "test-thread", title: "Test", messages: [
        { id: "user", role: "user", text: "Hello" },
        { id: "assistant", role: "assistant", text },
      ],
    }]));
  }, answer);

  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished, null, { timeout: 15000 });
    await openSavedResponse(page);
    await page.locator(".butterflai-more-trigger").first().click();
    await page.getByRole("menuitem", { name: "Save as New Note" }).click();
    await page.getByText("Created new Note in Canopy!").first().waitFor({ timeout: 10000 });
    const note = await page.evaluate(() => {
      const n = window._paperussSurfaceBridges.getCurrentNote();
      return { id: n?.id, title: n?.title, tags: n?.tags };
    });
    assert.equal(note.title, "Field Notes");
    assert.ok(note.tags.includes("butterflai-response"));
    await waitForStoredCopies(page, note.id, 1);
    await reloadAndCheck(page, note.id, 1);
    console.log("PASS: new response Note persists and hydrates after reload");

    await openSavedResponse(page);
    await page.locator("[data-msg-action=insert]").first().click();
    await waitForStoredCopies(page, note.id, 2);
    await reloadAndCheck(page, note.id, 2);
    console.log("PASS: Web response insertion persists after reload");

    await page.evaluate(() => window._paperussAI.close());
    await page.locator("#layoutPrintBtn").click();
    await page.locator("#pagesContainer .page-content-slot").first().waitFor({ state: "visible" });
    await openSavedResponse(page);
    await page.locator("[data-msg-action=insert]").first().click();
    await waitForStoredCopies(page, note.id, 3);
    await reloadAndCheck(page, note.id, 3);
    console.log("PASS: Print response insertion persists after reload");

    // Keep startup hydration pending to verify actions do not write to a lazy
    // Note stub or report success before the real document has loaded.
    await page.evaluate(() => sessionStorage.setItem("butterflai-test-delay-hydration", "1"));
    await page.addInitScript(() => {
      if (sessionStorage.getItem("butterflai-test-delay-hydration") !== "1") return;
      sessionStorage.removeItem("butterflai-test-delay-hydration");
      // The Note is already verified in IndexedDB. Bypass the synchronous
      // pagehide recovery mirror so this run necessarily hydrates the IDB stub.
      localStorage.removeItem("paperuss:refresh-recovery:v1");
      let storage;
      const gate = new Promise(resolve => { window.__butterflaiTestResumeHydration = resolve; });
      Object.defineProperty(window, "_paperussStorage", {
        configurable: true,
        get() { return storage; },
        set(api) {
          storage = api;
          const hydrate = api.hydrateNote;
          api.hydrateNote = (...args) => gate.then(() => hydrate(...args));
        },
      });
    });
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(id => {
      const current = window._paperussSurfaceBridges?.getCurrentNote?.();
      return current?.id === id && current.__paperussLazy === true && window.__butterflaiTestResumeHydration;
    }, note.id, { timeout: 15000 });
    await openSavedResponse(page);
    const beforePending = await page.evaluate(() => {
      const current = window._paperussSurfaceBridges.getCurrentNote();
      return { id: current.id, lazy: current.__paperussLazy, leaves: current.leaves.length,
        html: current.leaves[0]?.documentModel?.bodyHtml || "" };
    });
    assert.equal(beforePending.id, note.id);
    assert.equal(beforePending.lazy, true);
    await page.locator("[data-msg-action=insert]").first().click();
    await page.getByText("The workspace is still loading. Please try again when the Note opens.", { exact: true }).last().waitFor();
    const more = page.locator(".butterflai-more-trigger").first();
    for (const action of ["Create Leaves", "Save as New Note"]) {
      await more.click();
      await page.getByRole("menuitem", { name: action }).click();
    }
    // Foliage can be hidden by workspace preferences, so exercise its adapter
    // directly while the current Note is still a lazy stub.
    const blocked = await page.evaluate(() => ({
      conversion: window._paperussAiApp.createFoliageFromResponse("Test", "<p>Test</p>"),
      deck: window._paperussAiApp.createFoliageDeck({ slides: [{ title: "Test" }] }),
      slide: window._paperussFoliageAI.insertText("Test"),
    }));
    for (const result of Object.values(blocked)) {
      assert.equal(result.ok, false);
      assert.match(result.message, /still loading/i);
    }
    assert.ok((await page.locator(".toast").allTextContents()).some(text =>
      text.includes("Could not create a new Note") && text.includes("still loading")));
    assert.equal(await page.locator("#leavesArchitectOverlay").count(), 0);
    const pending = await page.evaluate(() => {
      const current = window._paperussSurfaceBridges.getCurrentNote();
      return { id: current.id, lazy: current.__paperussLazy, leaves: current.leaves.length,
        html: current.leaves[0]?.documentModel?.bodyHtml || "" };
    });
    assert.deepEqual(pending, beforePending, "blocked actions must not change the loading Note");
    await page.evaluate(() => window.__butterflaiTestResumeHydration());
    await waitForHydratedNote(page, note.id);
    assert.equal((await currentBody(page)).split(marker).length - 1, 3);
    await page.locator("[data-msg-action=insert]").first().click();
    await waitForStoredCopies(page, note.id, 4);
    await reloadAndCheck(page, note.id, 4);
    assert.deepEqual(errors, []);
    console.log("PASS: response edits wait for hydration, then persist when retried");
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
