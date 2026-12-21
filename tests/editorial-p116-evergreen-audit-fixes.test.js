const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P116 - Evergreen Study audit fixes.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "latin1");
const JS = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "latin1");
const DESIGN = fs.readFileSync(path.join(__dirname, "..", "DESIGN.md"), "utf8");
const script = fs.readFileSync(path.join(__dirname, "..", "scripts", "patch-p116-evergreen-audit-fixes.js"), "utf8");

function p116Block() {
  const at = CSS.indexOf("/* P116 - EVERGREEN STUDY AUDIT FIXES");
  assert.ok(at > 0, "missing the P116 block");
  const end = CSS.indexOf("/* END P116 */", at);
  assert.ok(end > at, "missing the P116 end marker");
  return CSS.slice(at, end);
}

test("P116 CSS comes after P115 and keeps the legacy rules", () => {
  const at = CSS.indexOf("/* P116 - EVERGREEN STUDY AUDIT FIXES");
  assert.ok(at > CSS.indexOf("/* P115 - HOME MUSIC PILL SIDE PADDING"), "P116 must come after P115");
  assert.ok(at > CSS.indexOf("/* P103 - WORKSPACE TOOLBAR CONTRAST"), "P116 must come after P103");
  assert.ok(CSS.includes("/* P88 -"), "P88 block must remain");
});

test("P116 makes the editor toolbar flat paper and token coloured", () => {
  const block = p116Block();
  assert.match(block, /html\[data-theme\] body #editor #formatBar,\s*html\[data-theme\] body #editor \.editor-toolbar \{/);
  assert.match(block, /background: var\(--ed-paper, var\(--canvas, #f8fafc\)\) !important;/);
  assert.match(block, /border-radius: 0 !important;/);
  assert.match(block, /box-shadow: none !important;/);
  assert.match(block, /border-bottom: 1px solid var\(--ed-line, var\(--border, #e2e8f0\)\) !important;/);
  assert.match(block, /html\[data-theme="dark"\] body #editor #formatBar,\s*html\[data-theme="dark"\] body #editor \.editor-toolbar \{\s*background: var\(--ed-paper, var\(--canvas, #101813\)\) !important;/);
  assert.match(block, /color-mix\(in srgb, var\(--fg, #f0f4f1\) 76%, transparent\) !important;/);
  assert.match(block, /flex-wrap: nowrap !important;/);
  assert.match(block, /gap: 1px !important;/);
});

test("P116 removes section shadows and sets the paper sheet ring and shadow", () => {
  const block = p116Block();
  assert.match(block, /html\[data-theme\] body \.sidebar,\s*html\[data-theme\] body #sidebar,[\s\S]*?box-shadow: none !important;/);
  assert.match(block, /#editor #pagesContainer \.print-page-card/);
  assert.match(block, /border-radius: 6px !important;/);
  assert.match(block, /0 1px 3px rgba\(35, 47, 36, 0\.05\), 0 12px 32px rgba\(35, 47, 36, 0\.09\), 0 0 0 1px var\(--border, #e2e8f0\) !important;/);
  assert.match(block, /html\[data-theme="dark"\] body #editor #pagesContainer \.print-page-card/);
  assert.match(block, /0 2px 6px rgba\(0, 0, 0, 0\.45\), 0 16px 40px rgba\(0, 0, 0, 0\.60\), 0 0 0 1px var\(--border, #23352b\) !important;/);
});

test("P116 fixes Home token drift and play shadow", () => {
  const block = p116Block();
  assert.match(block, /\.ap-dash-continue \{\s*border-radius: 9px !important;/);
  assert.match(block, /\.ap-dash-action-icon, \.ap-dash-note-icon, \.ap-dash-music-art\) \{\s*color: var\(--accent, #517153\) !important;/);
  assert.match(block, /\.ap-dash-player-controls \.ap-dash-play \{[\s\S]*?box-shadow: none !important;/);
});

test("P116 sets 13px labels and 34-44px controls", () => {
  const block = p116Block();
  assert.match(block, /span\.notif-badge \{[\s\S]*?font-size: 13px !important;/);
  assert.match(block, /html\[data-theme\] body \.phone-tab \{\s*font-size: 13px !important;\s*font-weight: 600 !important;/);
  assert.match(block, /\.sidebar-rail-toggle \{[\s\S]*?width: 34px !important;[\s\S]*?height: 34px !important;/);
  assert.match(block, /@media \(max-width: 640px\), \(hover: none\), \(pointer: coarse\) \{[\s\S]*?\.ap-dash-player-controls \.ap-dash-play \{\s*width: 44px !important;\s*height: 44px !important;/);
  assert.match(block, /@media \(max-width: 640px\) \{[\s\S]*?\.ap-dash-music-card:hover \{\s*transform: none !important;/);
  assert.match(block, /@media \(max-width: 430px\) \{\s*html\[data-theme\] body #apWorkspaceDashboard\.ap-dashboard \.ap-dash-player-controls button:first-child \{\s*display: none !important;/);
  assert.match(block, /\.ap-dash-player-controls button \{\s*width: 40px !important;\s*height: 40px !important;/);
  assert.match(block, /\.ap-dash-music-open,\s*html\[data-theme\] body #apWorkspaceDashboard\.ap-dashboard \.ap-dash-music-hide \{\s*width: 40px !important;\s*height: 40px !important;/);
  assert.match(block, /\.ap-dash-guide-dot \{[\s\S]*?width: 40px !important;[\s\S]*?height: 40px !important;/);
  assert.match(block, /\.ap-dash-patch-open \{\s*min-height: 40px !important;/);
});

test("P116 replaces the music pill glyphs with Lucide line icons", () => {
  const at = JS.indexOf("ap-dash-music-art");
  assert.ok(at > 0, "missing the music art markup");
  const musicMarkup = JS.slice(at, JS.indexOf("ap-dash-update-card", at));
  for (const icon of ["music", "skip-back", "skip-forward", "arrow-up-right", "x"]) {
    assert.ok(musicMarkup.includes(`data-lucide="${icon}"`), `missing Lucide ${icon} icon`);
  }
  assert.ok(musicMarkup.includes('data-lucide="${musicPlaying?"pause":"play"}"'), "missing Lucide play/pause icon");
  assert.ok(musicMarkup.includes('data-music-icon="${musicPlaying?"pause":"play"}"'), "missing play icon state marker");
  for (const glyph of ["\\u266b", "\\u23ee", "\\u23ed", "\\u2197", "\\u00d7", "\\u25b6", "\\u275a"]) {
    assert.ok(!musicMarkup.includes(glyph), `music markup still contains ${glyph}`);
  }
  assert.match(JS, /if\(play\)\{const ps=p\?\.isPlaying\?"pause":"play";if\(play\.dataset\.musicIcon!==ps\)\{play\.innerHTML='<i data-lucide="'\+ps\+'" aria-hidden="true"><\/i>';play\.dataset\.musicIcon=ps;if\(typeof refreshIcons==="function"\)refreshIcons\(\)\}/);
});

test("P116 patch script is self-rewriting and DESIGN.md records the resolved rules", () => {
  assert.match(script, /P116 CSS rewritten|P116 CSS appended/);
  assert.match(script, /existing block|P116 start marker/);
  assert.match(DESIGN, /document title masthead field keeps Georgia/);
  assert.match(DESIGN, /music pill title uses Inter 13px/);
  assert.match(DESIGN, /13px label with weight 600/);
  assert.match(DESIGN, /Lucide/);
  assert.match(DESIGN, /Editor format toolbar: one full-width flat paper row/);
});
