/*
 * Optional Chromium integration test. Start a static server at the repository
 * root, install playwright-core and Chromium, and run for example:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/butterflai-split.browser.js
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const url = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;

async function metrics(page) {
  return page.evaluate(() => {
    const rect = selector => {
      const box = document.querySelector(selector).getBoundingClientRect();
      return { left: box.left, right: box.right, width: box.width, height: box.height };
    };
    const resizer = document.getElementById("paperussAiSplitResizer");
    const button = document.querySelector("[data-ai-expand]");
    return {
      app: rect("#app"), drawer: rect("#paperussAiDrawer"),
      split: document.body.classList.contains("paperuss-ai-split-view"),
      open: window._paperussAI.state.open,
      observer: window._paperussAI.state.observerActive,
      width: resizer.getAttribute("aria-valuenow"),
      max: resizer.getAttribute("aria-valuemax"),
      pressed: button.getAttribute("aria-pressed"),
      label: button.getAttribute("aria-label"),
      resizerHidden: resizer.getAttribute("aria-hidden"),
      active: resizer.classList.contains("active"),
      cursor: document.body.style.cursor,
      userSelect: document.body.style.userSelect,
      stored: localStorage.getItem("paperuss.ai.splitWidth.v1"),
    };
  });
}

async function waitForLayout(page, predicate) {
  await page.waitForFunction(predicate, null, { timeout: 10000 });
}

async function main() {
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.setItem("paperuss.ai.settings.v1", JSON.stringify({ provider: "demo", model: "demo" }));
  });

  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => window._paperussAI && window._paperussSurfaceBridges);
    // Let the app finish restoring its local library before creating a Note.
    await page.waitForTimeout(2000);
    await page.evaluate(async () => {
      const note = window.createNote({ title: "Split test", content: "<p>Keep these selected words untouched.</p>" });
      await window.selectNote(note.id);
    });
    await page.locator("#noteBody").waitFor({ state: "visible" });
    await page.locator("#noteBody").focus();
    await page.evaluate(() => window._paperussAI.open());
    await waitForLayout(page, () => window._paperussAI.state.open && window._paperussAI.state.observerActive);
    let value = await metrics(page);
    assert.equal(value.app.width, 1440);
    assert.equal(value.pressed, "false");
    assert.equal(value.resizerHidden, "true");

    await page.locator("[data-ai-expand]").click();
    await waitForLayout(page, () => document.body.classList.contains("paperuss-ai-split-view"));
    value = await metrics(page);
    assert.equal(value.drawer.width, 420);
    assert.equal(value.app.right, value.drawer.left);
    assert.equal(value.pressed, "true");

    // Opening the drawer must not make ordinary AI responses overwrite a selection.
    await page.evaluate(() => {
      const root = document.getElementById("noteBody");
      root.focus();
      const text = root.querySelector("p").firstChild;
      const range = document.createRange();
      range.setStart(text, 0); range.setEnd(text, 10);
      const selection = window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
    });
    await page.waitForFunction(() => window._paperussAI.state.scope === "selection");
    const original = await page.locator("#noteBody").innerHTML();
    await page.evaluate(() => window._paperussAI.run("Summarize this selection"));
    assert.equal(await page.locator("#noteBody").innerHTML(), original);
    // The response menu and Escape handling must still work in split view.
    await page.waitForTimeout(400);
    const more = page.locator(".butterflai-more-trigger").last();
    await more.scrollIntoViewIfNeeded();
    await more.click();
    assert.equal(await page.locator(".butterflai-action-dropdown:visible").count(), 1);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".butterflai-action-dropdown:visible").count(), 0);
    assert.equal((await metrics(page)).open, true);
    await page.locator("#paperussAiPrompt").fill("/");
    assert.equal(await page.locator(".paperuss-ai-popup-menu").count(), 1);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".paperuss-ai-popup-menu").count(), 0);
    assert.equal((await metrics(page)).open, true);
    await page.locator("#paperussAiPrompt").fill("");
    await page.locator("[data-ai-history]").click();
    assert.equal(await page.locator(".paperuss-ai-history-popover").count(), 1);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".paperuss-ai-history-popover").count(), 0);
    assert.equal((await metrics(page)).open, true);
    await page.evaluate(() => {
      const popover = document.createElement("div");
      popover.className = "tag-popover show";
      document.body.appendChild(popover);
    });
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".tag-popover.show").count(), 0);
    assert.equal((await metrics(page)).open, true, "Escape should dismiss the workspace popover first");
    await page.locator("[data-ai-settings]").click();
    await page.locator("#modalRoot .paperuss-ai-settings-dialog").waitFor({ state: "visible" });
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#modalRoot .paperuss-ai-settings-dialog").count(), 0);
    assert.equal((await metrics(page)).open, true, "Escape should dismiss the modal before the drawer");

    const handle = page.locator("#paperussAiSplitResizer");
    let box = await handle.boundingBox();
    await page.evaluate(() => { document.body.style.cursor = "crosshair"; document.body.style.userSelect = "text"; });
    await page.mouse.move(box.x + 8, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x - 180, box.y + box.height / 2, { steps: 5 });
    value = await metrics(page);
    assert.ok(value.drawer.width >= 600 && value.drawer.width <= 610);
    assert.equal(value.active, true);
    await page.mouse.up();
    value = await metrics(page);
    assert.equal(value.active, false);
    assert.equal(value.cursor, "crosshair");
    assert.equal(value.userSelect, "text");
    assert.equal(value.stored, value.width);

    await handle.focus();
    await page.keyboard.press("Home");
    assert.equal((await metrics(page)).drawer.width, 320);
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Shift+ArrowLeft");
    assert.equal((await metrics(page)).drawer.width, 370);
    await page.keyboard.press("End");
    assert.equal((await metrics(page)).drawer.width, 850);

    await page.setViewportSize({ width: 1024, height: 768 });
    await waitForLayout(page, () => document.getElementById("paperussAiSplitResizer").getAttribute("aria-valuemax") === "504");
    value = await metrics(page);
    assert.equal(value.app.width, 520);
    assert.equal(value.drawer.width, 504);
    assert.equal(value.stored, "850", "a temporarily clamped width must not replace the preference");
    await page.setViewportSize({ width: 820, height: 900 });
    await waitForLayout(page, () => !document.body.classList.contains("paperuss-ai-split-view"));
    value = await metrics(page);
    assert.equal(value.app.width, 820);
    assert.equal(value.drawer.width, 720);
    assert.equal(value.resizerHidden, "true");
    assert.equal(value.pressed, "true");
    assert.equal(value.label, "Restore floating view");
    await page.setViewportSize({ width: 1440, height: 900 });
    await waitForLayout(page, () => document.getElementById("paperussAiSplitResizer").getAttribute("aria-valuenow") === "850");
    assert.equal((await metrics(page)).drawer.width, 850);

    await page.locator("[data-ai-expand]").click();
    value = await metrics(page);
    assert.equal(value.app.width, 1440);
    assert.equal(value.drawer.width, 420);
    await page.locator("[data-ai-expand]").click();
    assert.equal((await metrics(page)).drawer.width, 850);
    await page.locator("[data-ai-history]").click();
    assert.equal(await page.locator(".paperuss-ai-history-popover").count(), 1);
    // Closing during a drag must release the capture and restore global styles.
    box = await handle.boundingBox();
    await page.mouse.move(box.x + 8, box.y + box.height / 2);
    await page.mouse.down();
    await page.evaluate(() => window._paperussAI.close());
    await page.mouse.up();
    value = await metrics(page);
    assert.equal(value.open, false);
    assert.equal(value.observer, false);
    assert.equal(value.active, false);
    assert.equal(value.cursor, "crosshair");
    assert.equal(value.userSelect, "text");
    assert.equal(value.app.width, 1440);
    assert.equal(await page.locator(".paperuss-ai-history-popover").count(), 0);
    assert.equal(await page.evaluate(() => document.activeElement?.id), "noteBody");
    await page.evaluate(() => window._paperussAI.open());
    value = await metrics(page);
    assert.equal(value.drawer.width, 420, "reopening starts in floating mode");
    assert.equal(value.pressed, "false");
    await page.locator("[data-ai-expand]").click();
    assert.equal((await metrics(page)).drawer.width, 850, "split width is remembered");
    await page.evaluate(() => window._paperussAI.close());

    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() => window._paperussAI);
    await page.evaluate(() => window._paperussAI.open());
    await page.locator("[data-ai-expand]").click();
    assert.equal((await metrics(page)).drawer.width, 850);

    // Use real touch pointer events, not a synthetic mouse fallback.
    const cdp = await context.newCDPSession(page);
    box = await handle.boundingBox();
    const x = box.x + 10, y = box.y + box.height / 2;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + 200, y, id: 1 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    value = await metrics(page);
    assert.ok(value.drawer.width >= 640 && value.drawer.width <= 660);
    assert.equal(value.active, false);
    await page.evaluate(() => window._paperussAI.close());
    const companion = page.locator("#paperussButterflaiCompanion .butterflai-flight-body");
    await companion.click({ force: true });
    assert.equal((await metrics(page)).open, true);
    await companion.click({ force: true });
    assert.equal((await metrics(page)).open, false);
    await page.locator("body").click({ position: { x: 700, y: 100 } });
    await page.keyboard.press("Alt+a");
    assert.equal((await metrics(page)).open, true);
    await page.keyboard.press("Escape");
    assert.equal((await metrics(page)).open, false);
    console.log("PASS: floating, split, pointer, keyboard, touch, persistence and lifecycle");

    // Print sheets keep their physical layout and remain horizontally pannable.
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(700);
    await page.evaluate(() => document.getElementById("layoutPrintBtn").click());
    await page.locator("#pagesContainer .page-content-slot").first().waitFor({ state: "visible" });
    await page.evaluate(() => window._paperussAI.open());
    await page.locator("[data-ai-expand]").click();
    const pan = await page.evaluate(() => {
      const scroller = document.getElementById("editorScrollContainer");
      scroller.scrollLeft = scroller.scrollWidth;
      return {
        padding: getComputedStyle(scroller).paddingRight,
        overflow: getComputedStyle(scroller).overflowX,
        left: scroller.scrollLeft,
        slotRight: document.querySelector(".page-content-slot").getBoundingClientRect().right,
        viewRight: scroller.getBoundingClientRect().right,
      };
    });
    assert.equal(pan.padding, "0px");
    assert.equal(pan.overflow, "auto");
    assert.ok(pan.left > 0 && pan.slotRight <= pan.viewRight);
    await page.evaluate(() => window._paperussAI.close());
    await page.evaluate(() => window._paperussAiApp.createFoliageDeck({ deckTitle: "Test deck", slides: [{ title: "Slide", body: "Text" }] }));
    await page.evaluate(() => window._paperussAI.open());
    await page.locator("[data-ai-expand]").click();
    await waitForLayout(page, () => {
      const app = document.getElementById("app").getBoundingClientRect();
      const slide = document.getElementById("foliageCanvas")?.getBoundingClientRect();
      return slide && slide.width > 100 && slide.right <= app.right + 2;
    });
    console.log("PASS: Print sheet panning and Foliage reflow in split view");
    assert.deepEqual(errors, []);

    // The main context enables touch (and deliberately suppresses tooltips).
    // Use a fine-pointer context to verify the expand button's dynamic tooltip.
    const pointer = await browser.newContext({ viewport: { width: 1200, height: 800 } });
    try {
      const desktop = await pointer.newPage();
      await desktop.goto(url, { waitUntil: "load" });
      await desktop.waitForFunction(() => window._paperussAI);
      await desktop.evaluate(() => window._paperussAI.open());
      const expand = desktop.locator("[data-ai-expand]");
      await expand.hover();
      await desktop.locator("#paperussTooltip.show").waitFor();
      assert.equal(await desktop.locator("#paperussTooltip").textContent(), "Expand to split view");
      await expand.click();
      assert.equal(await expand.getAttribute("aria-pressed"), "true");
      assert.equal(await expand.getAttribute("aria-label"), "Exit split view");
      // The button moves when docking, so hover its new location before
      // checking its tooltip rather than the control under the old pointer.
      await expand.hover();
      assert.equal(await desktop.locator("#paperussTooltip.show").textContent(), "Exit split view");
      await expand.click();
      assert.equal(await expand.getAttribute("aria-pressed"), "false");
      assert.equal(await expand.getAttribute("aria-label"), "Expand to split view");
      await expand.hover();
      assert.equal(await desktop.locator("#paperussTooltip.show").textContent(), "Expand to split view");
    } finally { await pointer.close(); }
    console.log("PASS: expand tooltip follows the button and current view");

    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    try {
      const phone = await mobile.newPage();
      const phoneErrors = [];
      phone.on("pageerror", error => phoneErrors.push(error.message));
      await phone.goto(url, { waitUntil: "load" });
      await phone.waitForFunction(() => window._paperussAI);
      await phone.evaluate(() => window._paperussAI.open());
      value = await metrics(phone);
      assert.equal(value.app.width, 390);
      assert.equal(value.drawer.width, 374);
      assert.equal(value.resizerHidden, "true");
      const floatingKeyboard = await phone.evaluate(() => {
        document.body.classList.add("virtual-keyboard-open");
        document.documentElement.style.setProperty("--tablet-kb-offset", "300px");
        const drawer = document.getElementById("paperussAiDrawer").getBoundingClientRect();
        const prompt = document.getElementById("paperussAiPrompt").getBoundingClientRect();
        return { bottom: drawer.bottom, height: drawer.height, promptBottom: prompt.bottom };
      });
      assert.equal(floatingKeyboard.bottom, 536);
      assert.equal(floatingKeyboard.height, 528);
      assert.ok(floatingKeyboard.promptBottom <= floatingKeyboard.bottom);
      await phone.evaluate(() => {
        document.body.classList.remove("virtual-keyboard-open");
        document.documentElement.style.setProperty("--tablet-kb-offset", "0px");
      });
      await phone.locator("[data-ai-expand]").tap();
      value = await metrics(phone);
      assert.equal(value.app.width, 390);
      assert.equal(value.drawer.width, 390);
      assert.equal(value.drawer.height, 844);
      assert.equal(value.split, false);
      assert.equal(value.pressed, "true");
      // A palette already open must refit when a virtual keyboard changes the
      // drawer height without a window resize event.
      await phone.locator("#paperussAiCmdBtn").tap();
      await phone.waitForTimeout(200); // drain focus-related keyboard detection
      await phone.evaluate(() => {
        document.body.classList.add("virtual-keyboard-open");
        document.documentElement.style.setProperty("--tablet-kb-offset", "560px");
      });
      await waitForLayout(phone, () => {
        const menu = document.querySelector(".paperuss-ai-popup-menu")?.getBoundingClientRect();
        const head = document.querySelector(".paperuss-ai-head")?.getBoundingClientRect();
        const drawer = document.getElementById("paperussAiDrawer").getBoundingClientRect();
        return menu && head && drawer.height === 284 && menu.height > 0 && menu.height < 250 && menu.top >= head.bottom;
      });
      // Simulate browsers that keep the layout viewport fixed under the keyboard.
      const keyboard = await phone.evaluate(() => {
        document.body.classList.add("virtual-keyboard-open");
        document.documentElement.style.setProperty("--tablet-kb-offset", "300px");
        const drawer = document.getElementById("paperussAiDrawer").getBoundingClientRect();
        const prompt = document.getElementById("paperussAiPrompt").getBoundingClientRect();
        return { bottom: drawer.bottom, height: drawer.height, promptBottom: prompt.bottom };
      });
      assert.equal(keyboard.bottom, 544);
      assert.equal(keyboard.height, 544);
      assert.ok(keyboard.promptBottom <= keyboard.bottom);
      await phone.keyboard.press("Escape");
      await phone.evaluate(() => {
        document.body.classList.remove("virtual-keyboard-open");
        document.documentElement.style.setProperty("--tablet-kb-offset", "0px");
      });
      await phone.setViewportSize({ width: 240, height: 320 });
      await waitForLayout(phone, () => innerWidth === 240 && document.querySelector("#paperussAiDrawer").getBoundingClientRect().width === 240);
      assert.equal((await metrics(phone)).app.width, 240);
      await phone.locator("[data-ai-expand]").tap();
      value = await metrics(phone);
      assert.equal(value.app.width, 240);
      assert.equal(value.drawer.width, 224);
      assert.equal(value.pressed, "false");
      await phone.locator("[data-ai-history]").tap();
      let bounds = await phone.evaluate(() => {
        const drawer = document.getElementById("paperussAiDrawer").getBoundingClientRect();
        const popover = document.querySelector(".paperuss-ai-history-popover").getBoundingClientRect();
        return { left: popover.left, right: popover.right, drawerLeft: drawer.left, drawerRight: drawer.right };
      });
      assert.ok(bounds.left >= bounds.drawerLeft && bounds.right <= bounds.drawerRight);
      await phone.keyboard.press("Escape");
      await phone.locator("#paperussAiCmdBtn").tap();
      await phone.waitForTimeout(200);
      bounds = await phone.evaluate(() => {
        const head = document.querySelector(".paperuss-ai-head").getBoundingClientRect();
        const menu = document.querySelector(".paperuss-ai-popup-menu").getBoundingClientRect();
        return { top: menu.top, headBottom: head.bottom, height: menu.height };
      });
      assert.ok(bounds.top >= bounds.headBottom && bounds.height > 0, "command palette stays inside a short drawer");
      await phone.keyboard.press("Escape");
      // A short landscape viewport previously pushed the palette above the header.
      await phone.setViewportSize({ width: 320, height: 280 });
      await waitForLayout(phone, () => innerWidth === 320 && innerHeight === 280);
      await phone.locator("#paperussAiCmdBtn").tap();
      await phone.waitForFunction(() => {
        const menu = document.querySelector(".paperuss-ai-popup-menu")?.getBoundingClientRect();
        const head = document.querySelector(".paperuss-ai-head")?.getBoundingClientRect();
        return menu && head && menu.height > 0 && menu.top >= head.bottom - 1;
      });
      bounds = await phone.evaluate(() => {
        const head = document.querySelector(".paperuss-ai-head").getBoundingClientRect();
        const menu = document.querySelector(".paperuss-ai-popup-menu").getBoundingClientRect();
        const composer = document.querySelector(".paperuss-ai-composer-card").getBoundingClientRect();
        return { top: menu.top, headBottom: head.bottom, bottom: menu.bottom, composerTop: composer.top, height: menu.height };
      });
      assert.ok(bounds.top >= bounds.headBottom - 1 && bounds.bottom <= bounds.composerTop && bounds.height > 0,
        "command palette remains between the header and composer at 320×280");
      await phone.keyboard.press("Escape");
      await phone.locator("[data-ai-close]").tap();
      assert.equal((await metrics(phone)).open, false);
      assert.deepEqual(phoneErrors, []);
      console.log("PASS: phone overlay expands, collapses, and closes without squeezing the workspace");
    } finally { await mobile.close(); }
  } finally {
    await context.close();
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
