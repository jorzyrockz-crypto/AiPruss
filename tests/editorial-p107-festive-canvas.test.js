const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P107 - five festive Living Canvas backdrops and their pills.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

const FX = ["christmas", "newyear", "birthday", "valentines", "holiday"];

function slice(from, to) {
  const a = BUNDLE.indexOf(from);
  const b = BUNDLE.indexOf(to, a);
  assert.ok(a > 0 && b > a, `missing slice ${from}`);
  return BUNDLE.slice(a, b);
}

test("P107 sets up particles for each festive effect", () => {
  const create = slice("createParticles() {", "startLoop() {");
  FX.forEach((fx) => {
    assert.ok(create.includes(`} else if (activeFx === "${fx}") {`), `missing createParticles branch for ${fx}`);
  });
  assert.match(create, /activeFx === "christmas"[\s\S]*?const star = i < 14;/);
  assert.match(create, /activeFx === "newyear"[\s\S]*?const confetti = i < 24;/);
  assert.match(create, /activeFx === "birthday"[\s\S]*?const balloon = i < 8;/);
  assert.match(create, /activeFx === "birthday"[\s\S]*?const side = i % 2 \? "right" : "left";/);
  assert.match(create, /activeFx === "valentines"[\s\S]*?speedY: -\(0\.35 \+ Math\.random\(\) \* 0\.65\),/);
  assert.match(create, /activeFx === "holiday"[\s\S]*?const snow = i < 16;/);
});

test("P107 draws each festive effect and recycles its particles", () => {
  const render = slice("renderFrame() {", "updateUI() {");
  FX.forEach((fx) => {
    assert.ok(render.includes(`} else if (activeFx === "${fx}") {`), `missing renderFrame branch for ${fx}`);
  });
  assert.match(render, /activeFx === "christmas"[\s\S]*?if \(p\.star\) \{/);
  assert.match(render, /activeFx === "newyear"[\s\S]*?if \(p\.confetti\) \{/);
  assert.match(render, /activeFx === "birthday"[\s\S]*?if \(p\.balloon\) \{[\s\S]*?ctx\.ellipse\(bx, p\.y, p\.size \* 0\.8, p\.size, 0, 0, Math\.PI \* 2\);/);
  assert.match(render, /activeFx === "valentines"[\s\S]*?const x = p\.x \+ Math\.sin\(p\.angle\) \* p\.swing;[\s\S]*?ctx\.bezierCurveTo\(/);
  assert.match(render, /activeFx === "holiday"[\s\S]*?if \(p\.snow\) \{[\s\S]*?ctx\.arc\(p\.x, p\.y, p\.size \* 1\.9, 0, Math\.PI \* 2\);/);
});

test("P107 adds a settings pill for each festive effect before None", () => {
  const row = slice('data-zen-canvas="rain"', "MINDFUL TOOLS");
  FX.forEach((fx) => {
    assert.ok(row.includes(`data-zen-canvas="${fx}" onclick="paperussZenCanvas.setEffect('${fx}')"`), `missing pill for ${fx}`);
  });
  const none = row.indexOf('data-zen-canvas="off"');
  FX.forEach((fx) => {
    assert.ok(row.indexOf(`data-zen-canvas="${fx}"`) < none, `${fx} pill must come before None`);
  });
});

test("P107 keeps the canvas off by default", () => {
  assert.match(BUNDLE, /effect: localStorage\.getItem\("paperuss_zen_canvas_fx"\) \|\| "off",/);
});
