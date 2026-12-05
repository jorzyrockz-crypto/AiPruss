const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// Zen Mode sunset - entry points retired, engine and workspace surfaces stay.
//
// The Zen Sanctuary overlay had five redundant doors (header feather button,
// the "Zen · Sanctuary" layout-segment button, the palette mode_zen command,
// the modal's "Enter Zen Mode" button, and the Alt+4 shortcut). Its features
// are already exposed in the normal workspace: #footerFocusBtn drives full
// canvas focus through the real engine (paperussZenMode.toggle via
// toggleCanvasFocus), and the #footerZenBtn "Zen Controls & Ambience" modal
// exposes themes, the audio player, sanctuary ambience, timer and word goal.
// This suite pins the removal and the survivors. Engine code, the playlist,
// storage keys and the Esc exit door are never touched by a sunset.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const CITATIONS = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function chromeBody() {
  const at = EDITOR.indexOf("function syncEditorLayoutChrome");
  assert.ok(at > 0, "syncEditorLayoutChrome must exist");
  return EDITOR.slice(at, EDITOR.indexOf("function ", at + 10));
}

// ------------------------------------------------- phase 1: doors are gone ---

test("the header Zen door is gone, utility cluster keeps its other tools", () => {
  assert.ok(!EDITOR.includes("zenToggleBtn"), "no code may still reference the header Zen button");
  assert.ok(!EDITOR.includes("Labyrinth Focus Mode"), "its header title is gone with it");
  // the neighbours in the header utility cluster survive untouched
  assert.match(EDITOR, /id="themeToggle"/);
  assert.match(EDITOR, /id="notifBellBtn"/);
});

test("the footer layout-segment Zen door is gone and the sync no longer reaches for it", () => {
  assert.ok(!EDITOR.includes("layoutZenBtn"), "no code may still reference the segment Zen button");
  const body = chromeBody();
  assert.ok(!body.includes("zenBtn"), "syncEditorLayoutChrome must not reference the removed button");
  // the real representations keep their buttons and their zen-aware active states
  assert.match(EDITOR, /class="layout-toggle-btn active" id="layoutPrintBtn"/);
  assert.match(EDITOR, /id="layoutFoliageBtn"/);
  assert.match(body, /foliageBtn\.classList\.toggle\("active", isFoliage && !isZenMode\)/);
  assert.match(body, /herbariumBtn\.classList\.toggle\("active", isHerbarium && !isZenMode\)/);
  assert.match(EDITOR, /paperussEnsureHerbariumLayoutButton\(\)/);
});

test("the palette Zen command is gone while full-canvas focus stays", () => {
  assert.ok(!EDITOR.includes("mode_zen"), "the palette must not offer Toggle Zen Sanctuary");
  assert.ok(!EDITOR.includes("Toggle Zen Sanctuary"), "its title is gone with it");
  // the focus command that replaces it as the palette door is untouched
  assert.match(EDITOR, /id: "tab_focus", title: "Toggle Full-Canvas Focus \(100% Width\)"/);
});

test("the modal's Enter/Exit Zen Mode door is gone and the chain starts at audio", () => {
  assert.ok(!EDITOR.includes('data-zen-act="toggle-zen"'), "the modal button is gone");
  assert.ok(!EDITOR.includes("Enter Zen Mode"), "its enter label is gone");
  assert.ok(!EDITOR.includes("Exit Zen Mode"), "its exit label is gone");
  assert.ok(!/\binZen\b/.test(EDITOR), "the inZen label state is gone with it");
  assert.match(EDITOR, /if \(act === "audio"\) \{ close\(\); openZenSubMenu\("zenAudioSubMenu"\); \}/);
  // the modal itself stays, with honest copy for what it still exposes
  assert.match(EDITOR, /Theme, ambient audio, focus timer\.<\/p>/);
  assert.ok(!EDITOR.includes("full Zen mode"), "the subtitle no longer promises full Zen mode");
});

test("Alt+4 is gone and the only surviving zen call site is the Esc exit", () => {
  const calls = EDITOR.split('openPaperussRepresentation("zen")').length - 1;
  assert.equal(calls, 1, "exactly one openPaperussRepresentation(\"zen\") call may remain");
  const at = EDITOR.indexOf('openPaperussRepresentation("zen")');
  assert.match(EDITOR.slice(Math.max(0, at - 300), at), /e\.key === "Escape"/, "the survivor is the Esc exit door");
  assert.ok(!EDITOR.includes("// Alt + 2/3/4 mode switching"), "the shortcut comment was updated");
  assert.match(EDITOR, /if \(e\.key === "3"\) \{/);
  // the shortcuts help no longer documents the dead binding, and keeps the live one
  assert.ok(!EDITOR.includes('row("Zen Sanctuary", "Alt+4")'), "the help row for Alt+4 is gone");
  assert.match(EDITOR, /row\("Toggle Full-Canvas Focus", "Alt\+Z"\)/);
});

// --------------------------------- phase 2: workspace surfaces stay open ---

test("the footer Zen Controls door and its modal survive", () => {
  assert.match(EDITOR, /id="footerZenBtn" type="button" title="Zen Controls &amp; Ambience"|id="footerZenBtn" type="button" title="Zen Controls & Ambience"/);
  assert.match(EDITOR, /footerZenBtn\.onclick = \(\) => \{/);
  assert.match(EDITOR, /paperussZenControlsOverlay/);
  assert.match(EDITOR, /Zen Controls &amp; Ambience<\/h3>/);
});

test("the ambience submenus stay reachable from the modal", () => {
  assert.match(EDITOR, /openZenSubMenu\("zenAudioSubMenu"\)/);
  assert.match(EDITOR, /openZenSubMenu\("zenSanctuarySubMenu"\)/);
  assert.match(EDITOR, /openZenSubMenu\("zenStyleSubMenu"\)/);
  assert.match(EDITOR, /document\.getElementById\("zenTimerBtn"\)\?\.click\(\)/);
  assert.match(EDITOR, /document\.getElementById\("zenGoalBtn"\)\?\.click\(\)/);
  // and their templates are still built
  for (const id of ["zenFocusSubMenu", "zenAudioSubMenu", "zenSanctuarySubMenu", "zenStyleSubMenu"]) {
    assert.ok(EDITOR.includes(`id="${id}"`), `missing submenu template: ${id}`);
  }
});

test("full-canvas focus keeps every engine door: footer button, palette, Alt+Z, Esc", () => {
  assert.match(EDITOR, /id="footerFocusBtn"/);
  assert.match(EDITOR, /footerFocusBtn\.onclick = \(\) => \{\s*\n\s*window\._paperussTabletEngine\?\.toggleCanvasFocus\?\.\(\);/);
  assert.match(EDITOR, /\(e\.altKey && \(e\.key === "z" \|\| e\.key === "Z"\)\)/);
  assert.match(EDITOR, /paperussZenMode\.toggle\(\);/);
  // Esc still exits, guarded on the zen body class
  assert.match(EDITOR, /e\.key === "Escape" && document\.body\.classList\.contains\("paperuss-zen-mode"\)/);
});

// --------------------------------------- phase 3: engine and data stay ---

test("the Zen focus engine itself is untouched", () => {
  assert.match(EDITOR, /const paperussZenMode = \{/);
  assert.match(EDITOR, /_applyToggle\(forceState\) \{/);
  assert.match(EDITOR, /body\.classList\.toggle\("paperuss-zen-mode", this\.active\)/);
  assert.match(EDITOR, /window\.paperussZenMode = paperussZenMode;/);
});

test("the playlist engine, its globals and its storage keys stay", () => {
  assert.match(EDITOR, /window\.paperussZenPlaylist = paperussZenPlaylist;/);
  assert.match(EDITOR, /window\.paperussZenAudio = paperussZenPlaylist; \/\/ Backwards-compatible alias/);
  assert.match(EDITOR, /localStorage\.getItem\("paperuss_zen_track_idx"/);
  assert.match(EDITOR, /localStorage\.setItem\("paperuss_zen_track_idx", String\(idx\)\)/);
  // playTrack keeps its lazy boot, so chat music intents never need the overlay
  const pt = EDITOR.indexOf("playTrack(track) {");
  assert.ok(pt > 0);
  assert.match(EDITOR.slice(pt, pt + 60), /this\.init\(\);/);
});

test("themes stay a global workspace feature, not a zen-mode one", () => {
  assert.match(EDITOR, /document\.body\.setAttribute\("data-zen-theme", themeName\)/);
  assert.match(EDITOR, /paperussZenAtmosphere\.setTheme/);
  // the modal's theme picker still delegates to the global swatches
  assert.match(EDITOR, /document\.querySelector\(`\[data-zen-theme-opt="\$\{t\}"\]`\)\?\.click\(\)/);
});

test("the mini player survives as the always-available audio surface", () => {
  assert.match(EDITOR, /const ensureMiniPlayer = \(\) => \{/);
  assert.match(EDITOR, /paperuss-mini-player/);
  assert.match(EDITOR, /mp\.classList\.add\("show"\)/);
});

// ------------------------------------------------ phase 4: no collateral ---

test("the chat music intent keeps its promise and its wording", () => {
  // the player keeps its name; behavior is pinned by ai-music-intent.test.js
  assert.ok(CITATIONS.includes("in the Zen Sanctuary player"), "music-intent reply wording is unchanged");
  assert.ok(CITATIONS.includes("MUSIC_STATION_KEYWORDS"), "the station keyword table is unchanged");
});

test("the HUD ergonomics submenu mapping stays for canvas-focus sessions", () => {
  assert.match(EDITOR, /focus: "zenFocusSubMenu"/);
});
