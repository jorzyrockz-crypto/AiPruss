const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P95 - toolbar dropdown polish: one light, readable panel for every editor
// toolbar dropdown in every theme, an explicit open tint on the font size
// trigger, and one docked bottom sheet for every dropdown on phones.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");
const ADAPTER = fs.readFileSync(path.join(ROOT, "assets", "doc-surface-adapter.js"), "latin1");

function block() {
  const at = CSS.indexOf("/* P95 - TOOLBAR DROPDOWN POLISH");
  assert.ok(at > 0, "missing the P95 block");
  const end = CSS.indexOf("\n/* ", at + 10);
  return end > 0 ? CSS.slice(at, end) : CSS.slice(at);
}

test("P95 gives every portaled toolbar dropdown one light surface and ink colour", () => {
  const b = block();
  assert.match(b, /--tb-plate-hover: color-mix\(in srgb, var\(--fg, #0f172a\) 8%, transparent\);/);
  assert.match(b, /--tb-accent-soft: color-mix\(in srgb, var\(--accent, #517153\) 12%, transparent\);/);
  for (const id of ["#paraStyleDropdown", "#fontStyleDropdown", "#szDropdown", "#hlDropdown", "#textEffectsDropdown", "#alignDropdown", "#lineSpacingDropdown", "#insertDropdown", "#listsDropdown", "#tableGridPicker", ".itb-dropdown-panel"]) {
    assert.ok(b.includes(`html[data-theme] body ${id}`), `panel group must include ${id}`);
  }
  assert.doesNotMatch(b, /formatMoreDropdown/);
  assert.match(b, /background: var\(--surface, #ffffff\) !important;\s*color: var\(--fg, #0f172a\) !important;/);
  assert.match(b, /border: 1px solid var\(--tb-line\) !important;\s*border-radius: 12px !important;\s*box-shadow: 0 1px 2px rgba\(0, 0, 0, \.05\), 0 10px 24px -8px rgba\(0, 0, 0, \.12\) !important;/);
});

test("P95 gives menu rows, sublines and labels one ghost voice", () => {
  const b = block();
  assert.match(b, /#paraStyleDropdown \.ps-opt,\s*[^}]*#listsDropdown \.tool-btn,\s*[^}]*\.itb-dropdown-panel \.itb-drop-opt \{[^}]*border-radius: 8px !important;[^}]*color: var\(--fg, #0f172a\) !important;[^}]*font-size: 13px !important;[^}]*font-weight: 500 !important;/);
  assert.match(b, /#paraStyleDropdown \.ps-sub,\s*[^}]*#lineSpacingDropdown \.ls-hint,\s*[^}]*\.itb-dropdown-panel \.itb-drop-hint \{[^}]*font-size: 13px !important;[^}]*color: var\(--fg-muted, #64748b\) !important;/);
  assert.match(b, /html\[data-theme\] body #listsDropdown \.toolbar-menu-shortcut \{\s*font-size: 13px !important;\s*color: var\(--fg-muted, #64748b\) !important;/);
  assert.match(b, /\.itb-dropdown-panel \.itb-drop-opt\.active \{\s*background: var\(--tb-accent-soft\) !important;\s*color: var\(--tb-accent-ink, var\(--accent, #517153\)\) !important;/);
  assert.match(b, /#paraStyleDropdown \.ps-opt\.active \.ps-sub,[\s\S]*?color: var\(--fg-secondary, #475569\) !important;/);
  assert.match(b, /#textColorDropdown \.color-picker-label,[\s\S]*?\.itb-dropdown-panel \.itb-drop-kbd \{\s*color: var\(--fg-secondary, #475569\) !important;/);
});

test("P95 tints the font size trigger on open and syncs aria-expanded in script", () => {
  const b = block();
  assert.match(b, /html\[data-theme\] body #editor #formatBar #szBtn\[aria-expanded="true"\] \{\s*background: var\(--tb-accent-soft\) !important;\s*color: var\(--tb-accent-ink, var\(--accent, #517153\)\) !important;/);
  assert.match(BUNDLE, /function toggleDropdown\(id\) \{[\s\S]{0,6000}?openTrigger\.setAttribute\("aria-expanded", "true"\)/);
  assert.match(BUNDLE, /function toggleDropdown\(id\) \{[\s\S]{0,3000}?trigger\.setAttribute\("aria-expanded", "false"\)/);
  assert.match(BUNDLE, /function closeAllDropdowns\(\) \{[\s\S]{0,8000}?trigger\.setAttribute\("aria-expanded", "false"\)/);
  assert.match(BUNDLE, /function openVisualLayoutDrop\(id,trigger\)\s*\{[\s\S]{0,3000}?setAttribute\("aria-expanded","true"\)/);
  assert.match(BUNDLE, /triggerEl\?\.setAttribute\("aria-expanded", "true"\)/);
  assert.match(ADAPTER, /const closedTriggers = \{[^}]*paraStyleDropdown: "paraStyleBtn"[^}]*\}[\s\S]{0,900}?trigger\.setAttribute\("aria-expanded", "false"\)/);
});

test("P95 docks every toolbar dropdown as one bottom sheet on phones", () => {
  const b = block();
  const phone = b.slice(b.indexOf("@media (max-width: 640px)"));
  assert.match(phone, /html\[data-theme\] body #textEffectsDropdown/);
  assert.match(phone, /html\[data-theme\] body #tableGridPicker/);
  assert.match(phone, /html\[data-theme\] body #szDropdown/);
  assert.match(phone, /html\[data-theme\] body #fontStyleDropdown/);
  assert.match(phone, /html\[data-theme\] body #textColorDropdown/);
  assert.match(phone, /position: fixed !important;\s*left: 8px !important;\s*right: 8px !important;\s*top: auto !important;\s*bottom: calc\(8px \+ env\(safe-area-inset-bottom, 0px\)\) !important;/);
  assert.match(phone, /border-radius: 18px !important;\s*padding: 12px 14px calc\(14px \+ env\(safe-area-inset-bottom, 0px\)\) !important;/);
  assert.match(phone, /#tableGridPicker \.tgp-grid \{\s*grid-template-columns: repeat\(6, 30px\) !important;/);
  assert.match(phone, /html\[data-theme\] body #insertDropdown \{\s*flex-wrap: nowrap !important;/);
});

test("P95 honors reduced motion and stays out of modals, gradients, transitions and doubled ids", () => {
  const b = block();
  assert.match(b, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?transition: none !important;[\s\S]*?animation: none !important;/);
  assert.doesNotMatch(b, /\.modal\b/);
  assert.doesNotMatch(b, /\.toast\b/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /gradient\(/);
  assert.doesNotMatch(b, /#[\w-]+#[\w-]+/);
});
