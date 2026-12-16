const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P90 - the font colour menu is a plate of the editorial desk: ten theme
// colours in a 5 x 2 grid of 40 px squares, "Automatic" in the header row,
// sentence-case labels, and P88 / P89 tokens.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");
const JS = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

function block() {
  const at = CSS.indexOf("/* P90 - COLOR PICKER EDITORIAL PANEL");
  assert.ok(at > 0, "missing the P90 block");
  return CSS.slice(at);
}

test("P90 moves Automatic out of the palette grid into the header row", () => {
  const at = JS.indexOf('id="textColorDropdown"');
  assert.ok(at > 0, "textColorDropdown missing");
  const menu = JS.slice(at, JS.indexOf("textColorContrastHint", at));
  assert.match(menu, /class="color-picker-head"[\s\S]*?color-picker-label">Theme colors[\s\S]*?text-color-none[\s\S]*?<\/div>[\s\S]*?class="color-picker-grid"/);
  const grid = menu.slice(menu.indexOf('class="color-picker-grid"'));
  assert.equal((grid.match(/class="text-color-swatch"/g) || []).length, 10, "ten theme colours");
  assert.ok(!grid.includes("text-color-none"), "Automatic is not inside the swatch grid");
  assert.match(menu, /color-picker-label">Recent colors/);
});

test("P90 palette swatches are 40 px squares in a five-column grid", () => {
  const b = block();
  assert.match(b, /#textColorDropdown \.color-picker-grid \{[^}]*grid-template-columns: repeat\(5, 40px\) !important;/);
  assert.match(b, /#textColorDropdown #textColorRecent \{[^}]*justify-content: flex-start !important;/);
  assert.match(b, /#textColorDropdown \.color-picker-grid \.text-color-swatch \{[^}]*width: 40px !important;[^}]*height: 40px !important;[^}]*border-color: color-mix\(in srgb, var\(--fg\) 30%, transparent\) !important;/);
});

test("P90 panel carries the P88 editor tokens and drops the blur", () => {
  const b = block();
  assert.match(b, /#textColorDropdown \{\s*--ed-paper: var\(--canvas, #f4f3ed\);\s*--ed-line: color-mix\(in srgb, var\(--fg, #17231b\) 15%, transparent\);/);
  assert.match(b, /#textColorDropdown \{[^}]*width: 256px !important;[^}]*border: 1px solid var\(--ed-line\) !important;[^}]*background: var\(--ed-paper\) !important;[^}]*backdrop-filter: none !important;/);
});

test("P90 labels are sentence case and the custom row keeps its three controls", () => {
  const b = block();
  assert.match(b, /#textColorDropdown \.color-picker-label \{[^}]*font-size: 12px !important;[^}]*text-transform: none !important;/);
  assert.match(b, /#textColorDropdown \.color-picker-custom \{[^}]*width: 100% !important;/);
  assert.match(b, /#textColorDropdown #textColorCustom \{[^}]*width: 34px !important;[^}]*height: 34px !important;/);
  assert.match(b, /#textColorDropdown #textColorHex \{[^}]*height: 34px !important;[^}]*font-size: 13px !important;/);
  assert.match(b, /#textColorDropdown #textColorApply \{[^}]*height: 34px !important;[^}]*color: color-mix\(in srgb, var\(--accent, #2d6a4f\) 60%, var\(--fg, #17231b\)\) !important;/);
});

test("P90 shares one focus ring and stays out of modals and toasts", () => {
  const b = block();
  assert.match(b, /#textColorDropdown \.color-picker-head \.text-color-none:focus-visible,\s*html\[data-theme\] body #textColorDropdown \.color-picker-grid \.text-color-swatch:focus-visible,\s*html\[data-theme\] body #textColorDropdown #textColorCustom:focus-visible,\s*html\[data-theme\] body #textColorDropdown #textColorHex:focus,\s*html\[data-theme\] body #textColorDropdown #textColorApply:focus-visible \{[^}]*box-shadow: 0 0 0 2px var\(--ed-paper\), 0 0 0 4px var\(--accent\) !important;/);
  assert.match(b, /#textColorDropdown #textColorApply \{[^}]*transition: none !important;/);
  assert.match(b, /#textColorDropdown #textColorContrastHint\.warn \{[^}]*color: color-mix\(in srgb, var\(--danger, #DC2626\) 85%, var\(--fg, #0f172a\)\) !important;/);
  assert.doesNotMatch(b, /\.modal\b/);
  assert.doesNotMatch(b, /\.toast\b/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /gradient\(/);
  assert.doesNotMatch(b, /#[\w-]+#[\w-]+/);
  assert.match(b, /@media \(max-width: 640px\) \{[\s\S]*?#textColorHex \{[^}]*font-size: 16px !important;/);
});

test("P90 hover cues hold contrast in every theme", () => {
  const b = block();
  // Apply text mixes accent with the ink token, so it stays above 4.5:1 on
  // the soft accent fill in dark mode and the light workspace themes.
  assert.match(b, /#textColorDropdown #textColorApply:hover \{[^}]*background: color-mix\(in srgb, var\(--accent\) 18%, transparent\) !important;/);
  // Hover ring on tiles and swatches mixes accent with the ink so it reaches
  // 3:1 on the panel, e.g. light Hearth (accent alone was 2.96:1).
  assert.match(b, /#textColorDropdown \.color-picker-head \.text-color-none:hover,\s*html\[data-theme\] body #textColorDropdown \.color-picker-grid \.text-color-swatch:hover,\s*html\[data-theme\] body #textColorDropdown \.color-picker-grid \.text-color-swatch\.active \{[^}]*outline: 2px solid color-mix\(in srgb, var\(--accent, #2d6a4f\) 60%, var\(--fg, #17231b\)\) !important;[^}]*outline-offset: 1px !important;/);
  // The colour tile and the hex field show a firmer border on hover.
  assert.match(b, /#textColorDropdown #textColorCustom:hover,\s*html\[data-theme\] body #textColorDropdown #textColorHex:hover \{[^}]*border-color: color-mix\(in srgb, var\(--fg\) 50%, transparent\) !important;/);
  // The hover ring comes before the focus ring, so focus wins when both apply.
  assert.ok(b.indexOf(".text-color-none:hover") < b.indexOf("#textColorApply:focus-visible"), "hover ring must come before focus ring");
});
