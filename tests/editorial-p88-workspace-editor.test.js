const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P88 - the workspace editor reads like the editorial desk on Home: paper
// surface, serif wordmark and title, whole toolbar labels, ink primary action,
// theme tokens, a readable dark sheet table and the 15 / 13 px text scale.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P88 - WORKSPACE EDITOR EDITORIAL DESK");
  assert.ok(at > 0, "missing the P88 block");
  return CSS.slice(at);
}

test("P88 the editor chrome uses the workspace tokens", () => {
  const b = block();
  assert.match(b, /--ed-paper: var\(--canvas, #f4f3ed\);/);
  assert.match(b, /--ed-head: Georgia, "Iowan Old Style", "Times New Roman", serif;/);
  assert.match(b, /--ed-body: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;/);
  assert.match(b, /#appHeader \{[^}]*background: var\(--ed-paper\) !important;/);
  assert.match(b, /body #editor #editorFooter \{[^}]*background: var\(--ed-paper\) !important;/);
  assert.match(b, /html\[data-theme\] body #sidebar\.sidebar \{[^}]*background: var\(--ed-paper\) !important;/);
});

test("P88 the title is a serif masthead and New is the one ink action", () => {
  const b = block();
  assert.match(b, /#noteTitle \{[^}]*font-family: var\(--ed-head\) !important;[^}]*font-size: 21px !important;/);
  assert.match(b, /#noteTitle:focus \{[^}]*outline: none !important;[^}]*box-shadow: 0 0 0 3px color-mix\(in srgb, var\(--accent\) 16%, transparent\) !important;/);
  assert.match(b, /\.header-new-btn,\s*[\s\S]*?#appHeader \.btn-primary \{[^}]*background: var\(--fg\) !important;\s*color: var\(--ed-sheet\) !important;/);
});

test("P88 toolbar labels stay whole and the phone pill stays off desktop", () => {
  const b = block();
  assert.match(b, /#paraStyleBtn,\s*[\s\S]*?#fontStyleBtn \{[^}]*max-width: none !important;/);
  assert.match(b, /#paraStyleLabel,\s*[\s\S]*?#fontStyleLabel \{[^}]*text-overflow: clip !important;/);
  assert.match(b, /#formatBar #immersiveRevealBtn \{\s*display: none !important;/);
});

test("P88 dark sheet tables follow the sheet tokens", () => {
  const b = block();
  assert.match(b, /html\[data-theme="dark"\] body #editor \.print-page-card \{[^}]*--leaf-table-head-bg: color-mix\(in srgb, var\(--fg, #eef5ef\) 10%, var\(--paper-bg, #14221a\)\) !important;/);
  assert.match(b, /--leaf-table-border: color-mix\(in srgb, var\(--fg, #eef5ef\) 26%, transparent\) !important;/);
});

test("P88 UI text stays on the 13 px scale and reduced motion is honored", () => {
  const b = block();
  assert.match(b, /#editor #formatBar \.tool-btn \{[^}]*font-size: 13px !important;/);
  assert.match(b, /#appHeader \.btn \{[^}]*font-size: 13px !important;/);
  assert.match(b, /#editorFooter :is\(span, button\) \{\s*font-size: 13px !important;/);
  assert.match(b, /#editor \.editor-empty p \{[^}]*font-size: 15px !important;/);
  assert.match(b, /@media \(prefers-reduced-motion: reduce\) \{[^}]*animation: none !important;\s*transition: none !important;/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /transition-property:\s*all/);
});

test("P88 desktop chrome rules sit inside the desktop media query", () => {
  const b = block();
  const desktop = b.slice(b.indexOf("@media (min-width: 761px)"), b.indexOf("/* Phone flow view:"));
  assert.ok(desktop.includes("#formatBar #immersiveRevealBtn"), "toolbar rules left the desktop query");
  assert.match(b, /@media \(max-width: 760px\) \{[\s\S]*?#editor\.editor \.editor-toolbar \{[\s\S]*?border-bottom: 0 !important;/);
});
