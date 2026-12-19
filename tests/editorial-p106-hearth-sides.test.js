const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P106 - Hearth embers and glow sit on the left and right of the canvas.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

test("P106 spawns Hearth embers in left and right clusters", () => {
  assert.match(BUNDLE, /const side = i % 2 \? "right" : "left";/);
  assert.match(BUNDLE, /x: side === "left" \? Math\.random\(\) \* w \* 0\.22 : \(w \* 0\.78\) \+ Math\.random\(\) \* \(w \* 0\.22\),/);
  assert.doesNotMatch(BUNDLE, /x: \(w \* 0\.5\) \+ \(Math\.random\(\) \* w \* 0\.6 - w \* 0\.3\),/);
});

test("P106 draws two Hearth glows on the sides and respawns embers on their side", () => {
  assert.match(BUNDLE, /const makeGlow = \(cx\) => \{\s*const grad = ctx\.createRadialGradient\(cx, h, h \* 0\.2, cx, h, h \* 0\.55\);/);
  assert.match(BUNDLE, /this\._gradCache\.glowLeft = makeGlow\(w \* 0\.1\);\s*this\._gradCache\.glowRight = makeGlow\(w \* 0\.9\);/);
  assert.match(BUNDLE, /ctx\.fillStyle = this\._gradCache\.glowLeft;\s*ctx\.fillRect\(0, 0, w, h\);\s*ctx\.fillStyle = this\._gradCache\.glowRight;\s*ctx\.fillRect\(0, 0, w, h\);/);
  assert.match(BUNDLE, /p\.x = p\.side === "left" \? Math\.random\(\) \* w \* 0\.22 : \(w \* 0\.78\) \+ Math\.random\(\) \* \(w \* 0\.22\);/);
  assert.doesNotMatch(BUNDLE, /createRadialGradient\(w\/2, h, h\*0\.2, w\/2, h, h\*0\.85\)/);
});
