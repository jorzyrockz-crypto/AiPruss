const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P93 - the light workshop toolbar: one sheet-white surface, borderless ghost
// controls, soft ink hovers, an accent tint for active and open controls, and
// a floating rounded dock on desktop with a fine pointer.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P93 - LIGHT WORKSHOP TOOLBAR");
  assert.ok(at > 0, "missing the P93 block");
  const end = CSS.indexOf("\n/* ", at + 10);
  return end > 0 ? CSS.slice(at, end) : CSS.slice(at);
}

test("P93 gives the toolbar one light surface and borderless ghost controls", () => {
  const b = block();
  assert.match(b, /--tb-plate: color-mix\(in srgb, var\(--fg, #0f172a\) 5%, transparent\);/);
  assert.match(b, /--tb-accent-soft: color-mix\(in srgb, var\(--accent, #517153\) 12%, transparent\);/);
  assert.match(b, /background: var\(--ed-sheet, var\(--surface, #ffffff\)\) !important;/);
  assert.match(b, /body #editor #formatBar \.tool-btn \{[^}]*border-color: transparent !important;[^}]*border-radius: 10px !important;[^}]*background: transparent !important;/);
  assert.match(b, /\.tool-btn\.active,\s*html\[data-theme\][^\n]*\.tool-btn\[aria-expanded="true"\] \{[^}]*background: var\(--tb-accent-soft\) !important;[^}]*color: var\(--accent, #517153\) !important;/);
});

test("P93 puts the type fields on the same ghost style with one UI sans voice", () => {
  const b = block();
  assert.match(b, /#paraStyleBtn,\s*[\s\S]*?#fontStyleBtn \{[^}]*border-color: transparent !important;[^}]*background: transparent !important;/);
  assert.match(b, /#paraStyleLabel,\s*[\s\S]*?#fontStyleLabel \{[^}]*font-family: var\(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif\) !important;[^}]*font-size: 13px !important;[^}]*font-weight: 500 !important;/);
  assert.match(b, /#insertMenuBtn \{[^}]*border-color: transparent !important;[^}]*background: transparent !important;/);
});

test("P93 floats a compact rounded dock on desktop and keeps touch controls at their size", () => {
  const b = block();
  assert.match(b, /@media \(min-width: 761px\) and \(hover: hover\) and \(pointer: fine\) \{\s*html\[data-theme\] body #editor #formatBar \{[^}]*width: fit-content !important;[^}]*min-height: 48px !important;[^}]*border-radius: 14px !important;[^}]*box-shadow: 0 1px 2px rgba\(0, 0, 0, \.05\), 0 10px 24px -8px rgba\(0, 0, 0, \.12\) !important;/);
  const base = b.slice(0, b.indexOf("@media (min-width: 761px) and (hover: hover) and (pointer: fine)"));
  assert.doesNotMatch(base, /#formatBar \.tool-btn \{[^}]*height:/, "touch tool heights must stay in P91");
});

test("P93 honors reduced motion and stays out of phone widths, modals, gradients and doubled ids", () => {
  const b = block();
  assert.match(b, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?transition: none !important;[\s\S]*?animation: none !important;/);
  assert.doesNotMatch(b, /max-width:\s*640px/);
  assert.doesNotMatch(b, /\.modal\b/);
  assert.doesNotMatch(b, /\.toast\b/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /gradient\(/);
  assert.doesNotMatch(b, /#[\w-]+#[\w-]+/);
});
