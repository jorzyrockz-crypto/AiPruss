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
