const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function loadPolish() {
  const start = bundle.indexOf("  function polishBriefingMarkdown(md){");
  assert.ok(start > 0, "the briefing tidy pass must exist");
  const end = bundle.indexOf("  function demoResponse", start);
  assert.ok(end > start, "the tidy pass must end before the demo responder");
  const source = bundle.slice(start, end);
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(source, context);
  return context.polishBriefingMarkdown;
}

const MESSY = [
  "**Morning briefing · December 13**",
  "> No scheduled events today",
  "",
  "#### ⏱ Today at a glance",
  "| Time | Commitment | Prep / context |",
  "| --- | --- | --- |",
  "|  | No scheduled events today |  |",
  "",
  "#### 🎯 Top three priorities",
  "1. **Prioritize Features** — Decide which phase or features to tackle first.",
  "2. **Technical Planning** — Outline tech stack and APIs for each feature.",
  "3. **Untitled Task** — ",
  "",
  "#### ✅ Open loop",
  "- [ ] [ ] AI-Generated Templates",
  "- [ ] [ ] Content Heatmap",
  "- [ ] [ ] Content Suggestions",
  "- [ ] [ ] Customizable Shortcuts",
  "- [ ] [ ] Handwriting & Drawing Support",
  "- [ ] [ ] Multi-Language Support Expansion",
  "- [ ] Prioritize Features: Decide which phase or features to tackle first.",
  "- [ ] Untitled Task",
  "",
  "#### 🍃 Workspace signal",
  "",
  "#### ➡️ Suggested next step",
  "Open the PapeRuss Enhancement Checklist note and start prioritizing features?",
  "",
  ':::task{"title":"Prioritize Features","dueDate":"2026-12-13","priority":"normal"}:::',
  "",
  ':::task{"title":"Prioritize Features","dueDate":"2026-12-13","priority":"normal"}:::',
  "",
  ':::task{"title":"Untitled Task","dueDate":"2026-12-13","priority":"normal"}:::',
].join("\n");

test("the tidy pass fixes the shape of a messy briefing", () => {
  const polish = loadPolish();
  const out = polish(MESSY);

  assert.doesNotMatch(out, /\[ \]\s*\[ \]/, "no doubled checkbox");
  assert.doesNotMatch(out, /\|\s*\|/, "no table with empty cells");
  assert.match(out, /No scheduled events today\./, "the empty day stays said in words");
  assert.doesNotMatch(out, /Untitled Task/, "no placeholder task");
  assert.doesNotMatch(out, /Workspace signal/, "a heading with nothing under it is gone");
  assert.equal((out.match(/:::task/g) || []).length, 1, "the repeated card is cut to one");
  assert.match(out, /#### 🎯 Top three priorities\n\n1\. \*\*Prioritize Features\*\*/, "priorities stay numbered from one");
  assert.match(out, /^2\. \*\*Technical Planning\*\* — Outline tech stack/m, "a real priority keeps its reason");
  assert.doesNotMatch(out, / — $/m, "no hanging dash without a reason");
});

test("a dropped placeholder leaves no gap in the numbering", () => {
  const polish = loadPolish();
  const out = polish([
    "**Afternoon briefing · December 13**",
    "> Next up is **Studio review** at 15:00.",
    "#### 🎯 Top three priorities",
    "1. **Untitled Task** — due today",
    "2. **File the grant report** — overdue since **Dec 11**",
  ].join("\n"));
  assert.match(out, /^1\. \*\*File the grant report\*\* /m, "the real task takes the first place");
  assert.doesNotMatch(out, /^2\. /m, "no gap is left behind");
});

test("the open loop is capped at five and never repeats a priority", () => {
  const polish = loadPolish();
  const out = polish(MESSY);
  const loop = out.split("#### ✅ Open loop")[1].split("#### ➡️")[0];
  const items = loop.split("\n").filter(line => /^- \[[ x]\]/.test(line));
  assert.equal(items.length, 6, "five checklist lines plus one roll-up line");
  assert.ok(items.some(line => /more open/.test(line)), "the hidden remainder is named");
  assert.doesNotMatch(loop, /Prioritize Features/, "a priority is not repeated in the open loop");
});

test("an empty calendar gets an orientation that names the first priority", () => {
  const polish = loadPolish();
  const out = polish(MESSY);
  assert.match(out, /^> Calendar is clear today — the day goes to \*\*Prioritize Features\*\*\.$/m);
});

test("a healthy briefing passes through unchanged", () => {
  const polish = loadPolish();
  const good = [
    "**Morning briefing · December 13**",
    "> Next up is **Studio review** at 10:00.",
    "",
    "#### ⏱ Today at a glance",
    "",
    "| Time | Commitment | Prep / context |",
    "| :--- | :--- | :--- |",
    "| 10:00 | **Studio review** | Library |",
    "",
    "#### ➡️ Suggested next step",
    "",
    "Want prep notes for **Studio review** before 10:00?",
  ].join("\n");
  assert.equal(polish(good), good);
});
