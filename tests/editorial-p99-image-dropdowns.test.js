const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "latin1");
const DOCS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "latin1");

function block(start, end) {
  const i = DOCS.indexOf(start);
  assert.ok(i >= 0, "missing " + start);
  const j = DOCS.indexOf(end, i);
  assert.ok(j > i, "missing " + end);
  return DOCS.slice(i, j);
}

test("P99 gives every image dropdown trigger a real open state", () => {
  assert.match(EDITOR, /const toggleImgDropdown = \(dropdownId, triggerBtn\) => \{[\s\S]{0,900}?document\.querySelectorAll\("\.itb-dropdown-panel\.show"\)[\s\S]{0,700}?clearItbDropTriggers\(\);[\s\S]{0,400}?triggerBtn\?\.setAttribute\("aria-expanded", "true"\);/);
  assert.match(EDITOR, /if\(b\.id==="imgTbMarginBtn"\|\|b\.id==="imgTbBorderBtn"\|\|b\.id==="imgTbMoreBtn"\)return;/);
  assert.match(EDITOR, /clearImageSelection=function\(skipSheet=false\)\{closeVisualLayoutDrops\(\);const _r=_clearImageSelectionV4431\(skipSheet\);clearItbDropTriggers\(\);return _r\};/);
  assert.match(EDITOR, /if\(e\.target\.closest\("\.itb-dropdown-panel \.itb-drop-opt"\)\)\{queueMicrotask\(\(\)=>\{if\(!document\.querySelector\("\.itb-dropdown-panel\.show"\)\)clearItbDropTriggers\(\)\}\);return\}if\(!e\.target\.closest\("#imgToolbar,\.itb-dropdown-panel"\)\)\{document\.querySelectorAll\("\.itb-dropdown-panel\.show"\)\.forEach\(el=>el\.classList\.remove\("show"\)\);clearItbDropTriggers\(\)\}/);
});

test("P99 keeps hints readable in active rows and aligns menu notes and opacity buttons", () => {
  const b = block("/* P99 - IMAGE TOOLBAR DROPDOWN POLISH */", "/* END P99 */");
  assert.match(b, /\.itb-dropdown-panel \.itb-drop-opt\.active \.itb-drop-hint \{[^}]*color: var\(--fg-secondary, #475569\) !important;/);
  assert.match(b, /\.itb-dropdown-panel \.itb-drop-opt\.active \.itb-opt-icon \{[^}]*opacity: 1 !important;/);
  assert.match(b, /\.itb-dropdown-panel \.itb-dropdown-note \{[^}]*font-size: 13px !important;[^}]*line-height: 1\.45 !important;/);
  assert.match(b, /\.itb-dropdown-panel \.visual-opacity-grid button \{[^}]*height: 36px !important;[^}]*font-size: 13px !important;/);
  assert.match(b, /\.visual-opacity-grid button\.active \{[^}]*background: var\(--tb-accent-soft\) !important;[^}]*color: var\(--tb-accent-ink, var\(--accent, #517153\)\) !important;/);
  assert.match(b, /html\[data-theme="dark"\] body #imgSheet \.img-sheet-item\.danger \{[^}]*color: color-mix\(in srgb, var\(--danger, #ef4444\) 78%, #ffffff\) !important;/);
  assert.doesNotMatch(b, /transition:\s*all/);
});
