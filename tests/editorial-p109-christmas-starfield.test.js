const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P109 - enhanced Christmas and Starfield living canvas effects.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");

function slice(from, to) {
  const a = BUNDLE.indexOf(from);
  const b = BUNDLE.indexOf(to, a);
  assert.ok(a > 0 && b > a, `missing slice ${from}`);
  return BUNDLE.slice(a, b);
}

test("P109 gives Starfield 140 stars with bright glints and a sky tint", () => {
  const create = slice("createParticles() {", "startLoop() {");
  const stars = create.slice(create.indexOf('activeFx === "cyberpunk" || activeFx === "stars"'), create.indexOf('activeFx === "hearth"'));
  assert.match(stars, /const starCount = activeFx === "stars" \? 140 : 65;/);
  assert.match(stars, /const bright = i < 14;[\s\S]*?speedX: \(Math\.random\(\) - 0\.5\) \* 0\.06,/);
  assert.match(stars, /else \{[\s\S]*?#06b6d4" : "#ec4899"[\s\S]*?\}/);
  const render = slice("renderFrame() {", "updateUI() {");
  const starsRender = render.slice(render.indexOf('activeFx === "cyberpunk" || activeFx === "stars"'), render.indexOf('activeFx === "hearth"'));
  assert.match(starsRender, /if \(activeFx === "stars"\) \{\s*const skyKey = "stars:" \+ w \+ "x" \+ h \+ ":" \+ \(this\.lightDesk \? "light" : "dark"\);\s*if \(!this\._gradCache\) this\._gradCache = \{\};\s*if \(this\._gradCache\.skyKey !== skyKey\) \{\s*const sky = ctx\.createLinearGradient\(0, 0, w, h\);[\s\S]*?ctx\.fillStyle = this\._gradCache\.sky;\s*ctx\.fillRect\(0, 0, w, h\);/);
  assert.match(starsRender, /if \(p\.bright\) \{[\s\S]*?const arm = p\.size \* \(3\.5 \+ p\.alpha \* 3\);[\s\S]*?ctx\.stroke\(\);/);
  assert.match(starsRender, /else \{[\s\S]*?p\.alpha \+= p\.pulse;[\s\S]*?\$\{p\.color\}/);
});

test("P109 gives Christmas 60 particles with star glints and near snow halos", () => {
  const create = slice("createParticles() {", "startLoop() {");
  const xmas = create.slice(create.indexOf('} else if (activeFx === "christmas") {'), create.indexOf('} else if (activeFx === "newyear") {'));
  assert.match(xmas, /for \(let i = 0; i < 60; i\+\+\) \{[\s\S]*?const star = i < 14;[\s\S]*?const near = !star && i < 24;/);
  assert.match(xmas, /const starColors = light \? \["180, 83, 9", "225, 29, 72", "37, 99, 235"\] : \["251, 191, 36", "248, 113, 113", "191, 219, 254"\];/);
  const render = slice("renderFrame() {", "updateUI() {");
  const xmasRender = render.slice(render.indexOf('} else if (activeFx === "christmas") {'), render.indexOf('} else if (activeFx === "newyear") {'));
  assert.match(xmasRender, /if \(p\.star\) \{[\s\S]*?const arm = p\.size \* 3\.4;[\s\S]*?ctx\.stroke\(\);[\s\S]*?\} else \{[\s\S]*?p\.angle \+= p\.near \? 0\.02 : 0\.012;[\s\S]*?if \(p\.near\) \{[\s\S]*?p\.size \* 2\.1/);
});
