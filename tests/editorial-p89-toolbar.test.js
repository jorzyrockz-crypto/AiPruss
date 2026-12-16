const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P89 - the editor toolbar reads as the typesetter's strip of the editorial
// desk: plated type fields (serif style name, tabular size), ghost tool
// toggles, accent active and focus states, hairline separators, phone "Aa".

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P89 - TOOLBAR TYPESETTER STRIP");
  assert.ok(at > 0, "missing the P89 block");
  return CSS.slice(at);
}

test("P89 toolbar tokens come from the P88 editor tokens", () => {
  const b = block();
  assert.match(b, /body #editor #formatBar \{\s*--tb-plate: color-mix\(in srgb, var\(--fg, #17231b\) 4%, transparent\);/);
  assert.match(b, /background: var\(--ed-soft, color-mix\(in srgb, var\(--accent\) 10%, transparent\)\) !important;/);
  const desktop = b.slice(b.indexOf("@media (min-width: 761px)"), b.indexOf("/* Phone bar:"));
  assert.match(desktop, /#formatBar \.tool-btn \{[\s\S]*?height: 32px !important;[\s\S]*?font-size: 13px !important;/);
});

test("P89 the type fields share one plate and the style name is serif", () => {
  const b = block();
  assert.match(b, /#paraStyleBtn,\s*[\s\S]*?#fontStyleBtn \{[^}]*border: 1px solid var\(--tb-line\) !important;[^}]*background: var\(--tb-plate\) !important;/);
  assert.match(b, /#paraStyleLabel \{[^}]*font-family: var\(--ed-head, Georgia, "Times New Roman", serif\) !important;[^}]*font-size: 13px !important;/);
  assert.match(b, /\.font-size-input \{[^}]*font-variant-numeric: tabular-nums !important;/);
});

test("P89 tool toggles stay ghost buttons with accent active, open and focus states", () => {
  const b = block();
  assert.match(b, /\.tool-btn\.active,\s*[\s\S]*?#formatBar \.tool-btn\[aria-expanded="true"\] \{[^}]*color: var\(--accent\) !important;/);
  assert.match(b, /\.tool-btn:hover \{[^}]*background: var\(--tb-plate-hover\) !important;/);
  assert.match(b, /\.tool-btn:focus-visible \{[^}]*outline: none !important;[^}]*box-shadow: 0 0 0 3px var\(--tb-ring\) !important;/);
  assert.match(b, /\.tool-sep \{[^}]*height: 20px !important;[^}]*background: var\(--ed-line-soft\) !important;/);
});

test("P89 the effects badge loses its rainbow gradient and Media is a plated control", () => {
  const b = block();
  assert.match(b, /\.text-effects-preview-badge \{[^}]*background: none !important;[^}]* -webkit-text-fill-color: currentColor !important;|\.text-effects-preview-badge \{[^}]*background: none !important;[\s\S]*?-webkit-text-fill-color: currentColor !important;/);
  assert.match(b, /#insertMenuBtn \{[^}]*border: 1px solid var\(--tb-line\) !important;[^}]*background: var\(--tb-plate\) !important;/);
});

test("P89 desktop toolbar rules stay inside the desktop query and reduced motion is honored", () => {
  const b = block();
  const before = b.slice(0, b.indexOf("@media (min-width: 761px)"));
  assert.ok(!before.includes(".tool-btn"), "toolbar rules left the desktop query");
  assert.match(b, /@media \(max-width: 640px\) \{[\s\S]*?#paraStyleBtn::before \{[^}]*font-family: var\(--ed-head, Georgia, "Times New Roman", serif\) !important;/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /transition-property:\s*all/);
});
