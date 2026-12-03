/*
 * Optional Chromium regression test for Note-to-Foliage conversion. Start a
 * static server at the repository root and install playwright-core and Chromium:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/foliage-conversion.browser.js
 *
 * Exercises the real planner, dialog, stored images, PowerPoint package,
 * persistence, Print-view edits and tablet touch/viewport behavior; no external
 * provider is contacted.
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const url = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;

async function createDocument(page, title, html) {
  const ids = await page.evaluate(async ({ title, html }) => {
    const note = window.createNote({ title, content: html });
    await window.selectNote(note.id);
    const current = window._paperussSurfaceBridges.getCurrentNote();
    return { noteId: current.id, leafId: current.activeLeafId };
  }, { title, html });
  await page.waitForFunction(id => {
    const note = window._paperussSurfaceBridges.getCurrentNote();
    return note?.id === id && note.__paperussLazy !== true && note.leaves?.length;
  }, ids.noteId);
  return ids;
}

async function openConversion(page, ids) {
  await page.evaluate(({ noteId, leafId }) => window._paperussFoliage.openGenerate(noteId, leafId), ids);
  await page.locator(".foliage-converter-dialog").waitFor({ state: "visible" });
}

async function openConversionFromFile(page) {
  await page.locator("#docHubBtn").click();
  await page.locator("#secFoliageBtn").click();
  await page.locator('[data-foliage-entry="generate"]').click();
  await page.locator(".foliage-converter-dialog").waitFor({ state: "visible" });
}

async function openDirectConversionFromFile(page) {
  await page.locator("#docHubBtn").click();
  await page.locator("#secGenerateFoliageBtn").click();
  await page.locator(".foliage-converter-dialog").waitFor({ state: "visible" });
}

async function sourceLeaf(page, leafId) {
  return page.evaluate(id => {
    const note = window._paperussSurfaceBridges.getCurrentNote();
    return JSON.parse(JSON.stringify(note.leaves.find(leaf => leaf.id === id)));
  }, leafId);
}

async function waitForReady(page) {
  await page.waitForFunction(() => {
    const submit = document.querySelector('.foliage-converter-dialog button[type="submit"]');
    return submit && !submit.disabled;
  });
}

async function storeColorImage(page, color) {
  return page.evaluate(async fill => {
    const canvas = document.createElement("canvas"); canvas.width = 3; canvas.height = 3;
    const ctx = canvas.getContext("2d"); ctx.fillStyle = fill; ctx.fillRect(0, 0, 3, 3);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    return window._paperussV33Test.saveMediaBlob(blob, "test-image.png", "image");
  }, color);
}

async function deleteMedia(page, id) {
  await page.evaluate(key => new Promise((resolve, reject) => {
    const request = indexedDB.open("octonotes-media", 2);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction("media", "readwrite");
      tx.objectStore("media").delete(key);
      tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => reject(tx.error);
    };
  }), id);
}

async function putImageRecord(page, id) {
  await page.evaluate(async key => {
    const canvas = document.createElement("canvas"); canvas.width = 3; canvas.height = 3;
    canvas.getContext("2d").fillRect(0, 0, 3, 3);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    await new Promise((resolve, reject) => {
      const request = indexedDB.open("octonotes-media", 2);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result, tx = db.transaction("media", "readwrite");
        tx.objectStore("media").put({ id: key, name: "restored.png", kind: "image", type: "image/png", size: blob.size, blob, createdAt: Date.now() });
        tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => reject(tx.error);
      };
    });
  }, id);
}

async function delayImageDecodes(page, delay) {
  await page.evaluate(ms => {
    if (window.__conversionOriginalImage) throw new Error("image delay already installed");
    const OriginalImage = window.Image, src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
    window.__conversionOriginalImage = OriginalImage;
    window.Image = function (...args) {
      const image = new OriginalImage(...args);
      Object.defineProperty(image, "src", { configurable: true, get() { return src.get.call(image); }, set(value) { setTimeout(() => src.set.call(image, value), ms); } });
      return image;
    };
  }, delay);
}

async function touchSwipe(cdp, page, dx, dy) {
  await page.waitForFunction(() => {
    const slide = document.querySelector("[data-foliage-convert-slide]"), panel = document.querySelector(".foliage-converter-preview-panel");
    if (!slide || !panel) return false;
    const r = slide.getBoundingClientRect(), p = panel.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return r.top >= p.top && r.bottom <= p.bottom && (hit === slide || slide.contains(hit));
  });
  const box = await page.locator("[data-foliage-convert-slide]").boundingBox();
  assert.ok(box && box.width > 100 && box.height > 80, "the preview must be large enough for a touch gesture");
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 7 }] });
  for (let i = 1; i <= 5; i++) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + dx * i / 5, y: y + dy * i / 5, id: 7 }] });
    await page.waitForTimeout(20); // Let Chromium's native scrolling process each touch frame.
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(120);
}

async function assertInViewport(locator, viewport, label, minHeight = 0) {
  const box = await locator.boundingBox();
  assert.ok(box && box.x >= -1 && box.y >= -1 && box.x + box.width <= viewport.width + 1 && box.y + box.height <= viewport.height + 1,
    `${label} must be inside ${viewport.width}×${viewport.height}: ${JSON.stringify(box)}`);
  assert.ok(box.height >= minHeight, `${label} must be at least ${minHeight}px high: ${JSON.stringify(box)}`);
  return box;
}

async function testTabletConversion(browser) {
  // Separate touch context: the normal regression context has a fine pointer.
  const context = await browser.newContext({ viewport: { width: 768, height: 1024 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await context.newPage(), errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("paperuss.ai.settings.v1", JSON.stringify({ provider: "demo" })));
  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussFoliageTest);
    const healthy = await storeColorImage(page, "#3291b0");
    const ids = await createDocument(page, "Tablet field report", `<h1>Brief</h1><p>Summary survives.</p><img data-media-id="${healthy}" alt="Available chart"><img data-media-id="tablet-missing-chart" alt="Missing chart"><h2>Progress</h2><p>Progress survives.</p><h2>Next steps</h2><p>Conclusion survives.</p>`);
    const original = await sourceLeaf(page, ids.leafId);
    await page.waitForFunction(() => document.body.classList.contains("paperuss-tablet-mode"));

    const file = page.locator("#docHubBtn"), entry = page.locator("#secGenerateFoliageBtn");
    await file.tap();
    assert.equal(await entry.isEnabled(), true);
    assert.equal(await entry.evaluate(el => !!el.closest(".doc-hub-secondary-group")), false, "the active-document action should be promoted on tablet");
    const entryBox = await assertInViewport(entry, page.viewportSize(), "tablet File menu entry", 44);
    const menuBox = await page.locator("#docHubPanel").boundingBox();
    assert.ok(entryBox.y >= menuBox.y && entryBox.y + entryBox.height <= menuBox.y + menuBox.height, "the promoted entry should not require scrolling the File menu");
    await entry.tap();
    const dialog = page.locator(".foliage-converter-dialog");
    await dialog.waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement?.id === "docHubBtn");

    // A real local image decode is deliberately delayed so readiness, rather
    // than merely pressing Skip, is required before a deck can be composed.
    await delayImageDecodes(page, 1000);
    await file.tap();
    await entry.tap();
    await dialog.waitFor({ state: "visible" });
    const compose = dialog.locator('button[type="submit"]');
    await page.waitForFunction(() => document.querySelector("[data-foliage-convert-preview]")?.textContent.includes("Checking stored images"));
    assert.equal(await compose.isDisabled(), true);
    await page.waitForFunction(() => document.querySelector("[data-foliage-convert-preview]")?.textContent.includes("unavailable locally"));
    await page.evaluate(() => { window.Image = window.__conversionOriginalImage; delete window.__conversionOriginalImage; });
    assert.equal(await compose.isDisabled(), true);
    const reviewContrast = await page.evaluate(() => {
      const root = document.documentElement, previous = root.getAttribute("data-theme"), result = {};
      const luminance = value => {
        const rgb = value.match(/[\d.]+/g).slice(0, 3).map(Number).map(n => n / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
        return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
      };
      for (const theme of ["light", "dark"]) {
        root.setAttribute("data-theme", theme);
        const review = getComputedStyle(document.querySelector("[data-foliage-convert-review]")), footer = getComputedStyle(document.querySelector(".foliage-converter-dialog .modal-actions"));
        const a = luminance(review.color), b = luminance(footer.backgroundColor);
        result[theme] = { ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05), font: parseFloat(review.fontSize) };
      }
      if (previous === null) root.removeAttribute("data-theme"); else root.setAttribute("data-theme", previous);
      return result;
    });
    for (const [theme, metrics] of Object.entries(reviewContrast)) assert.ok(metrics.ratio >= 4.5 && metrics.font >= 12, `${theme} review link must remain readable: ${JSON.stringify(metrics)}`);

    const portraitDialog = await assertInViewport(dialog, page.viewportSize(), "portrait converter");
    const portraitSlide = await assertInViewport(dialog.locator("[data-foliage-convert-slide]"), page.viewportSize(), "portrait slide preview");
    assert.ok(portraitDialog.width >= 700 && portraitSlide.width >= 330, "tablet portrait should use a larger side-by-side workbench");
    for (const selector of ['[data-foliage-convert="presentationTitle"]', '[data-foliage-convert="density"]', '[data-foliage-convert="imageMode"]', '[data-foliage-convert-prev]', '[data-foliage-convert-next]', '[data-foliage-convert-advanced] summary', '[data-foliage-convert-cancel]', 'button[type="submit"]']) {
      const box = await dialog.locator(selector).boundingBox();
      assert.ok(box && box.height >= 44, `${selector} must have a 44px tablet touch target`);
    }
    await dialog.locator("[data-foliage-convert-review]").tap();
    const recoveryBox = await assertInViewport(dialog.locator("[data-foliage-convert-skip-unavailable]"), page.viewportSize(), "image recovery", 44);
    const footerBox = await dialog.locator(".modal-actions").boundingBox();
    assert.ok(recoveryBox.y + recoveryBox.height <= footerBox.y + 1, "Review should reveal recovery above the pinned footer");
    await dialog.locator("[data-foliage-convert-skip-unavailable]").tap();
    await waitForReady(page);
    assert.equal(await dialog.locator("[data-foliage-convert-skip-unavailable]").getAttribute("aria-pressed"), "true");
    assert.match(await dialog.locator("[data-foliage-convert-preview]").innerText(), /1 unavailable stored image will be omitted by your choice/i);

    // Emulate the reduced and vertically shifted visual viewport used by an
    // iPad keyboard. Chromium cannot open a physical iPad keyboard in CI.
    const title = dialog.locator('[data-foliage-convert="presentationTitle"]');
    await title.tap();
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, "height", { configurable: true, get: () => 560 });
      Object.defineProperty(visualViewport, "offsetTop", { configurable: true, get: () => 30 });
      visualViewport.dispatchEvent(new Event("resize"));
    });
    await page.waitForFunction(() => document.body.classList.contains("virtual-keyboard-open"));
    const keyboard = await page.evaluate(() => {
      const rect = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { top: r.top, bottom: r.bottom }; };
      const styles = getComputedStyle(document.documentElement);
      return { overlay: rect(".foliage-converter-overlay"), dialog: rect(".foliage-converter-dialog"), title: rect('[data-foliage-convert="presentationTitle"]'), footer: rect(".foliage-converter-dialog .modal-actions"), top: styles.getPropertyValue("--tablet-vv-top").trim(), offset: styles.getPropertyValue("--tablet-kb-offset").trim() };
    });
    assert.equal(keyboard.top, "30px");
    assert.equal(keyboard.offset, "434px");
    assert.ok(keyboard.overlay.top >= 29 && keyboard.overlay.bottom <= 591 && keyboard.dialog.top >= 30 && keyboard.dialog.bottom <= 590, JSON.stringify(keyboard));
    assert.ok(keyboard.title.top >= 30 && keyboard.title.bottom <= keyboard.footer.top && keyboard.footer.bottom <= 590, "title and footer must stay within the keyboard's visual viewport");
    await page.evaluate(() => { document.getElementById("toast-container").replaceChildren(); window.toast("Tablet feedback"); });
    const toastTop = await page.locator("#toast-container").evaluate(el => el.getBoundingClientRect().top);
    assert.ok(toastTop >= 30 && toastTop < keyboard.footer.top, "feedback should follow the visual viewport and leave the action bar clear");
    assert.equal(await compose.evaluate(el => { const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return el === hit || el.contains(hit); }), true);
    await title.fill("Tablet briefing");
    await page.waitForFunction(() => document.querySelector("[data-foliage-convert-slide]")?.textContent.includes("Tablet briefing"));
    await waitForReady(page);
    await page.evaluate(() => { delete visualViewport.height; delete visualViewport.offsetTop; visualViewport.dispatchEvent(new Event("resize")); });
    await page.waitForFunction(() => !document.body.classList.contains("virtual-keyboard-open") && getComputedStyle(document.documentElement).getPropertyValue("--tablet-vv-top").trim() === "0px" && getComputedStyle(document.documentElement).getPropertyValue("--tablet-kb-offset").trim() === "0px");
    const readableSummary = dialog.locator("[data-foliage-convert-readable] summary"), readableText = dialog.locator("[data-foliage-convert-slide-text]");
    await readableSummary.tap();
    assert.match(await readableText.innerText(), /Tablet briefing/);
    assert.ok(await readableText.evaluate(el => parseFloat(getComputedStyle(el).fontSize)) >= 13, "slide text should be readable without zooming the miniature");
    assert.ok((await readableSummary.boundingBox()).height >= 44);
    await readableSummary.tap();

    // Cross the stacked breakpoint and rotate while the same dialog is open;
    // title and recovery choices must survive both layout changes.
    await page.setViewportSize({ width: 656, height: 944 });
    await page.waitForFunction(() => innerWidth === 656 && document.body.classList.contains("paperuss-tablet-mode"));
    const stacked = await page.evaluate(() => {
      const a = document.querySelector(".foliage-converter-options").getBoundingClientRect(), b = document.querySelector(".foliage-converter-preview-panel").getBoundingClientRect();
      return { optionsBottom: a.bottom, previewTop: b.top };
    });
    assert.ok(stacked.previewTop >= stacked.optionsBottom - 1, "narrow tablets should stack settings and preview");
    await assertInViewport(dialog.locator('[data-foliage-convert-cancel]'), page.viewportSize(), "narrow tablet Cancel", 44);
    assert.equal(await title.inputValue(), "Tablet briefing");
    assert.equal(await dialog.locator("[data-foliage-convert-skip-unavailable]").getAttribute("aria-pressed"), "true");

    await page.setViewportSize({ width: 1024, height: 640 });
    await page.waitForFunction(() => innerWidth === 1024 && document.body.classList.contains("tablet-landscape"));
    const landscapeDialog = await assertInViewport(dialog, page.viewportSize(), "landscape converter");
    assert.ok(landscapeDialog.width >= 950);
    assert.equal(await title.inputValue(), "Tablet briefing");
    assert.equal(await dialog.locator("[data-foliage-convert-skip-unavailable]").getAttribute("aria-pressed"), "true");
    await dialog.locator("[data-foliage-convert-advanced] summary").tap();
    await dialog.locator('[data-foliage-convert="composition"]').selectOption("faithful");
    await waitForReady(page);
    await dialog.locator("[data-foliage-convert-outline] summary").tap();
    const scrollMetrics = await page.evaluate(() => {
      const options = document.querySelector(".foliage-converter-options"), preview = document.querySelector(".foliage-converter-preview-panel"), footer = document.querySelector(".foliage-converter-dialog .modal-actions");
      const footerTop = footer.getBoundingClientRect().top;
      options.scrollTop = 0; preview.scrollTop = 0;
      const optionsMax = options.scrollHeight - options.clientHeight, previewMax = preview.scrollHeight - preview.clientHeight;
      options.scrollTop = optionsMax;
      const optionsScrolled = options.scrollTop, previewAfterOptions = preview.scrollTop;
      preview.scrollTop = previewMax;
      const previewScrolled = preview.scrollTop, optionsAfterPreview = options.scrollTop, footerAfter = footer.getBoundingClientRect().top;
      options.scrollTop = 0; preview.scrollTop = 0;
      return { optionsMax, previewMax, optionsScrolled, previewAfterOptions, previewScrolled, optionsAfterPreview, footerTop, footerAfter };
    });
    assert.ok(scrollMetrics.optionsMax > 20 && scrollMetrics.previewMax > 20, JSON.stringify(scrollMetrics));
    assert.ok(scrollMetrics.optionsScrolled > 20 && scrollMetrics.previewAfterOptions === 0 && scrollMetrics.previewScrolled > 20 && scrollMetrics.optionsAfterPreview === scrollMetrics.optionsScrolled, "settings and preview must scroll independently");
    assert.ok(Math.abs(scrollMetrics.footerTop - scrollMetrics.footerAfter) < 1, "the action footer must remain pinned");
    await assertInViewport(compose, page.viewportSize(), "landscape Compose", 44);

    // Use actual Chromium touch events instead of dispatching synthetic pointer
    // events, so native vertical scrolling and pointer cancellation are tested.
    const cdp = await context.newCDPSession(page), counter = dialog.locator("[data-foliage-convert-counter]");
    const readCounter = async () => (await counter.innerText()).match(/^(\d+)\s*\/\s*(\d+)$/).slice(1).map(Number);
    const [first, total] = await readCounter();
    assert.equal(first, 1); assert.ok(total >= 3);
    assert.equal(await dialog.locator("[data-foliage-convert-prev]").isDisabled(), true);
    await touchSwipe(cdp, page, 90, 0); // previous at the first boundary
    await touchSwipe(cdp, page, -20, 0); // too short
    await touchSwipe(cdp, page, -100, 90); // mostly diagonal
    assert.deepEqual(await readCounter(), [1, total]);
    const firstSlideText = await readableText.textContent();
    await touchSwipe(cdp, page, -90, 0);
    assert.deepEqual(await readCounter(), [2, total]);
    assert.notEqual(await readableText.textContent(), firstSlideText, "the readable transcript must follow the selected slide");
    assert.match(await dialog.locator("[data-foliage-convert-navigation-status]").textContent(), /Slide 2 of/);
    await touchSwipe(cdp, page, 90, 0);
    assert.deepEqual(await readCounter(), [1, total]);
    assert.equal(await readableText.textContent(), firstSlideText);
    await dialog.locator(`[data-foliage-convert-slide-index="${total - 1}"]`).tap();
    assert.deepEqual(await readCounter(), [total, total]);
    assert.equal(await dialog.locator("[data-foliage-convert-next]").isDisabled(), true);
    await page.evaluate(() => { document.querySelector(".foliage-converter-preview-panel").scrollTop = 0; });
    await touchSwipe(cdp, page, -90, 0); // next at the last boundary
    assert.deepEqual(await readCounter(), [total, total]);
    await page.evaluate(() => {
      window.__tabletPreviewCanceled = 0;
      document.querySelector("[data-foliage-convert-slide]").addEventListener("pointercancel", () => window.__tabletPreviewCanceled++);
      document.querySelector(".foliage-converter-preview-panel").scrollTop = 0;
    });
    // Allow the compositor to settle after scrolling the outline back to the
    // slide before starting a native pan on the same touch device.
    await page.waitForTimeout(400);
    await touchSwipe(cdp, page, 0, -120);
    await page.waitForFunction(() => document.querySelector(".foliage-converter-preview-panel").scrollTop > 0);
    assert.ok(await page.evaluate(() => window.__tabletPreviewCanceled > 0), "native vertical panning should cancel the swipe gesture");
    assert.deepEqual(await readCounter(), [total, total], "vertical panning must not change slides");

    // Wait for the re-planned preview and then actually compose, verifying both
    // the approved omission and the unchanged source rather than only the UI.
    await waitForReady(page);
    await compose.tap();
    await dialog.waitFor({ state: "detached" });
    await page.waitForFunction(() => window._paperussSurfaceBridges.getCurrentNote()?.leaves?.find(leaf => leaf.id === window._paperussSurfaceBridges.getCurrentNote().activeLeafId)?.leafType === "slides");
    const created = await page.evaluate(() => { const note = window._paperussSurfaceBridges.getCurrentNote(); return note.leaves.find(leaf => leaf.id === note.activeLeafId); });
    assert.equal(created.title, "Tablet briefing — Foliage");
    assert.equal(created.slideDeck.slides.length, total);
    assert.equal(created.slideDeck.generatedFrom.composition, "faithful");
    assert.equal(created.slideDeck.generatedFrom.skipUnavailableImages, true);
    assert.equal(created.slideDeck.generatedFrom.unavailableImagesOmitted, 1);
    assert.deepEqual([...new Set(created.slideDeck.slides.flatMap(slide => slide.elements.filter(el => el.type === "image").map(el => el.mediaId)))], [healthy]);
    assert.deepEqual(await sourceLeaf(page, ids.leafId), original);

    const editorNav = page.locator(".foliage-tablet-slide-nav"), editorPrev = page.locator("[data-foliage-tablet-prev]"), editorNext = page.locator("[data-foliage-tablet-next]"), editorCount = page.locator("[data-foliage-tablet-count]");
    await editorNav.waitFor({ state: "visible" });
    assert.equal(await editorCount.innerText(), `1 / ${total}`);
    assert.equal(await editorPrev.isDisabled(), true);
    assert.equal(await editorNext.isEnabled(), true);
    await assertInViewport(editorPrev, page.viewportSize(), "editor previous", 44);
    await assertInViewport(editorNext, page.viewportSize(), "editor next", 44);
    await page.waitForFunction(() => { const canvas = document.getElementById("foliageCanvas")?.getBoundingClientRect(), scroll = document.querySelector(".foliage-stage-scroll")?.getBoundingClientRect(); return canvas && scroll && canvas.width > 500 && canvas.top >= scroll.top && canvas.bottom <= scroll.bottom + 1; });
    const baseWidth = (await page.locator("#foliageCanvas").boundingBox()).width;
    await page.evaluate(() => window._paperussFoliage.setZoom(150));
    await page.waitForFunction(width => document.getElementById("foliageCanvas").getBoundingClientRect().width > width * 1.4, baseWidth);
    await page.evaluate(() => window._paperussFoliage.setZoom(100));
    await page.waitForFunction(width => Math.abs(document.getElementById("foliageCanvas").getBoundingClientRect().width - width) < 2, baseWidth);
    // Canvas fitting must be recalculated when an existing deck changes aspect
    // ratio, and the normal zoom control must continue to work.
    await page.evaluate(() => window._paperussFoliage.slideSize());
    await page.locator('.cap-slide-size-dialog [data-size-preset="a4p"]').tap();
    await page.locator('.cap-slide-size-dialog button[type="submit"]').tap();
    await page.waitForFunction(width => { const canvas = document.getElementById("foliageCanvas").getBoundingClientRect(), scroll = document.querySelector(".foliage-stage-scroll").getBoundingClientRect(); return canvas.width < width * .6 && canvas.height > canvas.width && canvas.bottom <= scroll.bottom + 1; }, baseWidth);
    await page.evaluate(() => window._paperussFoliage.slideSize());
    await page.locator('.cap-slide-size-dialog [data-size-preset="widescreen"]').tap();
    await page.locator('.cap-slide-size-dialog button[type="submit"]').tap();
    await page.waitForFunction(width => document.getElementById("foliageCanvas").getBoundingClientRect().width > width * .95, baseWidth);

    const titleBox = page.locator('#foliageCanvas [data-foliage-type="text"][data-role="title"] .foliage-text-content').first();
    await titleBox.dblclick();
    await page.keyboard.type("TABLET_EDITED_TITLE");
    await editorNext.tap();
    assert.equal(await editorCount.innerText(), `2 / ${total}`);
    await editorPrev.tap();
    assert.equal(await editorCount.innerText(), `1 / ${total}`);
    assert.match(await page.locator("#foliageCanvas").innerText(), /TABLET_EDITED_TITLE/);
    assert.deepEqual(await sourceLeaf(page, ids.leafId), original, "editing a generated slide must not mutate its source");
    await page.evaluate(() => { const toolbar = document.getElementById("foliageToolbar"); toolbar.scrollLeft = toolbar.scrollWidth; });
    await page.waitForFunction(() => document.getElementById("foliageToolbar").scrollLeft > 50);
    const sticky = await page.evaluate(() => { const toolbar = document.getElementById("foliageToolbar").getBoundingClientRect(), nav = document.querySelector(".foliage-tablet-slide-nav").getBoundingClientRect(); return { left: nav.left, right: nav.right, toolbarLeft: toolbar.left, toolbarRight: toolbar.right }; });
    assert.ok(sticky.left >= sticky.toolbarLeft - 1 && sticky.right <= sticky.toolbarRight + 1, `navigation must remain visible as the toolbar scrolls: ${JSON.stringify(sticky)}`);
    for (let index = 1; index < total; index++) await editorNext.tap();
    assert.equal(await editorCount.innerText(), `${total} / ${total}`);
    assert.equal(await editorCount.getAttribute("aria-label"), `Slide ${total} of ${total}`);
    assert.equal(await editorNext.isDisabled(), true);
    assert.equal(await editorPrev.isEnabled(), true);
    await file.tap();
    assert.equal(await entry.isDisabled(), true, "a presentation cannot be used as a document source");
    await file.tap();
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForFunction(() => document.body.classList.contains("tablet-portrait"));
    assert.equal(await editorCount.innerText(), `${total} / ${total}`, "rotation must preserve the selected slide");
    await assertInViewport(editorPrev, page.viewportSize(), "portrait editor previous", 44);
    await editorPrev.tap();
    assert.equal(await editorCount.innerText(), `${total - 1} / ${total}`);

    // A touch phone continues to expose navigation and the direct document
    // action even though the app's tablet mode is not active at this width.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(noteId => window.selectNote(noteId), ids.noteId);
    await editorNav.waitFor({ state: "visible" });
    assert.equal(await page.evaluate(() => document.body.classList.contains("paperuss-tablet-mode")), false);
    await assertInViewport(editorPrev, page.viewportSize(), "phone editor previous", 44);
    await editorPrev.tap();
    assert.equal(await editorCount.innerText(), `${total - 2} / ${total}`);
    await page.evaluate(({ noteId, leafId }) => window._selectLeaf(noteId, leafId), ids);
    await page.evaluate(noteId => window.selectNote(noteId), ids.noteId);
    const more = page.locator("#editorMoreBtn"), phoneEntry = page.locator("#moreGenerateFoliageBtn");
    await more.tap();
    await assertInViewport(phoneEntry, page.viewportSize(), "phone Generate Foliage", 44);
    await phoneEntry.tap();
    await dialog.waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    await page.waitForFunction(() => document.activeElement?.id === "editorMoreBtn");
    assert.deepEqual(await sourceLeaf(page, ids.leafId), original);
    assert.equal(await page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote().leaves.length), 2);
    await more.tap();
    await phoneEntry.tap();
    await page.waitForFunction(() => document.querySelector("[data-foliage-convert-preview]")?.textContent.includes("unavailable locally"));
    await dialog.locator("[data-foliage-convert-review]").tap();
    await dialog.locator("[data-foliage-convert-skip-unavailable]").tap();
    await waitForReady(page);
    await compose.tap();
    await dialog.waitFor({ state: "detached" });
    const phoneResult = await page.evaluate(deckId => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return { count: note.leaves.length, previous: note.leaves.find(leaf => leaf.id === deckId), current: note.leaves.find(leaf => leaf.id === note.activeLeafId) };
    }, created.id);
    assert.equal(phoneResult.count, 3, "phone composition should create a separate deck");
    assert.ok(phoneResult.previous.slideDeck.slides.some(slide => slide.elements.some(el => el.type === "text" && el.content.includes("TABLET_EDITED_TITLE"))), "phone composition must not overwrite the earlier edited deck");
    assert.equal(phoneResult.current.slideDeck.generatedFrom.leafId, ids.leafId);
    assert.equal(phoneResult.current.slideDeck.generatedFrom.skipUnavailableImages, true);
    assert.deepEqual(await sourceLeaf(page, ids.leafId), original);
    assert.deepEqual(errors, [], `unexpected tablet browser errors: ${errors.join("; ")}`);
    console.log("PASS: tablet entry, keyboard viewport, rotation, independent scrolling, touch preview and editable deck navigation");
  } finally {
    await context.close();
  }
}

async function main() {
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("paperuss.ai.settings.v1", JSON.stringify({ provider: "demo" })));
  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussFoliageTest);
    await page.waitForTimeout(1000);

    const scenarios = await page.evaluate(() => {
      const api = window._paperussFoliageTest;
      const theme = { accent: "#315A45", titleColor: "#172033", bodyColor: "#172033" };
      const inspect = (html, options = {}) => {
        const plan = api.buildSlidesFromHtml(html, { fallbackTitle: "Deck", titleSlide: "no", sectionSlides: "no", ...options });
        const slides = plan.slides.map(slide => ({
          kind: slide.kind, title: slide.title, items: slide.items, images: slide.images,
          elements: api.makeGeneratedSlide(slide, null, null, theme).elements,
        }));
        return { sectionTitles: plan.sections.map(s => s.headingText), skipped: plan.skipped, hasContent: plan.hasContent, slides };
      };
      const tableRows = Array.from({ length: 9 }, (_, i) => `<tr><td>ROW_${i + 1}</td><td>VALUE_${i + 1}</td><td></td></tr>`).join("");
      return {
        mixed: inspect('<h2>Performance</h2><p>Revenue $500.</p><p>Growth 25%.</p><p>Keep this nonnumeric conclusion.</p>'),
        metrics: inspect('<h2>Performance</h2><p>Revenue $500.</p><p>Growth 25%.</p>'),
        quote: inspect('<h2>People</h2><blockquote>A meaningful quote.</blockquote><img data-media-id="quote-image">'),
        table: inspect(`<h2>Sales</h2><table><thead><tr><th>Name</th><th>Value</th><th>Empty header</th></tr></thead><tbody>${tableRows}</tbody></table><p>AFTER_TABLE_TEXT</p><img data-media-id="table-image">`, { maxBullets: 10 }),
        tableImage: inspect('<h2>Data</h2><table><tr><th>Item</th></tr><tr><td>A<img data-media-id="cell-image"></td></tr></table>'),
        headerOnly: inspect('<h2>Header</h2><table><tr><th>North</th><th>South</th></tr></table>'),
        captionOnly: inspect('<h2>Caption</h2><table><caption>CAPTION_ONLY</caption></table>'),
        outline: inspect('<h1>Agenda</h1><h2>Intro</h2><h2>Research</h2><h2>Conclusion</h2>'),
        nested: inspect('<div><section><h1>Chapter One</h1><p>One<br>Two</p></section><section><h1>Chapter Two</h1><p>Third <strong>word</strong>.</p></section></div>'),
        lists: inspect('<h2>Tasks</h2><ol start="7"><li>First<br>line<ul><li>Nested item</li></ul></li><li value="12">Second</li></ol><ul data-paperuss-widget="todo-list"><li><input type="checkbox" checked>Done</li><li><input type="checkbox">Open</li></ul>'),
        code: inspect('<h2>Code</h2><pre>if (ready) {\n  run();\n}</pre>'),
        unicode: inspect('<h1>第一章</h1><h2>第二節</h2><p>內容</p>', { splitLevel: "1" }),
        punctuation: inspect('<h2>Marks</h2><p>!!! ' + 'word '.repeat(50) + '</p>'),
        controls: inspect('<h2>Form</h2><table><tr><th>State</th></tr><tr><td>Choice <input type="checkbox" checked><input type="text" value="private"></td></tr></table><p>Text <button>control label</button></p>'),
        unsupported: inspect('<h2>Media</h2><p>Before <img src="https://example.com/a.png"> after <video></video></p><figure><img src="data:image/png;base64,AA=="><figcaption>Figure caption</figcaption></figure><p><span data-paperuss-widget="task">widget</span><iframe src="about:blank"></iframe></p><ul><li>Item<img src="https://example.com/b.png"></li></ul>'),
        invalidIds: inspect('<h2>Untrusted IDs</h2><p>Keep text</p><img data-media-id="https://example.invalid/tracker.png"><img data-media-id="data:image/png;base64,AA=="><img data-media-id="blob:unexpected">'),
        first: inspect('<h2>Pictures</h2><img data-media-id="one"><img data-media-id="two"><img data-media-id="three">', { imageMode: "first" }),
        firstRecover: inspect('<h2>Pictures</h2><img data-media-id="one"><img data-media-id="two"><img data-media-id="three">', { imageMode: "first", unavailableImageIds: ["one"] }),
        none: inspect('<h2>Pictures</h2><img data-media-id="one"><img data-media-id="two"><table><tr><td>secret</td></tr></table>', { imageMode: "none", convertTables: false }),
        empty: inspect('<p><img src="data:image/png;base64,AA=="></p>'),
        large: inspect(Array.from({ length: 105 }, (_, i) => `<h2>Part ${i + 1}</h2><p>Body ${i + 1}</p>`).join("")),
      };
    });
    const text = result => result.slides.flatMap(slide => slide.elements.filter(el => el.type === "text").map(el => el.content)).join("\n");
    const images = result => result.slides.flatMap(slide => slide.elements.filter(el => el.type === "image").map(el => el.mediaId));
    assert.equal(scenarios.mixed.slides[0].kind, "content");
    for (const value of ["Revenue $500", "Growth 25%", "Keep this nonnumeric conclusion"]) assert.match(text(scenarios.mixed), new RegExp(value.replace("$", "\\$")));
    assert.equal(scenarios.metrics.slides[0].kind, "metrics", "all-metric content should still use metric cards");
    assert.match(text(scenarios.quote), /A meaningful quote/);
    assert.deepEqual(images(scenarios.quote), ["quote-image"]);
    for (let i = 1; i <= 9; i++) assert.match(text(scenarios.table), new RegExp(`ROW_${i}\\b`));
    assert.match(text(scenarios.table), /Empty header/);
    assert.match(text(scenarios.table), /AFTER_TABLE_TEXT/);
    assert.deepEqual(images(scenarios.table), ["table-image"]);
    assert.ok(scenarios.table.slides.filter(slide => slide.kind === "table").every(slide => slide.items.length <= 6));
    assert.match(text(scenarios.tableImage), /Item: A/);
    assert.deepEqual(images(scenarios.tableImage), ["cell-image"]);
    assert.match(text(scenarios.headerOnly), /North.*South/);
    assert.match(text(scenarios.captionOnly), /CAPTION_ONLY/);
    assert.ok(scenarios.captionOnly.skipped.includes("empty-table"));
    assert.deepEqual(scenarios.outline.slides.map(slide => slide.title), ["Agenda", "Intro", "Research", "Conclusion"]);
    assert.deepEqual(scenarios.nested.sectionTitles, ["Chapter One", "Chapter Two"]);
    assert.match(text(scenarios.nested), /One Two/);
    assert.match(text(scenarios.nested), /Third word/);
    assert.match(text(scenarios.lists), /7\. First line/);
    assert.match(text(scenarios.lists), /Nested item/);
    assert.match(text(scenarios.lists), /12\. Second/);
    assert.match(text(scenarios.lists), /\[x\] Done/);
    assert.match(text(scenarios.lists), /\[ \] Open/);
    assert.match(text(scenarios.code), /if \(ready\) \{\n  run\(\);\n\}/);
    assert.match(text(scenarios.unicode), /第一章/);
    assert.match(text(scenarios.unicode), /第二節/);
    assert.match(text(scenarios.punctuation), /!!!/);
    assert.match(text(scenarios.controls), /Choice \[x\]/);
    assert.equal(scenarios.controls.skipped.filter(x => x === "form-control").length, 2);
    assert.equal(scenarios.unsupported.skipped.filter(x => x === "image-without-media-id").length, 3);
    for (const reason of ["media-attachment", "widget", "embedded-content"]) assert.ok(scenarios.unsupported.skipped.includes(reason), reason);
    assert.match(text(scenarios.unsupported), /Figure caption/);
    assert.equal(scenarios.invalidIds.skipped.filter(x => x === "invalid-image-id").length, 3);
    assert.equal(images(scenarios.invalidIds).length, 0);
    assert.deepEqual(images(scenarios.first), ["one"]);
    assert.equal(scenarios.first.skipped.filter(x => x === "image-after-first").length, 2);
    assert.deepEqual(images(scenarios.firstRecover), ["two"]);
    assert.equal(scenarios.firstRecover.skipped.filter(x => x === "image-unavailable").length, 1);
    assert.equal(scenarios.firstRecover.skipped.filter(x => x === "image-after-first").length, 1);
    assert.equal(images(scenarios.none).length, 0);
    assert.equal(scenarios.none.skipped.filter(x => x === "image-excluded").length, 2);
    assert.ok(scenarios.none.skipped.includes("table"));
    assert.equal(scenarios.empty.hasContent, false);
    assert.equal(scenarios.large.slides.length, 105);
    console.log("PASS: planner retains mixed content, outlines, lists, captions, code, tables and assigned images");

    const storedImage = await page.evaluate(async () => {
      const binary = atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6Z9kAAAAASUVORK5CYII=");
      const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
      return window._paperussV33Test.saveMediaBlob(new Blob([bytes], { type: "image/png" }), "conversion.png", "image");
    });
    const richHtml = `<h1>Field Survey</h1><p>Revenue $500.</p><p>Growth 25%.</p><p>KEEP_CONCLUSION</p>` +
      `<h2>People</h2><blockquote>QUOTE_MARKER</blockquote><img data-media-id="${storedImage}" alt="Survey image">` +
      '<h2>Data</h2><table><tr><th>Name</th><th>Value</th></tr><tr><td>TABLE_ALPHA</td><td>TABLE_ONE</td></tr></table><p>AFTER_TABLE_MARKER</p>' +
      '<p><img src="data:image/png;base64,AA==" alt="external marker"></p>';
    const rich = await createDocument(page, "Conversion Fidelity", richHtml);
    await openConversionFromFile(page);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement?.id === "docHubBtn");
    await openConversionFromFile(page);
    const dialog = page.locator(".foliage-converter-dialog");
    const preview = dialog.locator("[data-foliage-convert-preview]");
    const compose = dialog.locator('button[type="submit"]');
    await compose.waitFor({ state: "visible" });
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    assert.match(await preview.innerText(), /external or pasted image/i);
    assert.match(await dialog.locator("[data-foliage-convert-review]").innerText(), /1 item omitted or simplified/i);
    const titleInput = dialog.locator('[data-foliage-convert="presentationTitle"]');
    const stage = dialog.locator("[data-foliage-convert-slide]");
    await titleInput.fill("   ");
    assert.equal(await titleInput.getAttribute("aria-invalid"), "true");
    assert.equal(await dialog.locator("[data-foliage-convert-title-error]").isVisible(), true);
    assert.equal(await compose.isDisabled(), true);
    await titleInput.fill("Custom survey");
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    assert.equal(await titleInput.evaluate(el => document.activeElement === el), true, "async preview must not steal focus while editing the title");
    await page.keyboard.type(" revised", { delay: 30 });
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    assert.equal(await titleInput.evaluate(el => document.activeElement === el), true);
    assert.match(await stage.getAttribute("aria-label"), /Custom survey revised/);
    assert.match(await stage.innerText(), /Custom survey revised/);
    // Test the shared modal focus trap in both directions and keep focus inside
    // the dialog while content is updated asynchronously.
    await titleInput.focus();
    await page.keyboard.press("Shift+Tab");
    assert.equal(await compose.evaluate(el => document.activeElement === el), true);
    await page.keyboard.press("Tab");
    assert.equal(await titleInput.evaluate(el => document.activeElement === el), true);
    await dialog.locator('[data-foliage-convert="density"]').selectOption("detailed");
    await dialog.locator("[data-foliage-convert-advanced] summary").click();
    await dialog.locator('[data-foliage-convert="composition"]').selectOption("faithful");
    await dialog.locator('[data-foliage-convert="titleSlide"]').selectOption("no");
    await dialog.locator('[data-foliage-convert="sectionSlides"]').selectOption("no");
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    const expected = await page.evaluate(({ leafId }) => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      const source = note.leaves.find(leaf => leaf.id === leafId);
      const plan = window._paperussFoliageTest.buildSlidesFromHtml(source.documentModel.bodyHtml, {
        fallbackTitle: "Custom survey revised", splitLevel: "auto", density: "detailed", composition: "faithful",
        sectionSlides: "no", imageMode: "smart", convertTables: true, titleSlide: "no",
      });
      return { count: plan.slides.length, sourceUpdatedAt: source.updatedAt };
    }, rich);
    assert.match(await preview.innerText(), new RegExp(`^${expected.count} slides? planned`));
    await dialog.locator("[data-foliage-convert-outline] summary").click();
    const outline = dialog.locator("[data-foliage-convert-slide-index]");
    assert.equal(await outline.count(), expected.count);
    const renderedSlides = [];
    for (let i = 0; i < expected.count; i++) {
      await outline.nth(i).click();
      assert.equal(await outline.nth(i).getAttribute("aria-current"), "true");
      assert.match(await dialog.locator("[data-foliage-convert-navigation-status]").textContent(), new RegExp(`Slide ${i + 1} of ${expected.count}`));
      renderedSlides.push(await stage.evaluate(el => ({
        texts: [...el.querySelectorAll('[data-foliage-type="text"] .foliage-text-content')].map(node => node.textContent),
        images: [...el.querySelectorAll('img[data-foliage-media-id]')].map(node => node.dataset.foliageMediaId),
        label: el.getAttribute("aria-label"),
      })));
    }
    const imageSlide = renderedSlides.find(slide => slide.images.includes(storedImage));
    assert.ok(imageSlide, "a stored image must appear in the slide-by-slide preview");
    assert.match(imageSlide.label, /QUOTE_MARKER/);
    assert.match(imageSlide.label, /Image: Survey image/);
    const original = await sourceLeaf(page, rich.leafId);
    await compose.click();
    await page.locator(".foliage-converter-dialog").waitFor({ state: "detached" });
    await page.waitForTimeout(1200);
    const created = await page.evaluate(() => {
      const note = window._paperussSurfaceBridges.getCurrentNote(), deckLeaf = note.leaves.find(leaf => leaf.id === note.activeLeafId);
      return { deckLeaf: JSON.parse(JSON.stringify(deckLeaf)), relation: window._paperussFoliage.sourceStatus() };
    });
    assert.equal(created.deckLeaf.leafType, "slides");
    assert.equal(await page.locator(".foliage-tablet-slide-nav").isVisible(), false, "fine-pointer desktop keeps its existing editor navigation");
    assert.equal(created.deckLeaf.title, "Custom survey revised — Foliage");
    assert.equal(created.deckLeaf.slideDeck.generatedFrom.presentationTitle, "Custom survey revised");
    assert.equal(created.deckLeaf.slideDeck.generatedFrom.density, "detailed");
    assert.equal(created.deckLeaf.slideDeck.generatedFrom.composition, "faithful");
    assert.equal(created.deckLeaf.slideDeck.slides.length, expected.count);
    created.deckLeaf.slideDeck.slides.forEach((slide, i) => {
      assert.deepEqual(renderedSlides[i].texts, slide.elements.filter(el => el.type === "text").map(el => el.content.replace(/\n/g, "")), `slide ${i + 1} text must match its actual preview`);
      assert.deepEqual(renderedSlides[i].images, slide.elements.filter(el => el.type === "image").map(el => el.mediaId), `slide ${i + 1} images must match its actual preview`);
    });
    assert.equal(created.deckLeaf.slideDeck.generatedFrom.noteId, rich.noteId);
    assert.equal(created.deckLeaf.slideDeck.generatedFrom.leafId, rich.leafId);
    assert.equal(created.deckLeaf.slideDeck.generatedFrom.sourceUpdatedAt, expected.sourceUpdatedAt);
    assert.equal(created.relation.sourceLeafId, rich.leafId);
    assert.equal(created.relation.changed, false);
    assert.deepEqual(await sourceLeaf(page, rich.leafId), original, "conversion must not change the source Leaf");
    const deckElements = created.deckLeaf.slideDeck.slides.flatMap(slide => slide.elements);
    const deckText = deckElements.filter(el => el.type === "text").map(el => el.content).join("\n");
    for (const value of ["KEEP_CONCLUSION", "QUOTE_MARKER", "TABLE_ALPHA", "TABLE_ONE", "AFTER_TABLE_MARKER"]) assert.match(deckText, new RegExp(value));
    assert.ok(deckElements.some(el => el.type === "image" && el.mediaId === storedImage));
    assert.ok(deckElements.filter(el => el.type === "text").every(el => !el.style.truncated), "representative slides should fit after deck-wide reflow");
    const titleBox = page.locator('#foliageCanvas [data-foliage-type="text"][data-role="title"] .foliage-text-content').first();
    await titleBox.dblclick(); // The editor selects the existing text for replacement.
    await page.keyboard.type("EDITED_SLIDE_TITLE");
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForFunction(() => {
      const note = window._paperussSurfaceBridges.getCurrentNote(), deck = note.leaves.find(leaf => leaf.id === note.activeLeafId).slideDeck;
      return deck.slides.some(slide => slide.elements.some(el => el.type === "text" && el.content.includes("EDITED_SLIDE_TITLE")));
    });
    assert.deepEqual(await sourceLeaf(page, rich.leafId), original, "editing generated slides must not edit the source");
    const pptx = await page.evaluate(async () => {
      const note = window._paperussSurfaceBridges.getCurrentNote(), leaf = note.leaves.find(item => item.id === note.activeLeafId);
      const zip = await window._paperussFoliage.buildPptxPackage(leaf.slideDeck, leaf.title);
      const read = async name => { const file = zip.file(name); return !file ? "" : typeof file.async === "function" ? file.async("text") : file.asText(); };
      const slides = await Promise.all(leaf.slideDeck.slides.map((_, i) => read(`ppt/slides/slide${i + 1}.xml`)));
      const rels = await Promise.all(leaf.slideDeck.slides.map((_, i) => read(`ppt/slides/_rels/slide${i + 1}.xml.rels`)));
      return { slides: slides.join("\n"), rels: rels.join("\n"), media: Object.keys(zip.files).filter(name => /^ppt\/media\/image\d+\.png$/.test(name)) };
    });
    for (const value of ["KEEP_CONCLUSION", "QUOTE_MARKER", "TABLE_ALPHA", "TABLE_ONE", "AFTER_TABLE_MARKER"]) assert.match(pptx.slides, new RegExp(value));
    assert.match(pptx.slides, /EDITED_SLIDE_TITLE/);
    assert.match(pptx.slides, /<p:pic>/);
    assert.match(pptx.rels, /relationships\/image/);
    assert.ok(pptx.media.length > 0, "PowerPoint package should contain the stored image blob");
    await page.evaluate(() => window._paperussV33Test.flushPrimaryPersist({ requireIndexedDb: true, timeoutMs: 12000 }));
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussSurfaceBridges);
    await page.evaluate(id => window.selectNote(id), rich.noteId);
    await page.waitForFunction(id => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return note?.id === id && note.__paperussLazy !== true;
    }, rich.noteId);
    const afterReload = await page.evaluate(({ sourceId, deckId }) => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return { source: note.leaves.find(leaf => leaf.id === sourceId), deck: note.leaves.find(leaf => leaf.id === deckId) };
    }, { sourceId: rich.leafId, deckId: created.deckLeaf.id });
    assert.deepEqual(afterReload.source, original);
    assert.equal(afterReload.deck.slideDeck.generatedFrom.leafId, rich.leafId);
    assert.equal(afterReload.deck.slideDeck.slides.length, expected.count);
    assert.ok(afterReload.deck.slideDeck.slides.some(slide => slide.elements.some(el => el.type === "text" && el.content.includes("EDITED_SLIDE_TITLE"))));
    // The direct File action stays available on a document even after the
    // normal Foliage switch starts opening its already-linked deck.
    await page.locator("#docHubBtn").click();
    assert.equal(await page.locator("#secGenerateFoliageBtn").isDisabled(), true, "a presentation is not a document source");
    await page.locator("#docHubBtn").click();
    await page.evaluate(({ noteId, leafId }) => window._selectLeaf(noteId, leafId), rich);
    await page.waitForFunction(id => window._paperussSurfaceBridges.getCurrentNote()?.activeLeafId === id, rich.leafId);
    await openDirectConversionFromFile(page);
    await page.locator('[data-foliage-convert="presentationTitle"]').fill("Second pass");
    await waitForReady(page);
    await page.locator('.foliage-converter-dialog button[type="submit"]').click();
    await page.locator(".foliage-converter-dialog").waitFor({ state: "detached" });
    const secondPass = await page.evaluate(({ sourceId, deckId }) => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return { source: note.leaves.find(leaf => leaf.id === sourceId), previous: note.leaves.find(leaf => leaf.id === deckId), created: note.leaves.find(leaf => leaf.id === note.activeLeafId), count: note.leaves.length };
    }, { sourceId: rich.leafId, deckId: created.deckLeaf.id });
    assert.equal(secondPass.count, 3);
    assert.deepEqual(secondPass.source, original);
    assert.deepEqual(secondPass.previous.slideDeck, afterReload.deck.slideDeck, "a new conversion must not overwrite the first deck");
    assert.equal(secondPass.created.title, "Second pass — Foliage");
    assert.equal(secondPass.created.slideDeck.generatedFrom.leafId, rich.leafId);
    await page.evaluate(({ noteId, leafId }) => window._selectLeaf(noteId, leafId), rich);
    await page.waitForFunction(id => window._paperussSurfaceBridges.getCurrentNote()?.activeLeafId === id, rich.leafId);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.evaluate(id => window.selectNote(id), rich.noteId);
    const mobileTrigger = page.locator("#editorMoreBtn");
    await mobileTrigger.click();
    const mobileGenerate = page.locator("#moreGenerateFoliageBtn"), mobileMenu = page.locator("#editorMorePanel");
    assert.equal(await mobileTrigger.getAttribute("aria-expanded"), "true");
    const mobileMenuBox = await mobileMenu.boundingBox(), mobileGenerateBox = await mobileGenerate.boundingBox();
    assert.ok(mobileMenuBox && mobileMenuBox.y >= 0 && mobileMenuBox.y + mobileMenuBox.height <= 568, `mobile document actions must not be clipped above the viewport: ${JSON.stringify(mobileMenuBox)}`);
    assert.ok(mobileGenerateBox && mobileGenerateBox.height >= 44 && mobileGenerateBox.y >= 0 && mobileGenerateBox.y + mobileGenerateBox.height <= 568);
    await page.keyboard.press("Escape");
    assert.equal(await mobileTrigger.getAttribute("aria-expanded"), "false");
    assert.equal(await mobileMenu.isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "editorMoreBtn");
    await mobileTrigger.click();
    await mobileGenerate.click();
    assert.equal(await mobileTrigger.getAttribute("aria-expanded"), "false");
    await page.locator(".foliage-converter-dialog").waitFor({ state: "visible" });
    await waitForReady(page);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement?.id === "editorMoreBtn");
    assert.equal(await page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote().leaves.length), 3);
    assert.deepEqual(await sourceLeaf(page, rich.leafId), original);
    await page.setViewportSize({ width: 1200, height: 800 });
    console.log("PASS: dialog preview matches the saved editable deck, source link and PowerPoint image/text output");

    const corruptImage = await page.evaluate(() => window._paperussV33Test.saveMediaBlob(new Blob(["not an image"], { type: "image/png" }), "broken.png", "image"));
    const warningDoc = await createDocument(page, "Warnings", `<h2>Media</h2><p>Keep text <img data-media-id="missing-stored-image" alt="missing"><img data-media-id="${corruptImage}" alt="unreadable"><img data-media-id="${storedImage}" alt="available"><img src="https://example.com/external.png"></p><table><tr><td>Skipped table</td></tr></table>`);
    const warningSource = await sourceLeaf(page, warningDoc.leafId);
    await openConversion(page, warningDoc);
    const warningDialog = page.locator(".foliage-converter-dialog");
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("unavailable locally"));
    assert.equal(await warningDialog.locator('button[type="submit"]').isDisabled(), true);
    assert.match(await warningDialog.locator("[data-foliage-convert-preview]").innerText(), /2 stored images are unavailable/i);
    assert.match(await warningDialog.locator("[data-foliage-convert-preview]").innerText(), /external or pasted image/i);
    await page.setViewportSize({ width: 390, height: 660 });
    const buttonBox = await warningDialog.locator('button[type="submit"]').boundingBox();
    assert.ok(buttonBox && buttonBox.y + buttonBox.height <= 660, "mobile actions must remain visible while the dialog scrolls");
    const review = warningDialog.locator("[data-foliage-convert-review]");
    const reviewBox = await review.boundingBox();
    assert.ok(reviewBox && reviewBox.y >= 0 && reviewBox.y + reviewBox.height <= 660, "mobile omissions/issues must be visible in the pinned footer");
    await review.click();
    assert.equal(await warningDialog.locator("[data-foliage-convert-preview]").evaluate(el => document.activeElement === el), true);
    const skipOnMobile = await warningDialog.locator("[data-foliage-convert-skip-unavailable]").boundingBox();
    assert.ok(skipOnMobile && skipOnMobile.y >= 0 && skipOnMobile.y + skipOnMobile.height < reviewBox.y, "review should bring image recovery controls above the pinned footer");
    assert.ok(skipOnMobile.height >= 44, "image recovery must have a touch-friendly target");
    await warningDialog.locator('[data-foliage-convert="imageMode"]').selectOption("none");
    await warningDialog.locator("[data-foliage-convert-advanced] summary").click();
    await warningDialog.locator('[data-foliage-convert="tables"]').selectOption("skip");
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    const warnings = await warningDialog.locator("[data-foliage-convert-preview]").innerText();
    assert.match(warnings, /3 stored images omitted by Text only/i);
    assert.match(warnings, /table omitted by Skip tables/i);
    assert.match(await review.innerText(), /5 items omitted or simplified/i);
    const omissionBox = await review.boundingBox();
    assert.ok(omissionBox && omissionBox.y >= 0 && omissionBox.y + omissionBox.height <= 660, "non-blocking omissions must remain visible on mobile");
    await page.setViewportSize({ width: 1200, height: 800 });
    await warningDialog.locator('[data-foliage-convert="imageMode"]').selectOption("smart");
    await warningDialog.locator('[data-foliage-convert="tables"]').selectOption("convert");
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("unavailable locally"));
    const skipUnavailable = warningDialog.locator("[data-foliage-convert-skip-unavailable]");
    await skipUnavailable.click();
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    assert.equal(await skipUnavailable.getAttribute("aria-pressed"), "true");
    assert.equal(await skipUnavailable.evaluate(el => document.activeElement === el), true, "recovery checks must preserve keyboard focus");
    assert.match(await warningDialog.locator("[data-foliage-convert-preview]").innerText(), /2 unavailable stored images will be omitted by your choice/i);
    assert.match(await warningDialog.locator("[data-foliage-convert-review]").innerText(), /omitted or simplified/i);
    await warningDialog.locator('button[type="submit"]').click();
    await warningDialog.waitFor({ state: "detached" });
    const recovered = await page.evaluate(() => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return note.leaves.find(leaf => leaf.id === note.activeLeafId);
    });
    assert.deepEqual([...new Set(recovered.slideDeck.slides.flatMap(slide => slide.elements.filter(el => el.type === "image").map(el => el.mediaId)))], [storedImage]);
    assert.equal(recovered.slideDeck.generatedFrom.skipUnavailableImages, true);
    assert.equal(recovered.slideDeck.generatedFrom.unavailableImagesOmitted, 2);
    assert.deepEqual(await sourceLeaf(page, warningDoc.leafId), warningSource);

    const transientImage = await page.evaluate(async () => {
      const canvas = document.createElement("canvas"); canvas.width = 3; canvas.height = 3;
      const ctx = canvas.getContext("2d"); ctx.fillStyle = "#e83142"; ctx.fillRect(0, 0, 3, 3);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
      return window._paperussV33Test.saveMediaBlob(blob, "transient.png", "image");
    });
    const transientDoc = await createDocument(page, "Disappearing image", `<h2>Media</h2><p>Text survives</p><img data-media-id="${transientImage}">`);
    await openConversion(page, transientDoc);
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    await deleteMedia(page, transientImage);
    await page.locator('.foliage-converter-dialog button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("unavailable locally"));
    assert.equal(await page.locator('.foliage-converter-dialog button[type="submit"]').isDisabled(), true);
    assert.equal(await page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote().leaves.length), 1, "an image lost after preview must not create a broken deck");
    await page.locator("[data-foliage-convert-cancel]").click();
    console.log("PASS: unavailable images block composition; deliberate and unsupported omissions are explained");

    // The "first image" setting should fall forward to the first available
    // image, while separately explaining every explicit omission.
    const extraImage = await storeColorImage(page, "#2d8ad0");
    const firstDoc = await createDocument(page, "First usable image", `<h2>Gallery</h2><p>Gallery text</p><img data-media-id="first-missing"><img data-media-id="${storedImage}" alt="first available"><img data-media-id="${extraImage}" alt="next available">`);
    const firstSource = await sourceLeaf(page, firstDoc.leafId);
    await openConversion(page, firstDoc);
    const firstDialog = page.locator(".foliage-converter-dialog");
    await firstDialog.locator('[data-foliage-convert="imageMode"]').selectOption("first");
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("unavailable locally"));
    await firstDialog.locator("[data-foliage-convert-skip-unavailable]").click();
    await waitForReady(page);
    const firstWarnings = await firstDialog.locator("[data-foliage-convert-preview]").innerText();
    assert.match(firstWarnings, /1 unavailable stored image will be omitted by your choice/i);
    assert.match(firstWarnings, /1 additional stored image omitted by First image per section/i);
    assert.deepEqual(await firstDialog.locator('[data-foliage-convert-slide] img[data-foliage-media-id]').evaluateAll(nodes => nodes.map(node => node.dataset.foliageMediaId)), [storedImage]);
    await firstDialog.locator('button[type="submit"]').click();
    await firstDialog.waitFor({ state: "detached" });
    const firstDeck = await page.evaluate(() => { const note = window._paperussSurfaceBridges.getCurrentNote(); return note.leaves.find(leaf => leaf.id === note.activeLeafId).slideDeck; });
    assert.deepEqual([...new Set(firstDeck.slides.flatMap(slide => slide.elements.filter(el => el.type === "image").map(el => el.mediaId)))], [storedImage]);
    assert.deepEqual(await sourceLeaf(page, firstDoc.leafId), firstSource);

    // If removing unavailable images would leave no real source content,
    // composition stays disabled instead of creating an empty deck.
    const emptyImageDoc = await createDocument(page, "Only unavailable media", '<p><img data-media-id="only-missing"></p>');
    await openConversion(page, emptyImageDoc);
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("unavailable locally"));
    await page.locator("[data-foliage-convert-skip-unavailable]").click();
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("no supported content"));
    assert.equal(await page.locator('.foliage-converter-dialog button[type="submit"]').isDisabled(), true);
    assert.equal(await page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote().leaves.length), 1);
    await page.locator("[data-foliage-convert-cancel]").click();

    // A recheck picks up a restored blob without requiring a dialog restart.
    const restoreId = "test-restored-local-image";
    const restoredDoc = await createDocument(page, "Restore and retry", `<h2>Restoration</h2><p>Keep this</p><img data-media-id="${restoreId}" alt="restored">`);
    const restoredSource = await sourceLeaf(page, restoredDoc.leafId);
    await openConversion(page, restoredDoc);
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("unavailable locally"));
    await putImageRecord(page, restoreId);
    await page.locator("[data-foliage-convert-recheck]").click();
    await waitForReady(page);
    assert.match(await page.locator("[data-foliage-convert-preview]").innerText(), /availability refreshed/i);
    assert.equal(await page.locator('[data-foliage-convert="imageMode"]').evaluate(el => document.activeElement === el), true, "focus should return to the image setting when recovery controls disappear");
    await page.waitForFunction(id => [...document.querySelectorAll('[data-foliage-convert-slide] img')].some(img => img.dataset.foliageMediaId === id && img.complete && img.naturalWidth > 0), restoreId);
    await page.locator('.foliage-converter-dialog button[type="submit"]').click();
    await page.locator(".foliage-converter-dialog").waitFor({ state: "detached" });
    const restoredDeck = await page.evaluate(() => { const note = window._paperussSurfaceBridges.getCurrentNote(); return note.leaves.find(leaf => leaf.id === note.activeLeafId).slideDeck; });
    assert.ok(restoredDeck.slides.some(slide => slide.elements.some(el => el.type === "image" && el.mediaId === restoreId)));
    assert.deepEqual(await sourceLeaf(page, restoredDoc.leafId), restoredSource);

    // A late loss of a different image changes an already-approved skip plan.
    // The first submit refreshes and asks for review; the second uses precisely
    // the reviewed plan and preserves the remaining healthy image.
    const changingImage = await storeColorImage(page, "#8a2bb9");
    const changedDoc = await createDocument(page, "Changing availability", `<h2>Changing</h2><p>Always keep this text</p><img data-media-id="already-missing"><img data-media-id="${changingImage}"><img data-media-id="${storedImage}">`);
    const changedSource = await sourceLeaf(page, changedDoc.leafId);
    await openConversion(page, changedDoc);
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("unavailable locally"));
    await page.locator("[data-foliage-convert-skip-unavailable]").click();
    await waitForReady(page);
    await deleteMedia(page, changingImage);
    await page.locator('.foliage-converter-dialog button[type="submit"]').click();
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("Image availability changed"));
    assert.match(await page.locator("[data-foliage-convert-preview]").innerText(), /2 unavailable stored images will be omitted by your choice/i);
    assert.equal(await page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote().leaves.length), 1);
    await waitForReady(page);
    await page.locator('.foliage-converter-dialog button[type="submit"]').click();
    await page.locator(".foliage-converter-dialog").waitFor({ state: "detached" });
    const changedDeck = await page.evaluate(() => { const note = window._paperussSurfaceBridges.getCurrentNote(); return note.leaves.find(leaf => leaf.id === note.activeLeafId).slideDeck; });
    assert.deepEqual([...new Set(changedDeck.slides.flatMap(slide => slide.elements.filter(el => el.type === "image").map(el => el.mediaId)))], [storedImage]);
    assert.equal(changedDeck.generatedFrom.unavailableImagesOmitted, 2);
    assert.deepEqual(await sourceLeaf(page, changedDoc.leafId), changedSource);

    // Even an initially oversized plan can be recovered when unavailable
    // media, rather than the written content, caused the slide count.
    const manyImages = Array.from({ length: 201 }, () => '<img data-media-id="many-missing">').join("");
    const mediaOversize = await createDocument(page, "Too many missing images", `<h2>Media</h2><p>Keep this text</p>${manyImages}`);
    await openConversion(page, mediaOversize);
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("unavailable locally"));
    assert.match(await page.locator("[data-foliage-convert-preview]").innerText(), /limited to 100/i);
    await page.locator("[data-foliage-convert-skip-unavailable]").click();
    await waitForReady(page);
    assert.match(await page.locator("[data-foliage-convert-preview]").innerText(), /201 unavailable stored images will be omitted/i);
    assert.match(await page.locator("[data-foliage-convert-preview]").innerText(), /^1 slide planned/i);
    await page.locator("[data-foliage-convert-cancel]").click();
    // URL-shaped "media IDs" are not stored assets and must not be rendered
    // as a live URL while the preview is checking local media.
    const unwantedRequests = [];
    const watchUnwanted = request => { if (request.url().startsWith("https://example.invalid/")) unwantedRequests.push(request.url()); };
    page.on("request", watchUnwanted);
    await page.route("https://example.invalid/**", route => route.abort());
    const untrusted = await createDocument(page, "Unsafe media ID", '<h2>Text</h2><p>Keep this text</p><img data-media-id="https://example.invalid/tracker.png">');
    await openConversion(page, untrusted);
    await waitForReady(page);
    assert.match(await page.locator("[data-foliage-convert-preview]").innerText(), /invalid stored media ID/i);
    await page.waitForTimeout(300);
    assert.deepEqual(unwantedRequests, [], "conversion preview must not request URL-shaped media IDs");
    await page.locator("[data-foliage-convert-cancel]").click();
    await page.unroute("https://example.invalid/**");
    page.off("request", watchUnwanted);
    console.log("PASS: selective image recovery, retries and changed-availability review preserve available content");

    // Delay actual image decoding to exercise out-of-order previews, closing
    // during a pending check, focus restoration and repeated submit events.
    const raceDoc = await createDocument(page, "Slow preview", `<h2>Slow</h2><p>Keep me</p><img data-media-id="${storedImage}">`);
    const raceSource = await sourceLeaf(page, raceDoc.leafId);
    await page.waitForTimeout(100);
    await page.evaluate(() => { const button = document.createElement("button"); button.id = "conversion-test-opener"; button.textContent = "Open conversion"; document.body.appendChild(button); button.focus(); });
    await delayImageDecodes(page, 500);
    await openConversion(page, raceDoc);
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-footer-status]')?.textContent.includes("Checking"));
    assert.equal(await page.locator('.foliage-converter-dialog button[type="submit"]').isDisabled(), true);
    await page.locator('[data-foliage-convert="imageMode"]').selectOption("none");
    await waitForReady(page);
    assert.match(await page.locator("[data-foliage-convert-preview]").innerText(), /stored image omitted by Text only/i);
    await page.locator('[data-foliage-convert="imageMode"]').selectOption("smart");
    assert.equal(await page.locator('.foliage-converter-dialog button[type="submit"]').isDisabled(), true);
    await page.locator("[data-foliage-convert-cancel]").click();
    await page.waitForFunction(() => document.activeElement?.id === "conversion-test-opener");
    await openConversion(page, raceDoc);
    await page.locator('[data-foliage-convert="imageMode"]').selectOption("none");
    await waitForReady(page);
    await page.waitForTimeout(700);
    assert.equal(await page.locator('.foliage-converter-dialog button[type="submit"]').isEnabled(), true);
    assert.match(await page.locator("[data-foliage-convert-preview]").innerText(), /stored image omitted by Text only/i);
    assert.doesNotMatch(await page.locator("[data-foliage-convert-preview]").innerText(), /unavailable locally/i);
    assert.equal(await page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote().leaves.length), 1);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement?.id === "conversion-test-opener");
    await page.evaluate(() => { document.getElementById("conversion-test-opener")?.remove(); window.Image = window.__conversionOriginalImage; delete window.__conversionOriginalImage; });
    assert.deepEqual(await sourceLeaf(page, raceDoc.leafId), raceSource);

    const doubleDoc = await createDocument(page, "Double submit", `<h2>Wait</h2><p>One deck only</p><img data-media-id="${storedImage}">`);
    const doubleSource = await sourceLeaf(page, doubleDoc.leafId);
    await openConversion(page, doubleDoc);
    await waitForReady(page);
    await delayImageDecodes(page, 350);
    await page.evaluate(() => { const form = document.querySelector(".foliage-converter-dialog"); form.requestSubmit(); form.requestSubmit(); });
    await page.locator(".foliage-converter-dialog").waitFor({ state: "detached" });
    await page.evaluate(() => { window.Image = window.__conversionOriginalImage; delete window.__conversionOriginalImage; });
    assert.equal(await page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote().leaves.length), 2, "repeated submits during validation must create only one deck");
    assert.deepEqual(await sourceLeaf(page, doubleDoc.leafId), doubleSource);
    // The shared modal observer still assigns semantics when content arrives
    // later; doing so must not move a user's already-established focus.
    await page.evaluate(() => {
      const opener = document.createElement("button"); opener.id = "dynamic-dialog-opener"; opener.textContent = "Open"; document.body.appendChild(opener); opener.focus();
      document.getElementById("modalRoot").innerHTML = '<div class="modal-overlay"><div class="modal"><button id="dynamic-dialog-control">Control</button></div></div>';
    });
    await page.waitForFunction(() => document.activeElement?.id === "dynamic-dialog-control");
    await page.evaluate(() => {
      const modal = document.querySelector("#modalRoot .modal"), heading = document.createElement("h3"), description = document.createElement("p");
      heading.textContent = "Added heading"; description.textContent = "Added description"; modal.append(heading, description);
    });
    await page.waitForFunction(() => document.querySelector("#modalRoot .modal")?.hasAttribute("aria-labelledby") && document.querySelector("#modalRoot .modal")?.hasAttribute("aria-describedby"));
    assert.equal(await page.evaluate(() => document.activeElement?.id), "dynamic-dialog-control");
    await page.evaluate(() => { document.getElementById("modalRoot").innerHTML = ""; });
    await page.waitForFunction(() => document.activeElement?.id === "dynamic-dialog-opener");
    await page.evaluate(() => document.getElementById("dynamic-dialog-opener")?.remove());
    console.log("PASS: slow previews, cancellation, focus restoration and repeated submissions are race-safe");

    const oversizedHtml = Array.from({ length: 101 }, (_, i) => `<h2>Section ${i + 1}</h2><p>Body ${i + 1}</p>`).join("");
    const oversized = await createDocument(page, "Oversized", oversizedHtml);
    const oversizedBefore = await sourceLeaf(page, oversized.leafId);
    await openConversion(page, oversized);
    const oversizedDialog = page.locator(".foliage-converter-dialog");
    await oversizedDialog.locator("[data-foliage-convert-advanced] summary").click();
    await oversizedDialog.locator('[data-foliage-convert="titleSlide"]').selectOption("no");
    await oversizedDialog.locator('[data-foliage-convert="sectionSlides"]').selectOption("no");
    assert.match(await oversizedDialog.locator("[data-foliage-convert-preview]").innerText(), /101 slides.*limited to 100/i);
    assert.equal(await oversizedDialog.locator('button[type="submit"]').isDisabled(), true);
    const blocked = await page.evaluate(({ noteId, leafId }) => {
      const note = window._paperussSurfaceBridges.getCurrentNote(), count = note.leaves.length;
      const result = window._paperussFoliage.generateFromLeaf(noteId, leafId, { titleSlide: "no", sectionSlides: "no" });
      return { result, before: count, after: note.leaves.length };
    }, oversized);
    assert.equal(blocked.result, null);
    assert.equal(blocked.after, blocked.before);
    assert.deepEqual(await sourceLeaf(page, oversized.leafId), oversizedBefore);
    await oversizedDialog.locator("[data-foliage-convert-cancel]").click();
    const atLimit = await createDocument(page, "At limit", Array.from({ length: 100 }, (_, i) => `<h2>Part ${i + 1}</h2><p>Body ${i + 1}</p>`).join(""));
    await openConversion(page, atLimit);
    const limitDialog = page.locator(".foliage-converter-dialog");
    await limitDialog.locator("[data-foliage-convert-advanced] summary").click();
    await limitDialog.locator('[data-foliage-convert="titleSlide"]').selectOption("no");
    await limitDialog.locator('[data-foliage-convert="sectionSlides"]').selectOption("no");
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    assert.match(await limitDialog.locator("[data-foliage-convert-preview]").innerText(), /^100 slides planned/i);
    await limitDialog.locator("[data-foliage-convert-cancel]").click();
    const longDoc = await createDocument(page, "Long text", `<h2>Long</h2><p>${"x".repeat(12001)}</p>`);
    await openConversion(page, longDoc);
    assert.match(await page.locator("[data-foliage-convert-preview]").innerText(), /text-box limit/i);
    assert.equal(await page.locator('.foliage-converter-dialog button[type="submit"]').isDisabled(), true);
    await page.locator("[data-foliage-convert-cancel]").click();
    console.log("PASS: oversized decks and text are rejected before creating or truncating a Leaf");

    const printDoc = await createDocument(page, "Print pending", '<h2>Print section</h2><p>Original text</p><table><tr><td>Table survives</td></tr></table>');
    await page.evaluate(() => document.getElementById("layoutPrintBtn").click());
    await page.locator("#pagesContainer .page-content-slot").first().waitFor({ state: "visible" });
    await page.waitForTimeout(900);
    await page.evaluate(({ noteId, leafId }) => {
      const slot = document.querySelector("#pagesContainer .page-content-slot"), p = slot.querySelector("p");
      if (!p) throw new Error("No Print paragraph");
      p.append(" FIRST_PENDING_EDIT");
      slot.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
      window._paperussFoliage.openGenerate(noteId, leafId);
    }, printDoc);
    const printDialog = page.locator(".foliage-converter-dialog");
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    const printTitle = printDialog.locator('[data-foliage-convert="presentationTitle"]');
    await printTitle.fill("Custom Print presentation");
    await waitForReady(page);
    let printSource = await sourceLeaf(page, printDoc.leafId);
    assert.match(printSource.documentModel.bodyHtml, /FIRST_PENDING_EDIT/);
    assert.doesNotMatch(printSource.documentModel.bodyHtml, /data-paperuss-projection-/);
    // Simulate another pending edit arriving while the dialog is open. The first
    // submit must refresh the preview instead of silently composing stale text.
    await page.evaluate(() => {
      const slot = document.querySelector("#pagesContainer .page-content-slot"), p = slot.querySelector("p");
      p.append(" SECOND_PENDING_EDIT");
      slot.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "y" }));
      const note = window._paperussSurfaceBridges.getCurrentNote();
      note.leaves.find(leaf => leaf.id === note.activeLeafId).title = "Updated Print source";
      document.querySelector(".foliage-converter-dialog").requestSubmit();
    });
    await page.waitForFunction(() => document.querySelector('[data-foliage-convert-preview]')?.textContent.includes("source changed"));
    assert.equal(await printTitle.inputValue(), "Custom Print presentation", "refreshing a changed source must preserve the user's title");
    assert.equal((await page.evaluate(() => window._paperussSurfaceBridges.getCurrentNote().leaves.length)), 1);
    await page.waitForFunction(() => !document.querySelector('.foliage-converter-dialog button[type="submit"]')?.disabled);
    printSource = await sourceLeaf(page, printDoc.leafId);
    assert.match(printSource.documentModel.bodyHtml, /SECOND_PENDING_EDIT/);
    await printDialog.locator('button[type="submit"]').click();
    await page.locator(".foliage-converter-dialog").waitFor({ state: "detached" });
    await page.waitForTimeout(700);
    assert.deepEqual(await sourceLeaf(page, printDoc.leafId), printSource);
    const printDeckText = await page.evaluate(() => {
      const note = window._paperussSurfaceBridges.getCurrentNote(), deck = note.leaves.find(leaf => leaf.id === note.activeLeafId).slideDeck;
      return deck.slides.flatMap(slide => slide.elements.filter(el => el.type === "text").map(el => el.content)).join("\n");
    });
    assert.equal(await page.evaluate(() => { const note = window._paperussSurfaceBridges.getCurrentNote(); return note.leaves.find(leaf => leaf.id === note.activeLeafId).title; }), "Custom Print presentation — Foliage");
    assert.match(printDeckText, /FIRST_PENDING_EDIT/);
    assert.match(printDeckText, /SECOND_PENDING_EDIT/);
    assert.match(printDeckText, /Table survives/);
    console.log("PASS: pending Print edits reach the preview and deck without changing the saved source structure");

    assert.deepEqual(errors, [], `unexpected browser errors: ${errors.join("; ")}`);
    await testTabletConversion(browser);
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
