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
  assert.match(src, /id: "christmas-lounge", title: "Christmas Lounge", source: "SomaFM Christmas Lounge", type: "stream", url: "https:\/\/ice5\.somafm\.com\/christmas-128-mp3", thumbIcon: "tree-pine"/);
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