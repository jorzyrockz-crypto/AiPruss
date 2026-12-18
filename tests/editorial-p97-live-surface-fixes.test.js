const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P97 - fixes found in the live toolbar audit: styled live Blog bar, tablet
// fitting, dark primary ink, and one border instead of a doubled dock outline.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");
const JS = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

function p94() {
  const at = CSS.indexOf("/* P94 - LIGHT WORKSHOP SURFACES");
  const end = CSS.indexOf("/* END P94 */", at);
  assert.ok(at > 0 && end > at, "missing the P94 block");
  return CSS.slice(at, end);
}

test("P97 styles the Canopy Live Blog bar and dark primary actions", () => {
  const b = p94();
  assert.match(b, /body #canopyBlogBar \{[^}]*min-height: 48px !important;[^}]*background: var\(--ed-sheet, var\(--paper-bg, var\(--surface, #ffffff\)\)\) !important;/);
  assert.match(b, /body #canopyBlogBar \.cb-seg \{[^}]*background: transparent !important;/);
  assert.match(b, /body #canopyBlogBar \.cb-seg-btn\.active \{[^}]*background: var\(--tb-accent-soft\) !important;[^}]*color: var\(--tb-accent-ink, var\(--accent, #517153\)\) !important;/);
  assert.match(b, /body #canopyBlogBar \.cb-action-btn\.is-primary \{[^}]*background: var\(--accent, #517153\) !important;[^}]*color: var\(--accent-fg, #ffffff\) !important;/);
  assert.match(b, /html\[data-theme="dark"\] body #canopyBlogBar \.cb-action-btn\.is-primary:not\(\.is-published\),/);
  assert.match(b, /html\[data-theme="dark"\] body #foliageToolbar \.foliage-tool\.primary,/);
  assert.match(b, /html\[data-theme="dark"\] body #paperussPrintSetupBar \.paperuss-print-setup-btn\.is-primary,\s*html\[data-theme="dark"\] body #paperussPrintSetupBar \.paperuss-print-setup-btn\.is-primary:hover \{\s*color: #08130d !important;\s*\}/);
});

test("P97 clears the extra dock outline and fixes batch bar shrink on tablets", () => {
  const b = p94();
  const dock = b.match(/Shared dock surface[\s\S]*?\{([^}]*)\}/);
  assert.ok(dock && /outline: none !important;/.test(dock[1]), "dock base must clear the outline");
  assert.match(b, /body #imgBatchBar\.img-batch-bar \{[^}]*width: max-content !important;[^}]*max-width: calc\(100vw - 16px\) !important;[^}]*overflow-x: auto !important;/);
  assert.match(b, /body #imgBatchBar button \{[^}]*flex: 0 0 auto !important;[^}]*white-space: nowrap !important;/);
  assert.match(b, /body #imgBatchBar \.ibb-count \{[^}]*flex: 0 0 auto !important;[^}]*white-space: nowrap !important;/);
});

test("P97 fits Foliage and portrait-tablet image toolbar without hidden sideways content", () => {
  const b = p94();
  assert.match(b, /@media \(max-width: 1120px\) \{[\s\S]*?:is\([^)]*\[data-foliage-action="duplicate-slide"\][^)]*\) \.foliage-tool-label[\s\S]*?display: none !important;/);
  assert.match(b, /@media \(min-width: 641px\) and \(max-width: 960px\) \{\s*html\[data-theme\] body #imgToolbar\.img-toolbar \{[^}]*flex-wrap: wrap !important;[^}]*overflow-x: visible !important;/);
});

test("P97 keeps the centered page setup bar inside the viewport on resize", () => {
  const b = p94();
  assert.match(b, /body #paperussPrintSetupBar\.paperuss-print-setup\[style\*="left: 50%"\] \{[^}]*margin-left: 0 !important;[^}]*transform: translateX\(-50%\) !important;/);
});

test("P97 syncs page setup labels before it measures and places the bar", () => {
  const at = JS.indexOf("function showPrintSetupToolbar");
  assert.ok(at > 0, "missing showPrintSetupToolbar");
  const end = JS.indexOf("function hidePrintSetupToolbar", at);
  const fn = JS.slice(at, end > at ? end : at + 900);
  const sync = 'bar.style.display = "flex"; syncPrintSetupLabels();';
  assert.equal(fn.split(sync).length - 1, 1, "label sync must run once after flex display");
  const place = fn.indexOf("placePrintSetupToolbar();");
  assert.ok(place > fn.indexOf(sync), "labels must sync before placement");
});
