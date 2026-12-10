const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const bundle = read("assets/bundle-13.js");
const shell = read("assets/bundle-10.js");
const css = read("assets/paperuss-docs.css");

test("the companion keeps the tested ids and classes and uses the living art", () => {
  assert.match(bundle, /id="paperussButterflaiCompanion"/);
  assert.match(bundle, /class="butterflai-flight-body/);
  assert.match(bundle, /butterflai-companion-pill/);
  assert.match(bundle, /\$\{butterflaiLivingSvg\(44, "peaceful"\)\}/);
  assert.match(bundle, /butterflaiLivingSvg\(44, emotion\)/);
});

test("the body art is one vector drawing with no filter and no emoji", () => {
  const start = bundle.indexOf("function butterflaiLivingSvg(");
  const end = bundle.indexOf("COMPANION 3.1", start);
  assert.ok(start >= 0 && end > start, "living art function must exist");
  const art = bundle.slice(start, end);
  assert.match(art, /viewBox="0 0 64 64"/);
  assert.doesNotMatch(art, /filter=/);
  for (const emoji of ["✨", "💖", "⭐", "🌟", "🌸"]) {
    assert.ok(!bundle.includes(`"${emoji}"`), `emoji ${emoji} must not be used for sparkles`);
  }
});

test("the voice keeps the 20 second gap, the typing guard and the off switch", () => {
  assert.match(bundle, /const GAP_MS = 20000;/);
  assert.match(bundle, /el\.isContentEditable === true/);
  assert.match(bundle, /paperuss\.butterflai\.speech/);
  assert.match(bundle, /ms < GAP_MS/);
  assert.match(bundle, /setSpeech\(on\) \{ return CompanionVoice\.setEnabled\(on !== false\); \}/);
});

test("local memory is small, guarded and includes the owner name", () => {
  assert.match(bundle, /paperuss\.butterflai\.memory\.v1/);
  assert.match(bundle, /name: "Joruss"/);
  assert.match(bundle, /forgetName\(\)/);
  assert.match(bundle, /\[\"a4\", \"a3\", \"letter\", \"legal\", \"folio\"\]/);
});

test("the .pruss backup carries the companion memory", () => {
  assert.match(shell, /registerPaperussPrussExternalProvider\("companionMemory"/);
  assert.match(shell, /localStorage\.setItem\("paperuss\.butterflai\.memory\.v1"/);
});

test("the last CSS block wins with a larger vector body and no drop-shadow filter", () => {
  assert.match(css, /--bf-companion-size: 72px/);
  assert.match(css, /filter: none !important/);
  assert.match(css, /bfIdleAlive/);
  assert.match(css, /bfWingFlap/);
  assert.ok(css.lastIndexOf(".butterflai-flight-body {") > css.indexOf("width: 52px !important"));
});
