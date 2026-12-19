const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P108 - New Year fireworks, larger Valentine hearts, Holiday air waves.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

function slice(from, to) {
  const a = BUNDLE.indexOf(from);
  const b = BUNDLE.indexOf(to, a);
  assert.ok(a > 0 && b > a, `missing slice ${from}`);
  return BUNDLE.slice(a, b);
}

test("P108 adds firework bursts to the New Year effect", () => {
  const create = slice("createParticles() {", "startLoop() {");
  assert.match(create, /activeFx === "newyear"[\s\S]*?const confetti = i < 24;[\s\S]*?const firework = !confetti && i < 34;[\s\S]*?firework,[\s\S]*?life: firework \? Math\.random\(\) : 1,/);
  const render = slice("renderFrame() {", "updateUI() {");
  const ny = render.slice(render.indexOf('activeFx === "newyear"'), render.indexOf('activeFx === "birthday"'));
  assert.match(ny, /else if \(p\.firework\) \{[\s\S]*?p\.life -= 0\.011;[\s\S]*?p\.bursts = 12 \+ Math\.floor\(Math\.random\(\) \* 8\);[\s\S]*?ctx\.lineTo\(p\.x \+ Math\.cos\(a\) \* len, p\.y \+ Math\.sin\(a\) \* len\);/);
});

test("P108 makes the Valentine hearts larger", () => {
  const create = slice("createParticles() {", "startLoop() {");
  assert.match(create, /activeFx === "valentines"[\s\S]*?size: 9 \+ Math\.random\(\) \* 15,/);
});

test("P108 adds slow air waves to the Holiday effect", () => {
  const render = slice("renderFrame() {", "updateUI() {");
  assert.match(render, /activeFx === "holiday"[\s\S]*?this\.holidayWaveT = \(this\.holidayWaveT \|\| 0\) \+ 0\.006;[\s\S]*?for \(let wi = 0; wi < 4; wi\+\+\) \{[\s\S]*?ctx\.stroke\(\);[\s\S]*?if \(p\.snow\) \{/);
});
