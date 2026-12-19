const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P110 - Living Canvas follow-ups: pause, reduced motion, HiDPI, intensity,
// theme tuning, frame cap, auto season, resize, registry, mouse push.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

function canvasSlice() {
  const a = BUNDLE.indexOf("  const paperussZenCanvas = {");
  const b = BUNDLE.indexOf("  window.paperussZenCanvas = paperussZenCanvas;", a);
  assert.ok(a > 0 && b > a, "missing canvas object");
  return BUNDLE.slice(a, b);
}

test("P110 pauses the loop when the canvas is not visible", () => {
  const src = canvasSlice();
  assert.match(src, /if \(this\.displayFx\(\) === "off" \|\| this\._reduceMotion\) \{ this\.animId = null; return; \}/);
  assert.match(src, /if \(document\.hidden \|\| !this\._isCanvasShown\(\)\) \{ this\.animId = null; return; \}/);
  assert.match(src, /document\.addEventListener\("visibilitychange", \(\) => this\.resumeIfNeeded\(\)\);/);
  assert.match(src, /_isCanvasShown\(\) \{[\s\S]*?cs\.display === "none"[\s\S]*?getClientRects\(\)\.length > 0/);
});

test("P110 follows prefers-reduced-motion with a still frame", () => {
  const src = canvasSlice();
  assert.match(src, /prefers-reduced-motion: reduce/);
  assert.match(src, /if \(this\._reduceMotion\) \{[\s\S]*?this\.renderFrame\(\);[\s\S]*?return;[\s\S]*?\}/);
  assert.match(src, /if \(this\._reduceMotion \|\| this\.displayFx\(\) === "off" \|\| !this\._isCanvasShown\(\)\) return;/);
});

test("P110 sizes the canvas to devicePixelRatio and rescales on resize", () => {
  const src = canvasSlice();
  assert.match(src, /maxDpr\(\) \{[\s\S]*?Math\.min\(window\.devicePixelRatio \|\| 1, 2\)/);
  assert.match(src, /this\.canvas\.width = Math\.round\(w \* dpr\);[\s\S]*?this\.canvas\.height = Math\.round\(h \* dpr\);/);
  assert.match(src, /ctx\.setTransform\(dpr, 0, 0, dpr, 0, 0\);/);
  assert.match(src, /if \(typeof p\.x === "number"\) p\.x \*= sx;[\s\S]*?if \(typeof p\.y === "number"\) p\.y \*= sy;/);
  assert.match(src, /resizeTimer = setTimeout\(\(\) => \{ this\._detectEnv\(\); this\.resize\(\); \}, 120\);/);
});

test("P110 adds Light, Normal and Rich intensity and stores it", () => {
  const src = canvasSlice();
  assert.match(src, /intensity: localStorage\.getItem\("paperuss_zen_canvas_intensity"\) \|\| "normal",/);
  assert.match(src, /setIntensity\(level\) \{[\s\S]*?localStorage\.setItem\("paperuss_zen_canvas_intensity", level\);/);
  assert.match(src, /const level = this\.intensity === "light" \? 0\.55 : this\.intensity === "rich" \? 1\.5 : 1;/);
  assert.match(src, /this\._alphaScale = this\.intensity === "light" \? 0\.72 : 1;/);
  ["light", "normal", "rich"].forEach((lvl) => {
    assert.ok(BUNDLE.includes(`data-zen-canvas-intensity="${lvl}" onclick="paperussZenCanvas.setIntensity('${lvl}')"`), `missing intensity pill ${lvl}`);
  });
});

test("P110 tunes effects for a light desk and a dark desk", () => {
  const src = canvasSlice();
  assert.match(src, /_isLightDesk\(\) \{[\s\S]*?> 0\.55/);
  assert.match(src, /const flakeColors = light \? \["100, 116, 139"[\s\S]*?: \["255, 255, 255"/);
  assert.match(src, /const starColors = light \? \["180, 83, 9", "225, 29, 72", "37, 99, 235"\] : \["251, 191, 36"/);
  assert.match(src, /const nyColors = this\.lightDesk \? \["217, 119, 6"[\s\S]*?: \["251, 191, 36"/);
  assert.match(src, /const waveAlpha = \(0\.09 \+ wi \* 0\.02\) \* \(this\.lightDesk \? 1\.3 : 1\);/);
  assert.match(src, /const glowA = this\.lightDesk \? 0\.18 : 0\.12;/);
  assert.match(src, /this\.lightDesk \? \(activeFx === "redwood" \? "rgba\(22, 163, 74, 0\.42\)"/);
});

test("P110 caps the frame rate and halves particles in low-power mode", () => {
  const src = canvasSlice();
  assert.match(src, /hardwareConcurrency <= 2\) \|\| \(navigator\.deviceMemory && navigator\.deviceMemory <= 2\)/);
  assert.match(src, /const cap = this\.lowPower \? 50 : 33;/);
  assert.match(src, /const factor = level \* \(this\.lowPower \? 0\.5 : 1\);/);
});

test("P110 adds auto season with a stored switch", () => {
  const src = canvasSlice();
  assert.match(src, /autoSeason: localStorage\.getItem\("paperuss_zen_canvas_auto"\) === "true",/);
  assert.match(src, /seasonalEffect\(date\) \{[\s\S]*?if \(m === 2 && day <= 14\) return "valentines";[\s\S]*?if \(m === 12 && day <= 26\) return "christmas";[\s\S]*?if \(\(m === 12 && day >= 27\) \|\| \(m === 1 && day === 1\)\) return "newyear";/);
  assert.match(src, /setAutoSeason\(on\) \{[\s\S]*?localStorage\.setItem\("paperuss_zen_canvas_auto", this\.autoSeason \? "true" : "false"\);/);
  assert.ok(BUNDLE.includes('data-zen-canvas-auto="on" onclick="paperussZenCanvas.setAutoSeason(true)"'));
  assert.ok(BUNDLE.includes('data-zen-canvas-auto="off" onclick="paperussZenCanvas.setAutoSeason(false)"'));
});

test("P110 keeps an effect registry and rejects unknown effect names", () => {
  const src = canvasSlice();
  assert.match(BUNDLE, /const PAPERUSS_CANVAS_FX = \{[\s\S]*?christmas: \{\}, newyear: \{\},[\s\S]*?birthday: \{\}, valentines: \{\}, holiday: \{\}/);
  assert.match(src, /if \(!PAPERUSS_CANVAS_FX\[fx\] && fx !== "off"\) fx = "off";/);
});

test("P110 lets the mouse push snow and confetti", () => {
  const src = canvasSlice();
  assert.match(src, /Math\.sin\(p\.y \* 0\.02\)[\s\S]*?if \(pdist < 70 && pdist > 0\) \{ p\.x \+= \(pdx \/ pdist\) \* 2\.2; p\.y \+= \(pdy \/ pdist\) \* 1\.2; \}/);
  assert.match(src, /if \(bdist < 70 && bdist > 0\) \{ p\.x \+= \(bdx \/ bdist\) \* 2\.2; p\.y \+= \(bdy \/ bdist\) \* 1\.2; \}/);
  assert.match(src, /if \(sdist < 70 && sdist > 0\) \{ p\.x \+= \(sdx \/ sdist\) \* 2\.2; p\.y \+= \(sdy \/ sdist\) \* 1\.1; \}/);
  assert.match(src, /if \(cdist < 70 && cdist > 0\) \{ p\.x \+= \(cdx \/ cdist\) \* 2\.2; p\.y \+= \(cdy \/ cdist\) \* 1\.1; \}/);
});
