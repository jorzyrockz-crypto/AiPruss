/*
 * Browser layout, theme, touch and screen audit for PapeRuss.
 *
 * Optional developer tool. It needs playwright-core and Chromium, like the
 * optional tests/*.browser.js suites. It opens fresh browser contexts, so no
 * saved profile is touched. Screenshots and the JSON report go to the system
 * temp folder unless PAPERUSS_QA_SCREENSHOT_DIR / PAPERUSS_QA_REPORT are set.
 *
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8100/PapeRuss-v60.1.0-tablet-edition.html \
 *   node scripts/qa-ui-audit.js
 *
 * It covers desktop light and dark Home/editor/Settings/ButterflAI/print setup,
 * calendar, tasks, media hub, phone Home/editor (touch), and tablet Home/editor.
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright-core");

const url = process.env.PAPERUSS_E2E_URL ||
  "http://127.0.0.1:8100/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;
const tempRoot = path.join(os.tmpdir(), "paperuss-qa");
const screenshotDir = process.env.PAPERUSS_QA_SCREENSHOT_DIR || path.join(tempRoot, "shots");
const reportPath = process.env.PAPERUSS_QA_REPORT || path.join(tempRoot, "report.json");

const keySelectors = {
  continueBtn: ".ap-dash-continue",
  playBtn: ".ap-dash-play",
  musicOpen: ".ap-dash-music-open",
  guideDot: ".ap-dash-guide-dot",
  patchOpen: ".ap-dash-patch-open",
  toolbar: "#formatBar",
  paperCard: "#pagesContainer .print-page-card",
  storageCard: ".storage-health-card",
  settingsBtn: "#settingsExportBtn, #setExportBtn",
  aiDrawer: "#paperussAiDrawer",
  printSetupBar: "#paperussPrintSetupBar",
  phoneTab: ".phone-tab.is-active",
  phoneTabInactive: ".phone-tab:not(.is-active)",
};

async function boot(context, targetUrl = url) {
  const page = await context.newPage();
  await page.goto(targetUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForFunction(
    () => window._paperussBootRecovery?.status?.().finished && window._paperussSurfaceBridges,
    null,
    { timeout: 60000 }
  );
  return page;
}

async function closeHome(page) {
  await page.evaluate(() => {
    try { window._paperussWorkspaceDashboard?.close?.(); } catch (_) {}
  });
  await page.waitForFunction(() => !document.querySelector("#apWorkspaceDashboard.is-open"), null, { timeout: 15000 });
}

async function openHome(page) {
  await page.evaluate(() => {
    try { window._paperussWorkspaceDashboard?.open?.(); } catch (_) {}
  });
  await page.waitForFunction(() => {
    const el = document.querySelector("#apWorkspaceDashboard.is-open");
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }, null, { timeout: 15000 });
  await page.waitForTimeout(180);
}

async function ensureNote(page) {
  const hasNote = await page.evaluate(() => !!window._paperussSurfaceBridges.getCurrentNote?.());
  if (!hasNote) {
    const clicked = await page.evaluate(() => {
      const visible = (el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
      };
      const buttons = [...document.querySelectorAll("button")].filter(visible);
      const target = buttons.find((el) => el.id === "newNoteBtn") ||
        buttons.find((el) => /new note|create your first note|start with a blank page/i.test(el.textContent || ""));
      if (!target) return false;
      target.click();
      return true;
    });
    if (!clicked) throw new Error("No visible new-note control found");
    await page.waitForFunction(() => !!window._paperussSurfaceBridges.getCurrentNote?.(), null, { timeout: 15000 });
  }
  await closeHome(page);
  await page.waitForFunction(() => [...document.querySelectorAll('.page-content-slot[contenteditable="true"], #noteBody[contenteditable="true"]')]
    .some((el) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.display !== "none" && s.visibility !== "hidden";
    }), null, { timeout: 15000 });
}

async function setTheme(page, theme) {
  for (let i = 0; i < 4; i++) {
    const current = await page.evaluate(() => document.documentElement.dataset.theme || "light");
    if (current === theme) return;
    await page.evaluate(() => document.getElementById("themeToggle")?.click());
    await page.waitForTimeout(180);
  }
  const current = await page.evaluate(() => document.documentElement.dataset.theme || "light");
  throw new Error(`Could not switch theme to ${theme}; current is ${current}`);
}

async function clickFilter(page, filter) {
  await page.evaluate((value) => {
    document.querySelector(`.sidebar .nav-btn[data-filter="${value}"]`)?.click();
  }, filter);
  await page.waitForTimeout(350);
}

async function openSettings(page) {
  await clickFilter(page, "settings");
  await page.waitForFunction(() => {
    const el = document.getElementById("settingsView");
    return !!el && el.getBoundingClientRect().width > 0 && getComputedStyle(el).display !== "none";
  }, null, { timeout: 15000 });
}

async function openAiDrawer(page) {
  await page.evaluate(() => window._paperussAI?.open?.());
  await page.waitForFunction(() => {
    const el = document.getElementById("paperussAiDrawer");
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden";
  }, null, { timeout: 15000 });
  await page.waitForTimeout(250);
}

async function togglePrintSetup(page) {
  const result = await page.evaluate(() => {
    const btn = document.getElementById("openPrintRibbonModalBtn");
    if (btn) { btn.click(); return "button"; }
    if (typeof window.openPrintRibbonModal === "function") { window.openPrintRibbonModal(); return "function"; }
    return "missing";
  });
  if (result !== "missing") {
    await page.waitForTimeout(350);
  }
  return result;
}

async function dismissToasts(page) {
  await page.evaluate(() => {
    const container = document.getElementById("toast-container");
    if (container) container.replaceChildren();
  });
}

async function shot(page, name) {
  fs.mkdirSync(screenshotDir, { recursive: true });
  await dismissToasts(page);
  await page.screenshot({ path: path.join(screenshotDir, `${name}.png`) });
}

const scanFunction = ({ scopeSelectors, coarse, keys }) => {
  const isVisible = (el) => {
    if (!el || !el.getBoundingClientRect) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const s = getComputedStyle(el);
    return s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0;
  };
  const roots = [];
  for (const selector of scopeSelectors) {
    for (const el of document.querySelectorAll(selector)) {
      if (isVisible(el) && !roots.some((root) => root.contains(el))) roots.push(el);
    }
  }
  const els = [];
  const seen = new Set();
  for (const root of roots) {
    for (const el of [root, ...root.querySelectorAll("*")]) {
      if (!seen.has(el)) { seen.add(el); els.push(el); }
    }
  }
  const visible = els.filter(isVisible);
  const describe = (el) => {
    const parent = el.parentElement;
    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || undefined,
      cls: (el.className || "").toString().trim().slice(0, 80) || undefined,
      parentId: parent?.id || undefined,
      parentCls: (parent?.className || "").toString().trim().slice(0, 60) || undefined,
      text: (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 48) || undefined,
    };
  };
  const tinyText = [];
  for (const el of visible) {
    if (el.closest('[contenteditable="true"], .page-content-slot, .note-editor, svg, canvas, script, style')) continue;
    const hasText = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim().length > 0);
    if (!hasText) continue;
    const size = parseFloat(getComputedStyle(el).fontSize) || 0;
    if (size < 12.5) tinyText.push({ ...describe(el), fontSize: size });
  }
  const interactive = visible.filter((el) =>
    /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(el.tagName) ||
    /^(button|tab|menuitem|link|switch|checkbox)$/.test(el.getAttribute("role") || "")
  );
  const accessibleName = (el) => {
    const labelledBy = el.getAttribute("aria-labelledby");
    const labelledText = labelledBy
      ? labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" ")
      : "";
    let name = [
      el.getAttribute("aria-label"),
      labelledText,
      el.getAttribute("title"),
      el.innerText || el.textContent,
    ].map((value) => (value || "").trim()).filter(Boolean).join(" ");
    if (!name && el.labels?.length) {
      name = [...el.labels].map((label) => (label.textContent || "").trim()).join(" ").trim();
    }
    if (!name && el.closest("label")) name = (el.closest("label").textContent || "").trim();
    if (!name && el.getAttribute("placeholder")) name = el.getAttribute("placeholder").trim();
    return name;
  };
  const unnamed = interactive
    .filter((el) => !(el.tagName === "INPUT" && el.type === "hidden"))
    .filter((el) => !accessibleName(el))
    .map(describe);
  const interactiveTargets = interactive.filter((el) => {
    if (el.tagName === "INPUT" && ["hidden", "checkbox", "radio"].includes(el.type)) return false;
    const s = getComputedStyle(el);
    if (s.pointerEvents === "none") return false;
    return true;
  });
  const touchTargets = coarse
    ? interactiveTargets.map((el) => {
        const r = el.getBoundingClientRect();
        return { ...describe(el), width: Math.round(r.width), height: Math.round(r.height) };
      }).filter((item) => item.width < 40 || item.height < 40)
    : [];
  const keyStyles = {};
  for (const [name, selector] of Object.entries(keys || {})) {
    const el = [...document.querySelectorAll(selector)].find(isVisible);
    if (!el) { keyStyles[name] = null; continue; }
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    keyStyles[name] = {
      width: Math.round(r.width),
      height: Math.round(r.height),
      fontSize: s.fontSize,
      color: s.color,
      background: s.backgroundColor,
      radius: s.borderRadius,
      boxShadow: s.boxShadow,
      borderBottom: s.borderBottomWidth + " " + s.borderBottomStyle + " " + s.borderBottomColor,
      fontFamily: s.fontFamily.slice(0, 60),
    };
  }
  return {
    roots: roots.length,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight,
      scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      horizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > window.innerWidth + 1,
      coarsePointer: matchMedia("(pointer: coarse)").matches,
      finePointer: matchMedia("(pointer: fine)").matches,
      hoverHover: matchMedia("(hover: hover)").matches,
      theme: document.documentElement.dataset.theme || "light",
    },
    tinyText,
    unnamed,
    touchTargets,
    keyStyles,
  };
};

async function audit(page, name, scopeSelectors, options = {}) {
  await dismissToasts(page);
  await page.waitForTimeout(60);
  const data = await page.evaluate(scanFunction, {
    scopeSelectors,
    coarse: !!options.coarse,
    keys: options.keys || {},
  });
  if (options.shot) await shot(page, name);
  return { name, scope: scopeSelectors, ...data };
}

async function main() {
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });
  const report = {
    url,
    generatedAt: new Date().toISOString(),
    screens: [],
    screenshots: screenshotDir,
    pageErrors: [],
  };
  const screens = report.screens;
  const chromeScopes = ["#appHeader", ".sidebar", "#formatBar", "#app > .app > .layout"];
  const homeScopes = [".ap-dashboard.is-open"];
  try {
    const desktop = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      colorScheme: "light",
    });
    const page = await boot(desktop);
    page.on("pageerror", (error) => report.pageErrors.push(error.message));

    await openHome(page);
    screens.push(await audit(page, "home-desktop-light", homeScopes, { keys: keySelectors, shot: true }));
    await setTheme(page, "dark");
    screens.push(await audit(page, "home-desktop-dark", homeScopes, { keys: keySelectors, shot: true }));
    await setTheme(page, "light");

    await ensureNote(page);
    screens.push(await audit(page, "editor-desktop-light", [...chromeScopes, "#paperussPrintSetupBar"], {
      keys: keySelectors,
      shot: true,
    }));
    await setTheme(page, "dark");
    screens.push(await audit(page, "editor-desktop-dark", [...chromeScopes, "#paperussPrintSetupBar"], {
      keys: keySelectors,
      shot: true,
    }));
    await setTheme(page, "light");

    await openSettings(page);
    screens.push(await audit(page, "settings-light", ["#settingsView", ".sidebar", "#appHeader"], {
      keys: keySelectors,
      shot: true,
    }));
    await setTheme(page, "dark");
    screens.push(await audit(page, "settings-dark", ["#settingsView", ".sidebar", "#appHeader"], {
      keys: keySelectors,
      shot: true,
    }));
    await setTheme(page, "light");

    await clickFilter(page, "calendar");
    screens.push(await audit(page, "calendar-light", ["#calendarView", ".sidebar", "#appHeader"], {
      keys: keySelectors,
      shot: true,
    }));

    await clickFilter(page, "tasks");
    screens.push(await audit(page, "tasks-light", ["#tasksView", ".sidebar", "#appHeader"], {
      keys: keySelectors,
      shot: true,
    }));

    await clickFilter(page, "media");
    screens.push(await audit(page, "media-hub-light", ["#mediaHubView", ".sidebar", "#appHeader"], {
      keys: keySelectors,
      shot: true,
    }));

    await clickFilter(page, "all");
    await ensureNote(page);
    const printTrigger = await togglePrintSetup(page);
    report.printSetupTrigger = printTrigger;
    if (printTrigger !== "missing") {
      screens.push(await audit(page, "print-setup-light", ["#paperussPrintSetupBar"], {
        keys: keySelectors,
        shot: true,
      }));
    }

    await openAiDrawer(page);
    await page.waitForTimeout(400);
    screens.push(await audit(page, "butterflai-light", ["#paperussAiDrawer"], {
      keys: keySelectors,
      shot: true,
    }));
    await setTheme(page, "dark");
    screens.push(await audit(page, "butterflai-dark", ["#paperussAiDrawer"], {
      keys: keySelectors,
      shot: true,
    }));
    await setTheme(page, "light");
    await page.evaluate(() => window._paperussAI?.close?.());
    await desktop.close();

    const phone = await browser.newContext({
      viewport: { width: 390, height: 844 },
      screen: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
      colorScheme: "light",
    });
    const phonePage = await boot(phone);
    phonePage.on("pageerror", (error) => report.pageErrors.push(`phone: ${error.message}`));
    await openHome(phonePage);
    screens.push(await audit(phonePage, "home-phone-light", homeScopes, {
      coarse: true,
      keys: keySelectors,
      shot: true,
    }));
    await setTheme(phonePage, "dark");
    screens.push(await audit(phonePage, "home-phone-dark", homeScopes, {
      coarse: true,
      keys: keySelectors,
      shot: true,
    }));
    await setTheme(phonePage, "light");
    await ensureNote(phonePage);
    const phoneEditorScopes = [...chromeScopes, ".phone-tab", ".phone-nav", ".mobile-fab", ".note-editor"];
    screens.push(await audit(phonePage, "editor-phone-light", phoneEditorScopes, {
      coarse: true,
      keys: keySelectors,
      shot: true,
    }));
    await setTheme(phonePage, "dark");
    screens.push(await audit(phonePage, "editor-phone-dark", phoneEditorScopes, {
      coarse: true,
      keys: keySelectors,
      shot: true,
    }));
    await phone.close();

    const tablet = await browser.newContext({
      viewport: { width: 820, height: 1180 },
      screen: { width: 820, height: 1180 },
      hasTouch: true,
      isMobile: true,
      deviceScaleFactor: 2,
      colorScheme: "light",
    });
    const tabletPage = await boot(tablet);
    tabletPage.on("pageerror", (error) => report.pageErrors.push(`tablet: ${error.message}`));
    await openHome(tabletPage);
    screens.push(await audit(tabletPage, "home-tablet-light", homeScopes, {
      coarse: true,
      keys: keySelectors,
      shot: true,
    }));
    await ensureNote(tabletPage);
    screens.push(await audit(tabletPage, "editor-tablet-light", [...chromeScopes, ".phone-tab", ".phone-nav"], {
      coarse: true,
      keys: keySelectors,
      shot: true,
    }));
    await tablet.close();
  } finally {
    await browser.close().catch(() => {});
  }

  const problems = [];
  for (const screen of screens) {
    if (screen.roots === 0) problems.push(`${screen.name}: no visible root`);
    if (screen.viewport.horizontalOverflow) {
      problems.push(`${screen.name}: horizontal overflow ${screen.viewport.scrollWidth}px > ${screen.viewport.width}px`);
    }
    if (screen.tinyText.length) {
      problems.push(`${screen.name}: ${screen.tinyText.length} text elements below 12.5px`);
    }
    if (screen.unnamed.length) {
      problems.push(`${screen.name}: ${screen.unnamed.length} unnamed controls`);
    }
    if (screen.touchTargets.length) {
      problems.push(`${screen.name}: ${screen.touchTargets.length} touch targets below 40px`);
    }
  }
  if (report.pageErrors.length) problems.push(`page errors: ${report.pageErrors.length}`);
  report.problems = problems;
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`QA screens: ${screens.length}`);
  console.log(`Report: ${reportPath}`);
  console.log(`Screenshots: ${screenshotDir}`);
  if (problems.length) {
    console.log(problems.join("\n"));
    process.exitCode = 1;
  } else {
    console.log("No layout, tiny-text, naming or touch-target problems found.");
  }
}

main().catch((error) => {
  console.error(error?.stack || String(error));
  process.exitCode = 1;
});
