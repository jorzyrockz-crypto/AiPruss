const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DOCS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "latin1");

function block() {
  const i = DOCS.indexOf("/* P100 - TOOLBAR DROPDOWN CONTRAST IN EVERY THEME */");
  assert.ok(i > 0, "missing P100 block");
  const j = DOCS.indexOf("/* END P100 */", i);
  assert.ok(j > i, "missing P100 end marker");
  return DOCS.slice(i, j);
}

test("P100 defines an accent ink mixed with theme ink and applies it to open toolbar triggers", () => {
  const b = block();
  assert.match(b, /--tb-accent-ink: color-mix\(in srgb, var\(--accent, #517153\) 72%, var\(--fg, #0f172a\)\);/);
  assert.match(b, /#editor #formatBar #paraStyleBtn\[aria-expanded="true"\],[\s\S]{0,400}?#editor #formatBar #insertMenuBtn\[aria-expanded="true"\] \{\s*color: var\(--tb-accent-ink\) !important;/);
  assert.match(b, /var\(--tb-accent-ink\) !important;/);
});

test("P100 keeps panel rows and other toolbars out of the trigger block", () => {
  const b = block();
  assert.doesNotMatch(b, /#paraStyleDropdown|#textEffectsDropdown|\.itb-dropdown-panel|#formatMoreDropdown|\.img-toolbar|#tblTools|#paperussPrintSetupBar|\.pf-toolbar/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /gradient\(/);
  assert.doesNotMatch(b, /\.modal\b|\.toast\b/);
});
