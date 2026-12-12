const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root, name), "utf8");
const bundle = read("assets/bundle-13.js");
const css = read("assets/paperuss-docs.css");

function stepMap() {
  const start = bundle.indexOf("const COMPANION_NEXT_STEP = {");
  assert.ok(start > 0, "the next-step map must exist");
  const end = bundle.indexOf("};", start);
  const body = bundle.slice(start, end);
  const map = {};
  for (const m of body.matchAll(/(\w+):\s*"(\w+)"/g)) map[m[1]] = m[2];
  return map;
}

test("a finished chat refinement tells the companion, with the action id", () => {
  const finish = bundle.indexOf("CompanionVoice.finish({ ok: !actionFailed");
  assert.ok(finish > 0, "the voice finish call must exist");
  const after = bundle.slice(finish, finish + 400);
  assert.match(after, /paperuss:companion-refined/);
  assert.match(after, /actionId: String\(actionId \|\| ""\)/);
  assert.match(after, /ok: !actionFailed/);
});

test("each action suggests a follow-up that fits it", () => {
  const map = stepMap();
  assert.equal(map.rewrite, "summarize", "a rewrite is followed by a summary");
  assert.equal(map.humanize, "summarize", "a humanized text is followed by a summary");
  assert.equal(map.summarize, "tasks", "a summary is followed by the tasks");
  assert.equal(map.takeaways, "tasks", "the takeaways are followed by the tasks");
  assert.equal(map.tasks, "briefing", "the tasks are followed by a briefing");
  assert.match(bundle, /const COMPANION_STEP = \{/);
  assert.match(bundle, /briefing: \{ label: "Write a briefing", icon: "sunrise" \}/);
});

test("no action offers itself and no action sends the chat back", () => {
  const map = stepMap();
  for (const [from, to] of Object.entries(map)) {
    assert.notEqual(to, from, `${from} must not offer itself`);
    assert.notEqual(map[to], from, `${to} must not go back to ${from}`);
  }
  assert.match(bundle, /if \(act === actionId \|\| act === lastRefinedAct\) return "";/);
  assert.match(bundle, /let lastRefinedAct = "";/);
});

test("the companion offers one next step for a refinement, not for a failure", () => {
  assert.match(bundle, /if \(!detail \|\| !detail\.ok\) \{ lastRefinedAct = ""; clearNextStep\(\); return; \}/);
  assert.match(bundle, /const act = pickNextStep\(actionId\);/);
  assert.match(bundle, /if \(act\) showNextStep\(act\);/);
  assert.match(bundle, /else clearNextStep\(\);/);
});

test("the next step is a real pill button the existing handler can run", () => {
  assert.match(bundle, /btn\.className = "butterflai-companion-pill"/);
  assert.match(bundle, /btn\.dataset\.compAction = act;/);
  assert.match(bundle, /btn\.id = "butterflaiNextStep"/);
  assert.match(bundle, /setTimeout\(clearNextStep, 12000\)/);
  assert.match(bundle, /clearNextStep\(\)/);
});

test("the pill is placed above the mascot and out of the flex row", () => {
  assert.match(css, /#paperussButterflaiCompanion #butterflaiNextStep \{/);
  assert.match(css, /bottom: calc\(100% \+ 8px\) !important/);
  assert.match(css, /position: absolute !important/);
  assert.match(css, /#paperussButterflaiCompanion\.dock-left #butterflaiNextStep/);
});

test("the companion keeps its pinned ids, classes and quiet voice rules", () => {
  assert.match(bundle, /id="paperussButterflaiCompanion"/);
  assert.match(bundle, /class="butterflai-flight-body/);
  assert.match(bundle, /butterflai-companion-pill/);
  assert.match(bundle, /const GAP_MS = 20000;/);
  assert.match(bundle, /el\.isContentEditable === true/);
});
