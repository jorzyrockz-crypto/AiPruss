const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P111 - Zen Controls modal opens next to its entry button (#footerZenBtn).

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

test("P111 anchors the Zen Controls overlay to the footer Zen button rect", () => {
  const a = BUNDLE.indexOf("// P111 - anchor Zen Controls modal");
  assert.ok(a > 0, "missing P111 anchor code");
  const src = BUNDLE.slice(a, a + 1600);
  assert.match(src, /const trigger = document\.getElementById\("footerZenBtn"\);/);
  assert.match(src, /r = trigger\.getBoundingClientRect\(\);/);
  assert.match(src, /window\.innerWidth <= 640\) return;/);
  assert.match(src, /overlay\.style\.setProperty\("--zen-anchor-align", "flex-end"\);/);
  assert.match(src, /overlay\.style\.setProperty\("--zen-anchor-top", "16px"\);/);
  assert.match(src, /overlay\.style\.setProperty\("--zen-anchor-right", Math\.max\(8, Math\.round\(window\.innerWidth - r\.right\)\) \+ "px"\);/);
  assert.match(src, /overlay\.style\.setProperty\("--zen-anchor-bottom", Math\.max\(8, Math\.round\(window\.innerHeight - r\.top \+ 8\)\) \+ "px"\);/);
  assert.match(src, /anchorZenOverlay\(\);/);
  const open = BUNDLE.indexOf('id="paperussZenControlsOverlay"');
  assert.ok(open > 0 && a > open, "anchor code must come after the overlay HTML");
});

test("P111 CSS places the card above the button on desktop and keeps the phone sheet", () => {
  const a = CSS.indexOf("/* P111 - ZEN CONTROLS MODAL NEXT TO ITS ENTRY BUTTON");
  assert.ok(a > 0, "missing P111 CSS block");
  const b = CSS.indexOf("/* END P111 */", a);
  assert.ok(b > a, "missing P111 CSS end marker");
  const src = CSS.slice(a, b);
  assert.match(src, /@media \(min-width: 641px\)/);
  assert.match(src, /#paperussZenControlsOverlay \{\s*align-items: var\(--zen-anchor-align, flex-start\) !important;\s*padding: var\(--zen-anchor-top, 98px\) var\(--zen-anchor-right, 20px\) var\(--zen-anchor-bottom, 16px\) var\(--zen-anchor-left, 20px\) !important;\s*\}/);
  assert.match(src, /#paperussZenControlsOverlay \.paperuss-page-setup-modal \{\s*max-height: calc\(100vh - var\(--zen-anchor-top, 98px\) - var\(--zen-anchor-bottom, 16px\)\) !important;\s*overflow-y: auto !important;/);
  assert.ok(a > CSS.indexOf("#paperussZenControlsOverlay{justify-content:flex-end!important"), "P111 CSS must come after the base overlay rule");
});
