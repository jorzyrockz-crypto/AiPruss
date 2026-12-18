const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P96 - Zen theme token palettes: every theme has one complete palette for
// light mode and one for dark mode, with distinct surfaces and accents.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");
const THEMES = ["default", "sakura", "cyberpunk", "hearth", "abyss", "papyrus", "redwood", "obsidian"];
const REQUIRED = [
  "--bg", "--canvas", "--canvas-bg", "--paper-bg", "--surface", "--card", "--overlay",
  "--header-bg", "--sidebar-bg", "--fg", "--fg-secondary", "--fg-muted", "--border",
  "--subtle", "--hover", "--accent", "--accent-emphasis", "--accent-soft", "--accent-ring",
  "--code-bg", "--paperuss-chrome", "--floating-surface", "--zen-paper", "--zen-desk",
  "--zen-fg", "--zen-h", "--zen-accent", "--zen-quote-bg", "--zen-code-bg", "--zen-code-fg",
  "--zen-hud-bg", "--zen-hud-fg", "--zen-hud-border"
];

function block() {
  const at = CSS.indexOf("/* P96 - ZEN THEME TOKEN PALETTES");
  assert.ok(at > 0, "missing the P96 block");
  const end = CSS.indexOf("\n/* P", at + 10);
  return end > 0 ? CSS.slice(at, end) : CSS.slice(at);
}

function declarations(marker) {
  const b = block();
  const at = b.indexOf(marker);
  assert.ok(at >= 0, `missing P96 rule: ${marker}`);
  const open = b.indexOf("{", at);
  const close = b.indexOf("}", open);
  const out = {};
  for (const line of b.slice(open + 1, close).split("\n")) {
    const m = line.match(/^\s*(--[\w-]+):\s*([^;]+);/);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

function resolveVars(tokens) {
  const out = { ...tokens };
  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const [key, value] of Object.entries(out)) {
      const m = value.match(/^var\((--[\w-]+)\)(\s*!important)?$/);
      if (!m || !out[m[1]]) continue;
      const next = out[m[1]].replace(/\s*!important$/, "") + (m[2] ? " !important" : "");
      if (next !== value) {
        out[key] = next;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return out;
}

function palette(theme, mode) {
  return resolveVars({
    ...declarations("html[data-theme] body[data-workspace-theme],"),
    ...declarations(`html[data-theme="${mode}"] body[data-workspace-theme],`),
    ...declarations(`html[data-theme="${mode}"] body[data-workspace-theme="${theme}"]`)
  });
}

test("P96 gives every Zen theme a complete light and dark palette", () => {
  for (const mode of ["light", "dark"]) {
    for (const theme of THEMES) {
      const p = palette(theme, mode);
      for (const token of REQUIRED) {
        assert.ok(p[token], `${theme} ${mode} must set ${token}`);
        assert.doesNotMatch(p[token], /var\(/, `${theme} ${mode} ${token} must resolve to a colour`);
        assert.match(p[token], /!important$/, `${theme} ${mode} ${token} must win cleanly`);
      }
    }
  }
  const b = block();
  for (const theme of THEMES) {
    assert.ok(b.includes(`html[data-theme="light"] body.paperuss-zen-mode[data-zen-theme="${theme}"]`), `missing light Zen mode selector for ${theme}`);
    assert.ok(b.includes(`html[data-theme="dark"] body.paperuss-zen-mode[data-zen-theme="${theme}"]`), `missing dark Zen mode selector for ${theme}`);
  }
});

test("P96 light and dark palettes keep different theme colours apart", () => {
  for (const mode of ["light", "dark"]) {
    for (const token of ["--accent", "--accent-emphasis", "--bg", "--surface", "--card", "--overlay", "--header-bg", "--sidebar-bg", "--zen-paper", "--zen-desk", "--zen-accent", "--zen-h"]) {
      const values = THEMES.map((t) => palette(t, mode)[token]);
      assert.equal(new Set(values).size, values.length, `${mode} ${token} values must be unique per theme: ${values.join(", ")}`);
    }
  }
});

test("P96 keeps light mode light and dark mode dark in every atmosphere", () => {
  for (const theme of THEMES) {
    const light = palette(theme, "light");
    const dark = palette(theme, "dark");
    for (const token of ["--bg", "--surface", "--zen-paper", "--zen-desk"]) {
      const lum = (hex) => {
        const m = hex.match(/#([0-9a-f]{6})/i);
        assert.ok(m, `expected a hex colour for ${theme} ${token}, got ${hex}`);
        const c = m[1].match(/../g).map((x) => parseInt(x, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      };
      assert.ok(lum(light[token]) > 0.5, `${theme} light ${token} must be light: ${light[token]}`);
      assert.ok(lum(dark[token]) < 0.1, `${theme} dark ${token} must be dark: ${dark[token]}`);
    }
  }
  assert.equal(palette("sakura", "dark")["--zen-paper"], "#1D1420 !important");
  assert.equal(palette("papyrus", "dark")["--zen-paper"], "#211A12 !important");
  assert.equal(palette("hearth", "light")["--zen-paper"], "#FFFDF9 !important");
  assert.equal(palette("abyss", "light")["--zen-paper"], "#F6FCFD !important");
});

test("P96 applies the palette to work surfaces, code, Zen HUD and theme picks", () => {
  const b = block();
  assert.match(b, /html\[data-theme\] body\[data-workspace-theme\] :is\(#appHeader, #header\),\s*html\[data-theme\] body\.paperuss-zen-mode\[data-zen-theme\] :is\(#appHeader, #header\) \{\s*background: var\(--header-bg\) !important;/);
  assert.match(b, /:is\(#editor, #editorContent, \.editor-content, #editorScrollContainer, \.editor-scroll-container, #deskBackdropArea, \.desk-backdrop-area, #pagesContainer, \.pages-container\)[\s\S]{0,220}background: var\(--zen-desk\) !important;/);
  assert.match(b, /:is\(#noteBody, \.note-editor, \.print-page-card, \.page-content-slot, \.page-sheet, \.paperuss-print-sheet, \.canopy-page-card\)[\s\S]{0,360}background: var\(--zen-paper\) !important;/);
  assert.match(b, /background: var\(--zen-code-bg\) !important;\s*color: var\(--zen-code-fg\) !important;/);
  assert.match(b, /body\.paperuss-zen-mode\[data-zen-theme\] \.zen-hud-icon \{\s*color: var\(--accent-emphasis\) !important;/);
  assert.match(b, /body\.paperuss-zen-mode\[data-zen-theme\] \.zen-hud-words \{\s*background: color-mix\(in srgb, var\(--zen-accent\) 14%, transparent\) !important;\s*color: var\(--zen-hud-fg\) !important;/);
  assert.match(b, /#paperussZenControlsOverlay \[data-zen-theme-pick\]\.btn-primary \{\s*color: var\(--accent-emphasis\) !important;\s*border-color: var\(--accent\) !important;/);
});

test("P96 drops the legacy washi, forest and twilight themes", () => {
  const b = block();
  for (const theme of ["washi", "forest", "twilight"]) {
    assert.ok(!b.includes(`data-workspace-theme="${theme}"`), `P96 must not style legacy workspace theme ${theme}`);
    assert.ok(!b.includes(`data-zen-theme="${theme}"`), `P96 must not style legacy Zen theme ${theme}`);
  }
  assert.equal((b.match(/html\[data-theme="light"\] body\[data-workspace-theme=/g) || []).length, 8, "P96 must emit 8 light palettes");
  assert.equal((b.match(/html\[data-theme="dark"\] body\[data-workspace-theme=/g) || []).length, 8, "P96 must emit 8 dark palettes");
});

test("P96 stays out of modals, toasts, transitions, gradients and doubled ids", () => {
  const b = block();
  assert.doesNotMatch(b, /\.modal\b/);
  assert.doesNotMatch(b, /\.toast\b/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /gradient\(/);
  assert.doesNotMatch(b, /#[\w-]+#[\w-]+/);
  assert.doesNotMatch(b, /max-width:\s*640px/);
});
