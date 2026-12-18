const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P94 - the light workshop surfaces: the Canopy ribbon, Foliage toolbar,
// image toolbar and batch bar, table toolbar and menus, floating page setup
// (print) bar and popovers, object and page furniture toolbars share the P93
// ghost control language on a sheet-white surface.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P94 - LIGHT WORKSHOP SURFACES");
  assert.ok(at > 0, "missing the P94 block");
  const end = CSS.indexOf("/* END P94 */", at);
  assert.ok(end > at, "missing the P94 end marker");
  return CSS.slice(at, end);
}

function rule(b, heading) {
  const m = b.match(new RegExp(heading + "[\\s\\S]*?\\{([^}]*)\\}"));
  assert.ok(m, `missing ${heading}`);
  return m;
}

test("P94 shares the toolbar tokens across the editing surfaces", () => {
  const b = block();
  const group = b.match(/html\[data-theme\] body #canopyWebRibbon,[\s\S]*?\{([^}]*)\}/);
  assert.ok(group, "missing the P94 token group");
  for (const token of ["--tb-plate-hover", "--tb-accent-soft", "--tb-font", "--tb-transition", "--tb-dock-shadow"]) {
    assert.ok(group[1].includes(token), `missing ${token}`);
  }
  for (const sel of ["#canopyWebRibbon", "#canopyBlogBar", "#foliageToolbar", "#imgToolbar", "#foliageImageToolbar", "#imgBatchBar", "#tblTools", ".tbl-submenu", ".tbl-color-dropdown", "#paperussPrintSetupBar", ".paperuss-print-setup-pop", "#paperussObjectToolbar", ".pf-toolbar"]) {
    assert.ok(group[0].includes(sel), `token group must include ${sel}`);
  }
});

test("P94 shares one dock surface and one ghost control base", () => {
  const b = block();
  const dock = rule(b, "Shared dock surface");
  for (const sel of ["#imgToolbar.img-toolbar", "#foliageImageToolbar.img-toolbar", "#tblTools.tbl-tools", "#paperussPrintSetupBar.paperuss-print-setup", "#paperussObjectToolbar.paperuss-object-toolbar", ".pf-toolbar"]) {
    assert.ok(dock[0].includes(sel), `dock base must include ${sel}`);
  }
  assert.match(dock[1], /border: 1px solid var\(--tb-line\) !important;/);
  assert.match(dock[1], /border-radius: 14px !important;/);
  assert.match(dock[1], /background: var\(--surface, #ffffff\) !important;/);
  assert.match(dock[1], /box-shadow: var\(--tb-dock-shadow\) !important;/);
  assert.match(dock[1], /backdrop-filter: none !important;/);
  assert.match(dock[1], /outline: none !important;/);

  const ghost = rule(b, "Shared ghost control base");
  for (const sel of ["#canopyWebRibbon .cw-segment button", "#canopyBlogBar .cb-seg-btn", "#canopyBlogBar .cb-action-btn", "#foliageToolbar .foliage-tool", ".img-toolbar button", "#imgBatchBar button", "#paperussPrintSetupBar .paperuss-print-setup-btn", ".pf-toolbar button"]) {
    assert.ok(ghost[0].includes(sel), `ghost base must include ${sel}`);
  }
  assert.match(ghost[1], /border: 1px solid transparent !important;/);
  assert.match(ghost[1], /border-radius: 10px !important;/);
  assert.match(ghost[1], /background: transparent !important;/);
  assert.match(ghost[1], /color: var\(--fg-secondary, #475569\) !important;/);
  assert.match(ghost[1], /font-family: var\(--tb-font\) !important;/);
  assert.match(ghost[1], /font-size: 13px !important;/);
  assert.match(ghost[1], /font-weight: 500 !important;/);
  assert.match(ghost[1], /transition: var\(--tb-transition\) !important;/);
});

test("P94 gives the Canopy ribbon, Foliage and floating docks their light states", () => {
  const b = block();
  assert.match(b, /body #canopyWebRibbon \{[^}]*background: var\(--ed-sheet, var\(--paper-bg, var\(--surface, #ffffff\)\)\) !important;/);
  assert.match(b, /body #canopyWebRibbon \.cw-segment button\.active,[\s\S]*?\{[^}]*background: var\(--tb-accent-soft\) !important;[^}]*color: var\(--tb-accent-ink, var\(--accent, #517153\)\) !important;[^}]*box-shadow: none !important;/);
  assert.match(b, /body #foliageToolbar \.foliage-tool\.active,[^}]*\{[^}]*background: var\(--tb-accent-soft\) !important;[^}]*color: var\(--tb-accent-ink, var\(--accent, #517153\)\) !important;/);
  assert.match(b, /body #imgToolbar\.img-toolbar,\s*html\[data-theme\] body #foliageImageToolbar\.img-toolbar \{\s*padding: 4px 10px !important;/);
  assert.match(b, /body #imgBatchBar\.img-batch-bar \{[^}]*border-radius: 0 0 14px 14px !important;[^}]*background: var\(--surface, #ffffff\) !important;[^}]*box-shadow: var\(--tb-dock-shadow\) !important;/);
  assert.match(b, /body #tblTools\.tbl-tools button \{[^}]*width: 34px !important;[^}]*height: 34px !important;[^}]*border: 1px solid transparent !important;[^}]*border-radius: 10px !important;[^}]*background: transparent !important;/);
  assert.match(b, /body #paperussPrintSetupBar \.paperuss-print-setup-btn \{\s*height: 34px !important;\s*padding: 0 9px !important;\s*gap: 5px !important;/);
  assert.match(b, /body #paperussPrintSetupBar \.paperuss-print-setup-btn\.is-open,[\s\S]*?\{[^}]*background: var\(--tb-accent-soft\) !important;[^}]*color: var\(--tb-accent-ink, var\(--accent, #517153\)\) !important;/);
});

test("P94 keeps quiet hairlines, honors reduced motion and stays clear of modals, gradients and doubled ids", () => {
  const b = block();
  const sep = rule(b, "body #canopyWebRibbon \\.cw-sep,[\\s\\S]*?body #tblTools\\.tbl-tools \\.tbl-sep");
  assert.match(sep[1], /width: 1px !important;[\s\S]*height: 16px !important;[\s\S]*margin: 0 5px !important;[\s\S]*background: var\(--tb-line-soft\) !important;/);
  assert.match(b, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?transition: none !important;[\s\S]*?animation: none !important;/);
  assert.doesNotMatch(b, /max-width:\s*640px/);
  assert.doesNotMatch(b, /\.modal\b/);
  assert.doesNotMatch(b, /\.toast\b/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /gradient\(/);
  assert.doesNotMatch(b, /#[\w-]+#[\w-]+/);
});
