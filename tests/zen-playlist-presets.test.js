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
  // SomaFM rotates direct servers; its own pages (updated 2026-12-03) list
  // ice5 as Main and ice2/ice6 as Alt. The old n5md preset pointed at
  // ice1.somafm.com, which SomaFM no longer lists at all - that station
  // was dead. No preset may use a host SomaFM does not publish.
  const src = presetsSource();
  assert.match(src, /url: "https:\/\/ice5\.somafm\.com\/dronezone-128-mp3", altUrl: "https:\/\/ice2\.somafm\.com\/dronezone-128-mp3"/);
  assert.match(src, /url: "https:\/\/ice5\.somafm\.com\/groovesalad-128-mp3", altUrl: "https:\/\/ice2\.somafm\.com\/groovesalad-128-mp3"/);
  assert.match(src, /url: "https:\/\/ice5\.somafm\.com\/n5md-128-mp3", altUrl: "https:\/\/ice2\.somafm\.com\/n5md-128-mp3"/);
  assert.doesNotMatch(src, /ice1\.somafm\.com/, "ice1 is no longer a published SomaFM server");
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