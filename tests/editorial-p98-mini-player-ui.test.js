const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P98 - the minimised Zen audio player is a compact media card: accent art
// tile, clear title, dark circular play/pause with accent glow, ringed expand
// control and quiet close. updateUI keeps the title and play/pause icon synced.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");
const JS = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

function block() {
  const at = CSS.indexOf("/* P98 - ZEN MINI PLAYER REFRESH");
  assert.ok(at > 0, "missing the P98 block");
  const end = CSS.indexOf("\n/* ", at + 10);
  return end > 0 ? CSS.slice(at, end) : CSS.slice(at);
}

test("P98 styles the mini player as a compact media pill that hugs its content", () => {
  const b = block();
  assert.match(b, /body \.paperuss-mini-player \{[^}]*width: fit-content !important;[^}]*max-width: min\(410px, calc\(100vw - 24px\)\) !important;[^}]*height: 60px !important;[^}]*border-radius: 18px !important;[^}]*background: var\(--surface, #ffffff\) !important;/);
  assert.match(b, /body \.paperuss-mini-player \.paperuss-mini-art \{[^}]*width: 38px !important;[^}]*height: 38px !important;[^}]*background: color-mix\(in srgb, var\(--zen-accent, var\(--accent, #be123c\)\) 13%, var\(--surface, #ffffff\)\) !important;/);
  assert.match(b, /body \.paperuss-mini-player \.paperuss-mini-player-title \{[^}]*flex: 0 1 auto !important;[^}]*max-width: clamp\(120px, 22vw, 175px\) !important;[^}]*text-overflow: ellipsis !important;[^}]*font-size: 14px !important;/);
});

test("P98 gives play/pause a dark circle and the expand control a clean ring", () => {
  const b = block();
  assert.match(b, /body \.paperuss-mini-player \.paperuss-mini-btn\[data-mp="play"\] \{[^}]*width: 38px !important;[^}]*height: 38px !important;[^}]*background: var\(--fg, #0f172a\) !important;[^}]*color: var\(--surface, #ffffff\) !important;[^}]*box-shadow: 0 10px 20px -5px color-mix\(in srgb, var\(--zen-accent/);
  assert.match(b, /body \.paperuss-mini-player \.paperuss-mini-btn\[data-mp="expand"\] \{[^}]*width: 32px !important;[^}]*height: 32px !important;[^}]*border-color: color-mix\(in srgb, var\(--border, #cbd5e1\) 86%, transparent\) !important;/);
  assert.match(b, /body \.paperuss-mini-player \.paperuss-mini-btn\[data-mp="close"\] \{[^}]*color: var\(--fg-muted, #64748b\) !important;/);
});

test("P98 keeps the phone scale, focus ring and reduced motion", () => {
  const b = block();
  assert.match(b, /@media \(max-width: 480px\) \{[\s\S]*?height: 54px !important;[\s\S]*?width: 34px !important;[\s\S]*?gap: 1px !important;[\s\S]*?width: 34px !important;/);
  assert.match(b, /body \.paperuss-mini-player \.paperuss-mini-btn:focus-visible \{[^}]*outline: none !important;[^}]*box-shadow: 0 0 0 3px/);
  assert.match(b, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?transition: none !important;[\s\S]*?animation: none !important;/);
  assert.doesNotMatch(b, /max-width:\s*640px/);
  assert.doesNotMatch(b, /transition:\s*all/);
  assert.doesNotMatch(b, /gradient\(/);
  assert.doesNotMatch(b, /\.modal\b/);
  assert.doesNotMatch(b, /\.toast\b/);
});

test("P98 markup groups the controls, labels the buttons and syncs from updateUI", () => {
  assert.match(JS, /<span class="paperuss-mini-art" aria-hidden="true"><i data-lucide="music"><\/i><\/span>/);
  assert.match(JS, /class="paperuss-mini-player-controls" role="group" aria-label="Audio player controls"/);
  assert.match(JS, /data-mp="prev" aria-label="Previous" title="Previous"/);
  assert.match(JS, /data-mp="play" aria-label="Play \/ Pause" title="Play \/ Pause"/);
  assert.match(JS, /data-mp="close" aria-label="Close" title="Close"><i data-lucide="x"><\/i><\/button><\/span>/);
  assert.match(JS, /mp\.classList\.add\("show"\); window\.paperussZenPlaylist\?\.updateUI\?\.\(\);/);
  assert.match(JS, /const miniIcon = this\.isPlaying \? "pause" : "play";/);
  assert.match(JS, /miniPlay\.classList\.toggle\("is-playing", !!this\.isPlaying\);/);
});
