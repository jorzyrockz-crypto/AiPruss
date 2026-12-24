const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function loadPolish() {
  const start = bundle.indexOf("  function normalizeAiCardSyntax(raw){");
  assert.ok(start > 0, "the card normalizer must sit before the briefing tidy pass");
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

test("an empty open loop never says nothing is overdue when a priority is overdue", () => {
  const polish = loadPolish();
  const out = polish([
    "**Morning briefing · December 23**",
    "> Next up is **Studio review** at 10:00.",
    "#### 🎯 Top three priorities",
    "1. **Renew analytics subscription decision** — overdue since **Dec 22**",
    ':::task{"title":"Renew analytics subscription decision","dueDate":"2026-12-22","priority":"normal"}:::',
    "#### ✅ Open loop",
    "Nothing overdue — the queue is clear.",
  ].join("\n"));
  assert.match(out, /overdue since \*\*Dec 22\*\*/, "the overdue priority reason stays");
  assert.doesNotMatch(out, /Nothing overdue/, "the tidy pass must not deny the overdue priority");
  assert.match(out, /No other overdue items — the overdue item is in the priorities above\./, "the open loop points to the overdue priority");
});

test("an empty open loop never says nothing is overdue when another section is overdue", () => {
  const polish = loadPolish();
  const out = polish([
    "**Morning briefing · December 23**",
    "> One overdue decision needs attention today.",
    "#### 🎯 Top three priorities",
    "1. **Review studio bookings** — due today",
    "#### ✅ Open loop",
    "- [ ] Review studio bookings — due today",
  ].join("\n"));
  assert.doesNotMatch(out, /Nothing overdue/, "the tidy pass must not deny the overdue line above");
  assert.match(out, /No other overdue items — the overdue item is already named in this briefing\./, "the open loop points to the overdue item without contradicting it");
});

test("an open-loop overdue item that duplicates a priority does not become nothing overdue", () => {
  const polish = loadPolish();
  const out = polish([
    "**Morning briefing · December 23**",
    "#### 🎯 Top three priorities",
    "1. **Renew analytics subscription decision** — due soon",
    "#### ✅ Open loop",
    "- [ ] Renew analytics subscription decision — overdue since Dec 22",
  ].join("\n"));
  assert.doesNotMatch(out, /Nothing overdue/, "the filtered overdue line still counts as overdue");
  assert.doesNotMatch(out, /already named in this briefing/, "the open loop does not claim an overdue item is named elsewhere when the priority line does not show it");
  const loop = out.split("#### ✅ Open loop")[1];
  assert.match(loop, /- \[ \] Renew analytics subscription decision — overdue since Dec 22/, "the overdue line stays in the open loop so the section is not a contradiction");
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
