"use strict";
// The tablet edition is the one that ships. These pin the three failures a
// measured audit found: undersized tap targets in the footer, icon-only buttons
// with no accessible name, and text below a readable floor on the surfaces where
// a number must be read exactly.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const UI = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

test("the footer controls meet the tap minimum on a coarse pointer", () => {
  // Search from the refinement block forward: the first (pointer: coarse) rule
  // in the file is the old tooltip suppressor, not the sizing block.
  const refine = CSS.slice(CSS.indexOf("Tablet refinement"));
  const coarse = refine.slice(refine.indexOf("@media (pointer: coarse) {"));
  const block = coarse.slice(0, coarse.indexOf("\n}\r\n") + 3);
  assert.match(block, /min-height:\s*40px/, "the coarse-pointer sizing block is missing");
  for (const sel of [".footer-leaf-pill", ".footer-ai-meter-pill", ".footer-tag-pill"]) {
    assert.ok(block.includes(sel), `${sel} is not raised on a touch device`);
  }
  // The footer clusters set 26px with a two-class selector, so the override
  // needs !important to land at all.
  assert.match(block, /min-height:\s*40px\s*!important/);
});

test("icon-only buttons take a visible focus ring", () => {
  const i = CSS.indexOf(".icon-btn:focus-visible");
  assert.ok(i > 0, "no focus-visible rule for icon buttons");
  const rule = CSS.slice(i, CSS.indexOf("}", i));
  assert.match(rule, /outline:\s*3px/, "the ring must be thick enough to see against a border");
  assert.match(rule, /outline-offset/);
  // The generic .btn is covered by the same rule set.
  assert.ok(CSS.includes(".btn:focus-visible"));
});

test("no icon-only button in the generated markup is left unnamed", () => {
  const tags = [...UI.matchAll(/(<button[^>]*>)((?:\s*<i[^>]*>\s*<\/i>\s*)+)<\/button>/g)];
  assert.ok(tags.length > 300, `expected the full button set, saw ${tags.length}`);
  const unnamed = tags.filter((t) => !/aria-label|title=/.test(t[1])).map((t) => t[1]);
  assert.equal(unnamed.length, 0, `unnamed icon buttons: ${unnamed.slice(0, 5).join(" | ")}`);
});

test("the meta text that carries numbers has a readable floor", () => {
  // Calendar times and task percentages are the two places a number must be exact.
  for (const sel of [".v454-day-event time", ".smart-cal-event-name", ".v57-26-project-pct"]) {
    assert.ok(CSS.includes(sel), `no floor rule for ${sel}`);
  }
  // The last declaration wins; early ones are the 6.5px originals.
  // The floor is declared once on a selector group, so read that group rule.
  const i = CSS.indexOf(".v454-day-event time,", CSS.indexOf("Tablet refinement"));
  assert.ok(i > 0, "no floor rule for the calendar event time");
  const rule = CSS.slice(i, CSS.indexOf("}", i));
  const size = Number((rule.match(/font-size:\s*([0-9.]+)px/) || [])[1]);
  assert.ok(size >= 10.5, `calendar time is still ${size}px`);
  assert.match(rule, /!important/, "the 6.5px original outranks a plain declaration");
});

test("the footer wraps instead of clipping on a tablet", () => {
  const i = CSS.indexOf(".editor-footer {", CSS.indexOf("Tablet refinement"));
  assert.ok(i > 0, "no tablet rule for the footer");
  const rule = CSS.slice(i, CSS.indexOf("}", i));
  assert.match(rule, /flex-wrap:\s*wrap/);
  assert.match(rule, /gap:\s*8px/);
});

test("a portrait tablet keeps enough sidebar to read a note title", () => {
  const i = CSS.indexOf(".sidebar:not(.expanded) { width: 88px; }");
  assert.ok(i > 0, "the 68px collapsed sidebar is unchanged");
});

test("keyboard hints are hidden where there is no keyboard", () => {
  const i = CSS.indexOf("(orientation: landscape)");
  const seg = CSS.slice(i, i + 400);
  assert.match(seg, /\.kbd,\s*\.tile-kbd\s*\{\s*display:\s*none/);
});

test("the refinement does not remove any existing media query", () => {
  // Additive by construction: every rule above is new, so the count only grows.
  const tabletBand = [...CSS.matchAll(/@media[^{]*641px[^{]*\{/g)].length;
  assert.ok(tabletBand >= 17, `tablet-band rules dropped to ${tabletBand}`);
  assert.ok((CSS.match(/:focus-visible/g) || []).length >= 57, "existing focus rules were removed");
});

// ---------------------------------------------------------------------------
// Portrait pass. The portrait tablet is the shape the app is read and written
// in most, and it was the least-served band in the stylesheet (three portrait
// blocks against 75 phone blocks). These pin the defects that pass fixed.
// ---------------------------------------------------------------------------

// This stylesheet uses CRLF endings, so every slice below is normalised before
// it is matched - asserting against raw \r\n is what makes these tests lie.
const portrait = (() => {
  const i = CSS.indexOf("Portrait tablet refinement (v61.x)");
  assert.ok(i > 0, "the portrait refinement block is missing");
  return CSS.slice(i).replace(/\r\n/g, "\n");
})();

test("the portrait page clears the fixed header and the status bar", () => {
  const i = portrait.indexOf(".editor-scroll-container {");
  assert.ok(i > 0, "the editor's scroll container is not inset for the chrome");
  const rule = portrait.slice(i, portrait.indexOf("}", i));
  assert.match(rule, /scroll-padding-top:\s*calc\(var\(--tablet-header-h,\s*48px\)/);
  assert.match(rule, /scroll-padding-bottom:\s*calc\(var\(--tablet-footer-h,\s*46px\)/);
  // The desktop padding on #deskBackdropArea is a single class; the portrait
  // override has to outrank it.
  const d = portrait.indexOf("#deskBackdropArea {");
  assert.ok(d > 0);
  assert.match(portrait.slice(d, portrait.indexOf("}", d)), /padding-top:[^;]*!important/);
});

test("two-column workbenches collapse to one column on a portrait tablet", () => {
  const i = portrait.indexOf("(orientation: portrait) and (max-width: 1024px)");
  assert.ok(i > 0, "no portrait-band workbench rule");
  const block = portrait.slice(i, portrait.indexOf("\n}\n", i) + 3);
  for (const sel of [".foliage-design-workbench", ".note-card-designer-layout-row", ".cap-size-custom-panel"]) {
    assert.ok(block.includes(sel), `${sel} still asks for its second column at 768px`);
  }
  assert.match(block, /grid-template-columns:\s*minmax\(0,\s*1fr\)\s*!important/);
  // The palette grids keep two up rather than running four across 768px.
  assert.match(block, /repeat\(2,\s*minmax\(0,\s*1fr\)\)/);
});

test("the week view gives each day a readable floor", () => {
  const i = portrait.indexOf("cal-week-header-row");
  assert.ok(i > 0, "the week header still divides by seven with no minimum");
  const block = portrait.slice(i - 200, i + 500);
  assert.match(block, /minmax\(88px,\s*1fr\)/);
  assert.match(block, /\.cal-weekly-view\s*\{[^}]*min-width:\s*700px/);
});

test("the drawer scrim dims without blurring the page behind it", () => {
  const i = portrait.indexOf(".tablet-drawer-scrim {");
  assert.ok(i > 0, "the portrait scrim is unstyled");
  const rule = portrait.slice(i, portrait.indexOf("}", i));
  assert.match(rule, /backdrop-filter:\s*none\s*!important/);
  assert.match(rule, /background:\s*rgba\(15,\s*23,\s*42,/);
});

test("the open drawer stacks rail above list and below the header offset", () => {
  const rail = portrait.indexOf("body.paperuss-tablet-mode.tablet-portrait .sidebar {");
  assert.ok(rail > 0, "the rail has no portrait z-index rule");
  assert.match(portrait.slice(rail, portrait.indexOf("}", rail)), /z-index:\s*1052\s*!important/);
  // Slice from P8: P1 also pads for the header, and it comes first in the block.
  const p8 = portrait.slice(portrait.indexOf("P8. Both drawer panels"));
  const pad = p8.indexOf("padding-top: calc(var(--tablet-header-h, 48px)");
  assert.ok(pad > 0, "the drawer panels still start under the fixed header");
  const rule = p8.slice(pad - 300, p8.indexOf("}", pad) + 1);
  assert.match(rule, /height: calc\(100dvh - var\(--tablet-header-h/);
  assert.match(rule, /bottom: auto !important/);
});

test("the keyboard does not push the AI drawer off a portrait screen", () => {
  const i = portrait.indexOf("body.virtual-keyboard-open.paperuss-tablet-mode #paperussAiDrawer.open.expanded");
  assert.ok(i > 0, "the expanded drawer ignores the keyboard offset in portrait");
  assert.match(portrait.slice(i, portrait.indexOf("}", i)), /max-height:\s*calc\(100dvh - var\(--tablet-kb-offset/);
});

test("portrait chrome keeps the 40px touch floor and a sane text measure", () => {
  const i = portrait.indexOf(".header-actions button");
  assert.ok(i > 0, "the portrait action strip has no target floor");
  assert.match(portrait.slice(i, portrait.indexOf("}", i)), /min-height:\s*40px\s*!important/);
  const n = portrait.indexOf(".note-editor {");
  assert.ok(n > 0);
  const rule = portrait.slice(n, portrait.indexOf("}", n));
  assert.match(rule, /padding-left:\s*clamp\(20px,\s*5\.5vw,\s*56px\)\s*!important/);
  assert.match(rule, /line-height:\s*1\.72/);
});

test("every selector in the portrait block exists in the app", () => {
  // Guards the failure mode where a plausible class name is styled but never
  // rendered. Keep this list in sync by adding to the block, not by deleting.
  const selectors = [
    ".editor-scroll-container", "#deskBackdropArea", ".foliage-design-workbench",
    ".note-card-designer-layout-row", ".cap-size-custom-panel", ".cap-transition-settings",
    ".foliage-design-dialog", ".paperuss-ai-settings-dialog", ".foliage-converter-dialog",
    ".foliage-design-palette-grid", ".foliage-theme-grid", ".cap-transition-grid",
    ".cap-duration-presets", ".cal-week-header-row", ".cal-hour-track-row", ".cal-weekly-view",
    ".tablet-drawer-scrim", ".note-editor", ".header-actions",
    "footer-all-notes-pill", "footer-ai-meter-pill", "doc-stats-pill",
    "footer-right-group", "print-controls-group", "foliage-footer-controls",
    "footer-branch-pill", "footer-leaf-pill", "footer-tag-pill",
    "footer-sync-pill", "save-status", "page-count-badge",
  ];
  const html = fs.readFileSync(path.join(__dirname, "..", "PapeRuss-v60.1.0-tablet-edition.html"), "utf8");
  for (const sel of selectors) {
    const bare = sel.slice(1);
    const found = UI.includes(bare) || html.includes(bare) || CSS.split("Portrait tablet refinement")[0].includes(bare);
    assert.ok(found, `${sel} is styled in the portrait block but never rendered`);
  }
});

test("the portrait toolbar and bottom bar pin the 40px touch floor", () => {
  const p10 = CSS.indexOf("/* P10.");
  const p9a = CSS.indexOf("P9a. The same band");
  assert.ok(p10 > p9a, "the P10 block must come after the P9a slim strip it revises");
  const block = CSS.slice(p10, CSS.indexOf("/* v61.9.0", p10));
  // Format bar: a usable height, buttons at the floor, no scroll chain out.
  assert.match(block, /#formatBar,[\s\S]{0,200}height:\s*44px\s*!important/);
  assert.match(block, /#formatBar \.tool-btn,[\s\S]{0,600}min-height:\s*40px\s*!important/);
  assert.match(block, /overscroll-behavior-x:\s*contain\s*!important/);
  // Bottom bar: fixed height, left group scrolls, right group stays pinned.
  assert.match(block, /#editorFooter \{[\s\S]{0,600}height:\s*48px\s*!important/);
  assert.match(block, /\.footer-left-group,[\s\S]{0,200}overflow-x:\s*auto\s*!important/);
  assert.match(block, /\.footer-right-group,[\s\S]{0,600}flex:\s*0 0 auto\s*!important/);
  assert.match(block, /margin-left:\s*auto\s*!important/);
  // Every pill and icon button in the bar meets the floor.
  for (const sel of [".footer-all-notes-pill", ".footer-ai-meter-pill", ".doc-stats-pill", ".footer-tag-pill", ".page-count-badge"]) {
    assert.ok(block.includes(sel), sel + " is not covered by the bottom bar floor");
  }
  assert.match(block, /min-height:\s*40px\s*!important/);
});

test("the portrait bottom bar goes icon-only at 1024 but keeps every control", () => {
  const p10 = CSS.indexOf("/* P10.");
  const block = CSS.slice(p10, CSS.indexOf("/* v61.9.0", p10));
  const band = block.slice(block.indexOf("@media (orientation: portrait)"));
  for (const sel of ["#footerAiMeterLabel", "#footerBranchLabel", "#footerLeafLabel", "#docStatsSummary", ".footer-tag-label", ".footer-sync-label"]) {
    assert.ok(band.includes(sel), sel + " label is not hidden at 1024 portrait");
  }
  assert.match(band, /width:\s*40px\s*!important/);
  // The save state keeps a short label: a dot alone carries no meaning.
  assert.match(band, /\.save-label\s*\{[\s\S]{0,120}max-width:\s*52px/);
  // Pills are hidden, not removed: no display none on the pill itself.
  assert.doesNotMatch(band, /\.footer-(all-notes|tag|branch|leaf)-pill[^}]*display:\s*none/);
});
