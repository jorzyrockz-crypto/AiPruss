const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// First-install defaults: a fresh profile starts in the light theme, the
// Sanctuary ambient effects stay off until the writer switches them on, and
// the minimized audio player keeps a visible surface. Every default here is
// a fallback only - an explicit saved choice always wins.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");

// ------------------------------------------------------------------ theme ---
test("a fresh install boots into the light theme, never the OS dark preference", () => {
  assert.match(EDITOR, /const savedTheme=localStorage\.getItem\(THEME_KEY\)\|\|"light";setTheme\(savedTheme\)/);
  assert.doesNotMatch(EDITOR, /localStorage\.getItem\(THEME_KEY\)\|\|\(window\.matchMedia/);
});

test("the theme picker shows light when nothing is saved", () => {
  assert.match(EDITOR, /if \(setThemeEl\) setThemeEl\.value = localStorage\.getItem\(THEME_KEY\) \|\| "light";/);
  assert.doesNotMatch(EDITOR, /setThemeEl\.value = localStorage\.getItem\(THEME_KEY\) \|\| "dark"/);
});

test("the app shell still starts on the light data-theme attribute", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "PapeRuss-v60.1.0-tablet-edition.html"), "utf8");
  assert.match(html, /<html lang="en" data-theme="light"/);
});

// ------------------------------------------------------- sanctuary effects ---
test("the living-canvas backdrop defaults to off", () => {
  assert.match(EDITOR, /effect: localStorage\.getItem\("paperuss_zen_canvas_fx"\) \|\| "off",/);
  assert.doesNotMatch(EDITOR, /paperuss_zen_canvas_fx"\) \|\| "rain"/);
});

test("the cursor trail defaults to off", () => {
  assert.match(EDITOR, /mode: localStorage\.getItem\("paperuss_zen_trail_mode"\) \|\| "off",/);
  assert.doesNotMatch(EDITOR, /paperuss_zen_trail_mode"\) \|\| "vivid"/);
});

test("the flying ButterflAI companion defaults to off unless explicitly enabled", () => {
  assert.match(EDITOR, /const v = localStorage\.getItem\("paperuss_zen_flying_butterflai"\); return v === "1" \|\| v === "true"; \} catch \(_\) \{ return false; \}/);
  assert.doesNotMatch(EDITOR, /return v !== "0" && v !== "false";/, "unset must no longer mean enabled");
});

test("explicit Sanctuary choices still win over the new defaults", () => {
  // saved values are read first in all three defaults, so a writer who picked
  // rain / vivid / flying keeps them across reloads
  assert.match(EDITOR, /localStorage\.getItem\("paperuss_zen_canvas_fx"\) \|\| "off"/);
  assert.match(EDITOR, /localStorage\.getItem\("paperuss_zen_trail_mode"\) \|\| "off"/);
  assert.match(EDITOR, /localStorage\.getItem\("paperuss_zen_flying_butterflai"\)/);
  // and the Zen pills still write those keys through setEffect/setMode/setEnabled
  assert.match(EDITOR, /localStorage\.setItem\("paperuss_zen_canvas_fx", fx\)/);
  assert.match(EDITOR, /localStorage\.setItem\("paperuss_zen_trail_mode", m\)/);
  assert.match(EDITOR, /localStorage\.setItem\("paperuss_zen_flying_butterflai", this\.enabled \? "1" : "0"\)/);
});

// ------------------------------------------------------------- mini player ---
test("the minimized audio player keeps a visible surface", () => {
  // the old override stripped background/border/shadow -> nearly invisible
  assert.doesNotMatch(CSS, /\.paperuss-mini-player\{background:transparent!important;border:0!important;box-shadow:none!important/);
  // the designed pill is intact: surface, border, shadow ...
  assert.match(CSS, /\.paperuss-mini-player \{[\s\S]{0,420}?background: color-mix/);
  assert.match(CSS, /\.paperuss-mini-player \{[\s\S]{0,420}?border: 1px solid/);
  assert.match(CSS, /\.paperuss-mini-player \{[\s\S]{0,420}?box-shadow/);
  // ... .show still reveals it, and the replacement keeps full opacity
  assert.match(CSS, /\.paperuss-mini-player\.show \{\s*display: inline-flex/);
  assert.match(CSS, /\.paperuss-mini-player\{opacity:1;transition:opacity \.18s ease\}/);
});

test("the minimize control still exists on the Zen audio player", () => {
  assert.match(EDITOR, /id = "zenAudioMinimizeBtn"/);
  assert.match(EDITOR, /title = "Minimize to Mini Player"/);
  assert.match(EDITOR, /mp\.classList\.add\("show"\)/);
});