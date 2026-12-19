const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P112 - backdrop performance and stability while editing.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

function canvasSlice() {
  const a = BUNDLE.indexOf("  const paperussZenCanvas = {");
  const b = BUNDLE.indexOf("  window.paperussZenCanvas = paperussZenCanvas;", a);
  assert.ok(a > 0 && b > a, "missing canvas object");
  return BUNDLE.slice(a, b);
}

test("P112 caches the canvas visibility check and invalidates it on real checks", () => {
  const src = canvasSlice();
  assert.match(src, /_isCanvasShown\(\) \{[\s\S]*?\(now - \(this\._shownAt \|\| 0\)\) < 1000\) return this\._shownCache;[\s\S]*?this\._shownCache = this\.canvas\.getClientRects\(\)\.length > 0;/);
  assert.match(src, /resumeIfNeeded\(\) \{\s*if \(!this\.canvas\) return;\s*this\._shownCache = null;/);
  assert.match(src, /_applyNow\(\) \{\s*this\._shownCache = null;/);
});

test("P112 filters editor mutations and coalesces observer bursts", () => {
  const src = canvasSlice();
  const watcher = src.slice(src.indexOf("_ensureWatcher() {"), src.indexOf("resumeIfNeeded() {"));
  assert.match(watcher, /resumeTimer = setTimeout\(\(\) => \{ resumeTimer = 0; this\.resumeIfNeeded\(\); \}, 140\);/);
  assert.match(watcher, /const editorRelevant = \(records\) => records\.some\(\(r\) => \{/);
  assert.match(watcher, /if \(t === editor \|\| t\.id === "editor"\) return true;/);
  assert.match(watcher, /if \(t\.classList\.contains\("editor-content"\)\) return true;/);
  assert.match(watcher, /return r\.attributeName === "data-canopy-web-mode";/);
  assert.match(watcher, /new MutationObserver\(\(records\) => \{ if \(editorRelevant\(records\)\) schedule\(\); \}\);/);
  assert.match(watcher, /const themeMo = new MutationObserver\(schedule\);/);
  assert.doesNotMatch(watcher, /new MutationObserver\(schedule\);\s*const editor/);
});

test("P112 slows frames while typing or scrolling and backs off on cost", () => {
  const src = canvasSlice();
  const loop = src.slice(src.indexOf("startLoop() {"), src.indexOf("stopLoop() {"));
  assert.match(loop, /const typing = \(nowPerf - \(window\.__paperussLastKeystrokeAt \|\| 0\)\) < 420;/);
  assert.match(loop, /const isBusy = typing \|\| \(nowPerf - \(window\.__paperussLastScrollAt \|\| 0\)\) < 180;/);
  assert.match(loop, /const costInterval = Math\.min\(250, Math\.round\(\(this\._frameCost \|\| 0\) \* 2\.5\)\);/);
  assert.match(loop, /const activeInterval = typing \? 240 : \(isBusy \? 150 : cap\);/);
  assert.match(loop, /const minInterval = Math\.max\(activeInterval, costInterval\);/);
  assert.match(loop, /const frameStart = performance\.now\(\);\s*this\.renderFrame\(\);\s*const frameCost = performance\.now\(\) - frameStart;\s*this\._frameCost = \(this\._frameCost \|\| frameCost\) \* 0\.8 \+ frameCost \* 0\.2;/);
  assert.match(src, /document\.addEventListener\("input", \(\) => \{ window\.__paperussLastKeystrokeAt = performance\.now\(\); \}, \{ passive: true, capture: true \}\);/);
});

test("P112 caps the canvas backing store near 3.2 megapixels", () => {
  const src = canvasSlice();
  assert.match(src, /const pixelBudget = this\.lowPower \? 1800000 : 3200000;/);
  assert.match(src, /const dpr = Math\.max\(0\.5, Math\.min\(this\.maxDpr\(\), Math\.sqrt\(pixelBudget \/ \(w \* h\)\)\)\);/);
});

test("P112 caches the Starfield sky and Hearth glow gradients", () => {
  const src = canvasSlice();
  const render = src.slice(src.indexOf("renderFrame() {"), src.indexOf("updateUI() {"));
  assert.match(render, /const skyKey = "stars:" \+ w \+ "x" \+ h \+ ":" \+ \(this\.lightDesk \? "light" : "dark"\);/);
  assert.match(render, /if \(this\._gradCache\.skyKey !== skyKey\) \{\s*const sky = ctx\.createLinearGradient\(0, 0, w, h\);/);
  assert.match(render, /ctx\.fillStyle = this\._gradCache\.sky;\s*ctx\.fillRect\(0, 0, w, h\);/);
  assert.match(render, /const glowKey = "hearth:" \+ w \+ "x" \+ h \+ ":" \+ \(this\.lightDesk \? "light" : "dark"\);/);
  assert.match(render, /if \(this\._gradCache\.glowKey !== glowKey\) \{[\s\S]*?this\._gradCache\.glowLeft = makeGlow\(w \* 0\.1\);\s*this\._gradCache\.glowRight = makeGlow\(w \* 0\.9\);/);
  assert.match(render, /ctx\.fillStyle = this\._gradCache\.glowLeft;\s*ctx\.fillRect\(0, 0, w, h\);\s*ctx\.fillStyle = this\._gradCache\.glowRight;\s*ctx\.fillRect\(0, 0, w, h\);/);
});
