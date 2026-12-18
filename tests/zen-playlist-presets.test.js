const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// The Zen Sanctuary playlist ships built-in stream presets. The Christmas
// Lounge preset uses SomaFM's official direct MP3 link (verified against
// somafm.com/christmas/directstreamlinks.html on 2026-12-03). Because the
// player remembers the current track by ARRAY INDEX (paperuss_zen_track_idx),
// new presets must be appended after the existing ones so saved indices keep
// pointing at the same stations.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const LUCIDE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-1.js"), "utf8");

function presetsSource() {
  const start = EDITOR.indexOf("presets: [");
  assert.ok(start > 0, "the preset list must exist");
  const end = EDITOR.indexOf("customTracks:", start);
  assert.ok(end > start, "the preset list must terminate before customTracks");
  return EDITOR.slice(start, end);
}

test("the Christmas Lounge preset carries the official SomaFM stream", () => {
  const src = presetsSource();
  assert.match(src, /id: "christmas-lounge", title: "Christmas Lounge", source: "SomaFM Christmas Lounge", type: "stream", url: "https:\/\/ice5\.somafm\.com\/christmas-128-mp3", altUrl: "https:\/\/ice6\.somafm\.com\/christmas-128-mp3", thumbIcon: "tree-pine"/);
});

test("every SomaFM preset uses the official Main server with its official alternate", () => {
  // SomaFM rotates direct servers; its per-channel "Direct Stream Links"
  // pages (all re-checked 2026-12-04) list ice5 as Main and ice6 as Alt for
  // every channel. The old n5md preset pointed at ice1.somafm.com, which
  // SomaFM no longer lists at all - that station was dead. The ice2 alts
  // published on 2026-12-03 had already rotated away by 2026-12-04, which
  // turned every main-server stumble into a dead alternate and a skipped
  // station. No preset may use a host SomaFM does not publish.
  const src = presetsSource();
  assert.match(src, /url: "https:\/\/ice5\.somafm\.com\/dronezone-128-mp3", altUrl: "https:\/\/ice6\.somafm\.com\/dronezone-128-mp3"/);
  assert.match(src, /url: "https:\/\/ice5\.somafm\.com\/groovesalad-128-mp3", altUrl: "https:\/\/ice6\.somafm\.com\/groovesalad-128-mp3"/);
  assert.match(src, /url: "https:\/\/ice5\.somafm\.com\/n5md-128-mp3", altUrl: "https:\/\/ice6\.somafm\.com\/n5md-128-mp3"/);
  assert.doesNotMatch(src, /ice1\.somafm\.com/, "ice1 is no longer a published SomaFM server");
  assert.doesNotMatch(src, /ice2\.somafm\.com/, "ice2 alts rotated out of the published listings");
});

test("a failing stream retries its alternate endpoint once before skipping", () => {
  const start = EDITOR.indexOf('this.audioEl.addEventListener("error"');
  assert.ok(start > 0, "the stream error handler must exist");
  const end = EDITOR.indexOf("});", EDITOR.indexOf('toast("Stream temporarily unavailable', start));
  const body = EDITOR.slice(start, end);
  // the alternate is tried exactly once, then the station is skipped
  assert.match(body, /if \(track\.altUrl && this\._altRetryUrl !== track\.altUrl\) \{/);
  assert.match(body, /this\._altRetryUrl = track\.altUrl;/);
  assert.match(body, /el\.src = track\.altUrl;/);
  // the flag resets on success and on a new selection
  assert.match(EDITOR, /this\._consecutiveErrors = 0;\n          this\._altRetryUrl = null;\n          this\.isPlaying = true;/);
  assert.match(EDITOR, /this\._altRetryUrl = null;[\r\n]+        this\.audioEl\.src = track\.url;/);
});

test("the new preset is appended last so saved track indices stay valid", () => {
  const src = presetsSource();
  const christmas = src.indexOf('id: "christmas-lounge"');
  assert.ok(christmas > 0);
  for (const existing of ["lofi-stream", "classical-kusc", "drone-zone", "cozy-jazz", "rain-lofi", "n5md-ambient"]) {
    const at = src.indexOf(`id: "${existing}"`);
    assert.ok(at >= 0, `${existing} must still be a preset`);
    assert.ok(at < christmas, `${existing} must come before the appended christmas preset (index stability)`);
  }
});

test("the tree-pine icon exists in the bundled lucide build", () => {
  // the thumbnail renders through data-lucide; an unknown name would leave a blank slot
  assert.match(LUCIDE, /TreePine/);
  assert.match(LUCIDE, /lucide v1\./);
});

test("the playlist remembers its own volume and index, not preset order changes", () => {
  assert.match(EDITOR, /currentIndex: parseInt\(localStorage\.getItem\("paperuss_zen_track_idx"\) \|\| "0", 10\)/);
  assert.match(EDITOR, /customTracks: JSON\.parse\(localStorage\.getItem\("paperuss_zen_custom_playlist"\) \|\| "\[\]"\)/);
});
const DOCS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");

test("every preset carries a contrast-verified station accent color", () => {
  const src = presetsSource();
  const accents = src.match(/accent: "#[0-9a-f]{6}"/g) || [];
  assert.equal(accents.length, 7, "all seven presets must define an accent");
  // spot-check the moods: violet drone, rain-green groove, festive christmas
  assert.match(src, /thumbIcon: "sparkles", accent: "#8b5cf6"/);
  assert.match(src, /thumbIcon: "cloud-rain", accent: "#059669"/);
  assert.match(src, /thumbIcon: "tree-pine", accent: "#dc2626"/);
});

test("the station accent repaints both player surfaces and falls back to the theme", () => {
  const start = EDITOR.indexOf("applyStationAccent() {");
  assert.ok(start > 0, "applyStationAccent must exist");
  const body = EDITOR.slice(start, EDITOR.indexOf("updateUI()", start));
  assert.match(body, /setProperty\("--zen-accent", color\)/);
  assert.match(body, /removeProperty\("--zen-accent"\)/);
  assert.match(body, /document\.getElementById\("zenAudioSubMenu"\)/);
  assert.match(body, /document\.getElementById\("paperussMiniPlayer"\)/);
  // a completely failed station clears the accent so the theme shows through
  assert.match(body, /this\.playbackState !== "error"/);
  // updateUI is the single repaint point: selection, play/pause events,
  // error skips and init restore all funnel through it
  assert.match(EDITOR, /this\.applyStationAccent\(\);[\r\n]+      this\.renderPlaylistDOM\(\);/);
  // the mini-player art tile reads the same variable chain
  assert.match(EDITOR, /<span class="paperuss-mini-art" aria-hidden="true"><i data-lucide="music"><\/i><\/span>/);
  assert.match(DOCS, /\.paperuss-mini-player \.paperuss-mini-art \{[\s\S]{0,400}?color: var\(--zen-accent, var\(--accent, #be123c\)\) !important/);
});

test("custom tracks derive a deterministic accent from their URL", () => {
  const start = EDITOR.indexOf("accentForTrack(track) {");
  assert.ok(start > 0, "accentForTrack must exist");
  const body = EDITOR.slice(start, EDITOR.indexOf("applyStationAccent()", start));
  assert.match(body, /if \(track\.accent\) return track\.accent;/);
  assert.match(body, /h = \(h \* 31 \+ s\.charCodeAt\(i\)\) >>> 0;/);
  assert.match(body, /return "hsl\(" \+ \(h % 360\) \+ ", 62%, 46%\)";/);
});

test("the stylesheet paints the station accent on the modal and mini player", () => {
  assert.match(DOCS, /#zenAudioSubMenu \{[\r\n]+  border-top: 2px solid color-mix\(in srgb, var\(--zen-accent/);
  assert.match(DOCS, /\.paperuss-mini-player \.paperuss-mini-btn\[data-mp="play"\]/);
  assert.match(DOCS, /Per-station Zen player accents/);
});

test("only the playlist area scrolls inside the audio modal", () => {
  // the two playlist sections sit inside a dedicated scroll wrapper
  const open = EDITOR.indexOf('class="zen-playlist-scroll" id="zenPlaylistScroll"');
  assert.ok(open > 0, "the playlist scroll wrapper must exist");
  const presetAt = EDITOR.indexOf('id="zenPresetList"', open);
  const customAt = EDITOR.indexOf('id="zenCustomList"', open);
  const addAt = EDITOR.indexOf("<!-- Add Link or Media Hub -->", open);
  assert.ok(presetAt > open, "the preset list must be inside the wrapper");
  assert.ok(customAt > presetAt, "the custom list must be inside the wrapper");
  assert.ok(addAt > customAt, "the wrapper must close before the add-media row");
  // renderPlaylistDOM still fills the same two containers
  assert.match(EDITOR, /renderPlaylistDOM\(\) \{[\s\S]{0,140}getElementById\("zenPresetList"\)/);
  // the modal itself must not scroll in any displayed state - the .show
  // (normal workspace) rule re-enables it via higher specificity, so the
  // stylesheet overrides both the id rule and the id+class rule
  assert.match(DOCS, /#zenAudioSubMenu,\r?\n#zenAudioSubMenu\.show,\r?\n#zenAudioSubMenu\.open \{\r?\n  overflow: hidden !important;\r?\n  overflow-y: hidden !important;/);
  // the wrapper is the scroll surface: shrinkable flex child, own scrollbar,
  // no wheel chaining to the page, sections never squashed
  assert.match(DOCS, /#zenPlaylistScroll \{[\s\S]{0,320}flex: 1 1 auto;/);
  assert.match(DOCS, /#zenPlaylistScroll \{[\s\S]{0,320}min-height: 0;/);
  assert.match(DOCS, /#zenPlaylistScroll \{[\s\S]{0,320}overflow-y: auto;/);
  assert.match(DOCS, /#zenPlaylistScroll \{[\s\S]{0,320}overscroll-behavior: contain;/);
  assert.match(DOCS, /#zenPlaylistScroll \.zen-playlist-section \{\r?\n  flex-shrink: 0;/);
});
