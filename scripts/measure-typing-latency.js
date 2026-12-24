/*
 * Measure real typing latency in the editor with the Living Backdrop off and on.
 *
 * Optional developer tool. It needs playwright-core and Chromium, like the
 * optional tests/*.browser.js suites. For example:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8100/PapeRuss-v60.1.0-tablet-edition.html \
 *   node scripts/measure-typing-latency.js
 *
 * The script opens a fresh browser context, types with real keyboard events at
 * a steady 40 ms key gap, and reports key-to-input, key-to-frame and key-to-paint
 * latency, plus backdrop frame cost. It changes no saved profile.
 */
const { chromium } = require("playwright-core");

const url = process.env.PAPERUSS_E2E_URL ||
  "http://127.0.0.1:8100/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;
const sampleText = "The quiet page holds the sentence while the writer thinks. ";
const keyGapMs = Number(process.env.PAPERUSS_TYPING_GAP_MS || 40);

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
}

function summarize(rows, frames, longTasks) {
  const round = (n) => Math.round(n * 10) / 10;
  const keyToInput = rows.map((r) => r.keyToInput).filter(Number.isFinite);
  const keyToFrame = rows.map((r) => r.keyToFrame).filter(Number.isFinite);
  const keyToPaint = rows.map((r) => r.keyToPaint).filter(Number.isFinite);
  const frameCosts = frames.filter(Number.isFinite);
  return {
    keystrokes: rows.length,
    keyToInputMs: {
      median: round(percentile(keyToInput, 50)),
      p95: round(percentile(keyToInput, 95)),
      max: round(percentile(keyToInput, 100)),
    },
    keyToFrameMs: {
      median: round(percentile(keyToFrame, 50)),
      p95: round(percentile(keyToFrame, 95)),
      max: round(percentile(keyToFrame, 100)),
    },
    keyToPaintMs: {
      median: round(percentile(keyToPaint, 50)),
      p95: round(percentile(keyToPaint, 95)),
      max: round(percentile(keyToPaint, 100)),
    },
    backdropFrames: frameCosts.length,
    backdropFrameCostMs: {
      median: round(percentile(frameCosts, 50)),
      p95: round(percentile(frameCosts, 95)),
      max: round(percentile(frameCosts, 100)),
    },
    longTasks: longTasks.length,
    longTaskMaxMs: round(percentile(longTasks, 100)),
  };
}

async function installRecorder(page) {
  await page.evaluate(() => {
    const ed = document.querySelector('.page-content-slot[contenteditable="true"]');
    if (!ed) throw new Error("Editor surface is missing");
    const state = { rows: [], frames: [], long: [] };
    window.__paperussTypingMeasure = state;
    let keyAt = 0;
    document.addEventListener("keydown", (event) => {
      if (event.key.length === 1 || event.key === "Backspace") keyAt = performance.now();
    }, { capture: true });
    document.addEventListener("input", (event) => {
      const target = event.target;
      const editable = target && target.nodeType === 1 ? target : target?.parentElement;
      if (!editable?.closest?.('.page-content-slot[contenteditable="true"]')) return;
      const inputAt = performance.now();
      const row = { keyToInput: keyAt ? inputAt - keyAt : null, keyToFrame: null, keyToPaint: null };
      state.rows.push(row);
      requestAnimationFrame(() => {
        const frameAt = performance.now();
        row.keyToFrame = frameAt - keyAt;
        setTimeout(() => { row.keyToPaint = performance.now() - keyAt; }, 0);
      });
    }, { capture: true });
    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) state.long.push(entry.duration);
      }).observe({ type: "longtask" });
    } catch (_) {}
    const canvas = window.paperussZenCanvas;
    if (canvas && !canvas.__typingMeasurePatched) {
      canvas.__typingMeasurePatched = true;
      const original = canvas.renderFrame.bind(canvas);
      canvas.renderFrame = function () {
        const start = performance.now();
        const result = original();
        const cost = performance.now() - start;
        if (window.__paperussTypingMeasure) window.__paperussTypingMeasure.frames.push(cost);
        return result;
      };
    }
  });
}

async function clearEditor(page) {
  await page.evaluate(() => {
    const ed = document.querySelector('.page-content-slot[contenteditable="true"]');
    if (!ed) throw new Error("Editor surface is missing");
    ed.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(ed);
    selection.removeAllRanges();
    selection.addRange(range);
    document.execCommand("delete");
  });
  await page.waitForTimeout(120);
}

async function measureEffect(page, effect) {
  await page.evaluate((fx) => {
    if (window.paperussZenCanvas && typeof window.paperussZenCanvas.setEffect === "function") {
      window.paperussZenCanvas.setEffect(fx, true);
    }
  }, effect);
  await clearEditor(page);
  await page.waitForTimeout(effect === "off" ? 120 : 420);
  await page.evaluate(() => {
    const state = window.__paperussTypingMeasure;
    if (state) {
      state.rows.length = 0;
      state.frames.length = 0;
      state.long.length = 0;
    }
    document.querySelector('.page-content-slot[contenteditable="true"]')?.focus();
  });
  await page.keyboard.type(sampleText, { delay: keyGapMs });
  await page.waitForTimeout(effect === "off" ? 180 : 420);
  const data = await page.evaluate(() => {
    const state = window.__paperussTypingMeasure || { rows: [], frames: [], long: [] };
    return { rows: state.rows, frames: state.frames, long: state.long };
  });
  return summarize(data.rows, data.frames, data.long);
}

async function main() {
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(
      () => window._paperussBootRecovery?.status?.().finished && window._paperussSurfaceBridges,
      null,
      { timeout: 60000 }
    );
    await page.evaluate(() => {
      try { window._paperussWorkspaceDashboard?.close?.(); } catch (_) {}
    });
    await page.waitForFunction(() => !document.querySelector("#apWorkspaceDashboard.is-open"), null, { timeout: 15000 });
    const hasNote = await page.evaluate(() => !!window._paperussSurfaceBridges.getCurrentNote?.());
    if (!hasNote) {
      await page.locator("#newNoteBtn").click();
      await page.waitForFunction(() => !!window._paperussSurfaceBridges.getCurrentNote?.(), null, { timeout: 15000 });
    }
    await page.locator('.page-content-slot[contenteditable="true"]').first().waitFor({ state: "visible", timeout: 15000 });
    await installRecorder(page);
    const result = {
      url,
      viewport: "1280x720",
      keyGapMs,
      off: await measureEffect(page, "off"),
      on: await measureEffect(page, "rain"),
    };
    result.deltaMs = {
      keyToFrameMedian: Math.round((result.on.keyToFrameMs.median - result.off.keyToFrameMs.median) * 10) / 10,
      keyToPaintMedian: Math.round((result.on.keyToPaintMs.median - result.off.keyToPaintMs.median) * 10) / 10,
    };
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await browser.close().catch(() => {});
  }
}

main().catch((error) => {
  console.error(error?.stack || String(error));
  process.exitCode = 1;
});
