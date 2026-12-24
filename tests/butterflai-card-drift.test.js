const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// FreeAI (and other free models) drift on ButterflAI card syntax: they wrap a
// card in backticks, add or drop colons, or put a card inside a numbered or
// bulleted line. These fixtures are the real shapes seen in the FreeAI audit.
// The normalizer stores and renders every task/event card in canonical form.

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8").replace(/\r/g, "");

function loadNormalizerAndPolish() {
  const start = bundle.indexOf("  function normalizeAiCardSyntax(raw){");
  assert.ok(start > 0, "the card normalizer must exist");
  const end = bundle.indexOf("  function demoResponse", start);
  assert.ok(end > start, "the normalizer and tidy pass must end before the demo responder");
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(bundle.slice(start, end), context);
  return { normalize: context.normalizeAiCardSyntax, polish: context.polishBriefingMarkdown };
}

function loadEditor() {
  const nStart = bundle.indexOf("  function normalizeAiCardSyntax(raw){");
  const nEnd = bundle.indexOf("  function polishBriefingMarkdown(md){", nStart);
  const eStart = bundle.indexOf("  function aiMarkdownToEditorHtml(raw) {");
  assert.ok(eStart > nEnd, "the editor markdown writer must exist after the normalizer");
  const eEnd = bundle.indexOf("  function insertAIContentToDocument(", eStart);
  assert.ok(eEnd > eStart, "the editor markdown writer must end before insertAIContentToDocument");
  const context = {
    window: {},
    sanitizeReplyMarkdownImage: (alt) => `<img alt="${alt}">`,
    safeAiLinkHref: (href) => href,
    isUnverifiedStockImageUrl: () => false
  };
  vm.createContext(context);
  vm.runInContext(bundle.slice(nStart, nEnd) + "\n" + bundle.slice(eStart, eEnd), context);
  return context.aiMarkdownToEditorHtml;
}

// Real briefing shape from the FreeAI audit (2026-12-23): three priority cards
// inside a numbered list, each wrapped in backticks with four colons per side.
const BRIEFING_DRIFT = [
  "**Morning briefing · Wednesday, December 23**  ",
  "> Today holds a design review at 14:00, two high-priority tasks due close of business, and one overdue subscription decision requiring attention.",
  "",
  "⏱ Today at a glance  ",
  "| Time | Commitment | Prep / context |",
  "| 14:00 – 15:00 | Design review | Room 4B |",
  "",
  "🎯 Top three priorities  ",
  '1. `::::task{"title":"Send budget draft to finance","dueDate":"2026-12-23","priority":"high"}::::`  ',
  '2. `::::task{"title":"Finish onboarding checklist","dueDate":"2026-12-23","priority":"high"}::::`  ',
  '3. `::::task{"title":"Renew analytics subscription decision","dueDate":"2026-12-22","priority":"normal"}::::`',
  "",
  "✅ Open loop (max 5)  ",
  "- [ ] Send budget draft to finance",
  "- [ ] Design review prep",
  "",
  "#### ➡️ Suggested next step",
  "Open the Q1 Launch note and prep for the design review?"
].join("\n");

// Real event card from the FreeAI extract_schedules audit, wrapped in the same
// backtick + extra-colon drift FreeAI used for the briefing cards.
const EVENT_CARD = {
  title: "Design review",
  start: "2026-12-24T14:00:00",
  end: "2026-12-24T14:00:00",
  category: "meetings",
  location: "Room 4B",
  description: "Source: Q1 Planning Notes"
};
const SCHEDULE_DRIFT = [
  "| Event | Date and time | Location or source |",
  "| --- | --- | --- |",
  "| Design review | 2026-12-24 14:00 | Room 4B |",
  "`::::event" + JSON.stringify(EVENT_CARD) + "::::`"
].join("\n");

function cardLines(text) {
  return text.split("\n").filter((line) => line.startsWith(":::"));
}

test("briefing cards with backticks and four colons become standalone task cards", () => {
  const { normalize, polish } = loadNormalizerAndPolish();
  const normalized = normalize(BRIEFING_DRIFT);
  assert.doesNotMatch(normalized, /::::/, "four-colon tags are gone");
  assert.ok(!normalized.includes("`"), "backticks around cards are gone");
  const cards = cardLines(normalized);
  assert.equal(cards.length, 3, "all three priority cards survive");
  cards.forEach((line) => {
    assert.match(line, /^:::task\{[\s\S]*\}:::$/, "each card is a canonical standalone line");
    assert.doesNotThrow(() => JSON.parse(line.slice(7, -3)), "each card keeps valid JSON");
  });
  assert.doesNotMatch(normalized, /^\s*\d+\.\s*$/m, "empty numbered markers are removed");
  const lines = normalized.split("\n");
  lines.forEach((line, i) => {
    if (!line.startsWith(":::")) return;
    assert.equal(lines[i - 1], "", "a blank line comes before each standalone card");
    assert.equal(lines[i + 1], "", "a blank line comes after each standalone card");
  });

  const polished = polish(normalized);
  assert.equal((polished.match(/:::task/g) || []).length, 3, "the briefing tidy pass keeps all three cards");
  assert.doesNotMatch(polished, /::::|`/, "the tidy pass emits no drifted card syntax");
  polished.split("\n").forEach((line, i, all) => {
    if (!line.startsWith(":::")) return;
    assert.equal(all[i - 1], "", "tidy output keeps a blank line before each card");
    assert.equal(all[i + 1], "", "tidy output keeps a blank line after each card");
  });
  assert.match(polished, /#### ➡️ Suggested next step/, "the rest of the briefing is kept");
});

test("an event card with backticks and extra colons becomes one canonical standalone card", () => {
  const { normalize } = loadNormalizerAndPolish();
  const out = normalize(SCHEDULE_DRIFT);
  const cards = cardLines(out);
  assert.equal(cards.length, 1, "one event card is emitted");
  assert.equal(cards[0], ":::event" + JSON.stringify(EVENT_CARD) + ":::", "the event JSON is kept exactly");
  assert.doesNotMatch(out, /::::|`/, "no backticks or extra colons survive");
  const lines = out.split("\n");
  const at = lines.indexOf(cards[0]);
  assert.equal(lines[at - 1], "", "the event card is separated from the table by a blank line");
  assert.match(out, /^\| Design review \| 2026-12-24 14:00 \| Room 4B \|$/m, "the table stays intact");
});

// Recorded FreeAI auto/coding action_items output (2026-12-23): four task cards
// with valid JSON, but each card omits the closing ::: colons.
const ACTION_ITEMS_NO_CLOSE = [
  ':::task{"title": "Priya sends budget draft to finance", "dueDate": "2026-12-26", "priority": "high"}',
  ':::task{"title": "Finish the onboarding checklist", "dueDate": "2027-01-15", "priority": "normal"}',
  ':::task{"title": "Design review", "dueDate": "2026-12-24", "priority": "normal"}',
  ':::task{"title": "Budget deadline", "dueDate": "2027-01-15", "priority": "normal"}',
  "Items with no due date: Book the venue for the team offsite."
].join("\n");

test("action_items cards missing closing colons become canonical task cards", () => {
  const { normalize } = loadNormalizerAndPolish();
  const out = normalize(ACTION_ITEMS_NO_CLOSE);
  const cards = cardLines(out);
  assert.equal(cards.length, 4, "all four audit task cards are recognised");
  cards.forEach((line) => {
    assert.match(line, /^:::task\{[\s\S]*\}:::$/, "every card gets its closing colons");
    assert.doesNotThrow(() => JSON.parse(line.slice(7, -3)), "each card keeps valid JSON");
  });
  assert.equal(cards[0], ':::task{"title": "Priya sends budget draft to finance", "dueDate": "2026-12-26", "priority": "high"}:::', "the audit JSON is kept");
  assert.equal(cards[3], ':::task{"title": "Budget deadline", "dueDate": "2027-01-15", "priority": "normal"}:::', "the last audit card is kept");
  assert.match(out, /^Items with no due date: Book the venue for the team offsite\.$/m, "the trailing note stays intact");
  const lines = out.split("\n");
  cards.forEach((card) => {
    const at = lines.indexOf(card);
    if (at > 0) assert.equal(lines[at - 1], "", "a blank line comes before each card");
    assert.equal(lines[at + 1], "", "a blank line comes after each card");
  });
  assert.equal(normalize(out), out, "a second pass changes nothing");
});

test("event cards missing closing colons become canonical event cards", () => {
  const { normalize } = loadNormalizerAndPolish();
  const input = [
    "`:::event" + JSON.stringify(EVENT_CARD) + "`",
    "2. :::event{\"title\":\"Beta launch\",\"start\":\"2027-01-15T09:00:00\",\"end\":\"2027-01-15T10:00:00\"}"
  ].join("\n");
  const out = normalize(input);
  const cards = cardLines(out);
  assert.equal(cards.length, 2, "both event cards without closing colons are recognised");
  assert.equal(cards[0], ":::event" + JSON.stringify(EVENT_CARD) + ":::", "backticked event gets canonical closing colons");
  assert.equal(cards[1], ':::event{"title":"Beta launch","start":"2027-01-15T09:00:00","end":"2027-01-15T10:00:00"}:::', "listed event gets canonical closing colons");
  assert.doesNotMatch(out, /^\s*2\.\s*$/m, "the dangling list marker is removed");
});

test("the editor markdown writer renders audit cards missing closing colons as task cards", () => {
  const editor = loadEditor();
  const html = editor(ACTION_ITEMS_NO_CLOSE);
  assert.equal((html.match(/class="ai-task-card"/g) || []).length, 4, "four task cards are rendered");
  assert.match(html, /<strong>Priya sends budget draft to finance<\/strong>/, "the first audit card title is rendered");
  assert.match(html, /<strong>Budget deadline<\/strong>/, "the last audit card title is rendered");
  assert.doesNotMatch(html, /<code[^>]*>\s*<div class="ai-task-card"/, "no card is wrapped in inline code");
});

test("card drift normalisation is idempotent and leaves canonical cards alone", () => {
  const { normalize } = loadNormalizerAndPolish();
  const once = normalize(BRIEFING_DRIFT);
  assert.equal(normalize(once), once, "a second pass changes nothing");
  const canonical = ':::task{"title":"File report","dueDate":"2026-12-23","priority":"high"}:::';
  assert.equal(normalize(canonical), canonical, "a healthy card is unchanged");
});

test("bulleted, single-sided and mixed drift is cleaned", () => {
  const { normalize } = loadNormalizerAndPolish();
  const input = [
    '- `:::task{"title":"Book venue","priority":"normal"}:::`',
    '2. :::task{"title":"Finish checklist"}::::',
    ':::EVENT{"title":"Launch","start":"2027-01-15T09:00:00","end":"2027-01-15T10:00:00","category":"deadlines","description":"Source: Notes"}:::'
  ].join("\n");
  const out = normalize(input);
  const cards = cardLines(out);
  assert.equal(cards.length, 3, "all three drifted cards are recognised");
  assert.equal(cards[0], ':::task{"title":"Book venue","priority":"normal"}:::', "a bare bullet wrapper is removed");
  assert.equal(cards[1], ':::task{"title":"Finish checklist"}:::', "extra closing colons are trimmed");
  assert.match(cards[2], /^:::event\{.*\}:::$/, "uppercase EVENT is normalised to lowercase");
  assert.doesNotMatch(out, /^\s*(?:[-*+]|\d+[.)])\s*$/m, "no empty list markers are left");
  cards.forEach((line) => assert.doesNotThrow(() => JSON.parse(line.slice(line.indexOf("{"), line.lastIndexOf("}") + 1))));
});

function loadPriorityNormalizer() {
  const start = bundle.indexOf("  function actionItemsSourceText(");
  const end = bundle.indexOf("  function shortText(", start);
  assert.ok(start > 0 && end > start, "the action priority normalizer must exist");
  const context = {};
  vm.createContext(context);
  vm.runInContext(bundle.slice(start, end), context);
  return context.normalizeActionItemPriorities;
}

test("drifted high-priority action cards become normal when the note states no priority", () => {
  const { normalize } = loadNormalizerAndPolish();
  const normalizePriorities = loadPriorityNormalizer();
  const raw = [
    '1. `::::task{"title":"Send budget report to finance","dueDate":"2026-12-24","priority":"high"}::::`',
    '2. `::::task{"title":"Finish onboarding checklist","dueDate":"2026-12-24","priority":"high"}::::`',
    '3. :::task{"title":"Review vendor contract","dueDate":"2026-12-24","priority":"low"}',
  ].join("\n");
  const note = "The note states no priority. Send the budget report to finance before Friday. Finish the onboarding checklist by Friday. Review the vendor contract by Thursday.";
  const out = normalizePriorities(normalize(raw), { leafText: note });
  const cards = [...out.matchAll(/:::task(\{[\s\S]*?\})\s*:::/g)].map(m => JSON.parse(m[1]));
  assert.equal(cards.length, 3, "all drifted cards stay after normalisation");
  cards.forEach(card => assert.equal(card.priority, "normal", "no priority is stated for: " + card.title));
});

test("the editor markdown writer renders drifted briefing cards as task cards, not code", () => {
  const editor = loadEditor();
  const html = editor(BRIEFING_DRIFT);
  assert.equal((html.match(/class="ai-task-card"/g) || []).length, 3, "three task cards are rendered");
  assert.doesNotMatch(html, /class="ai-task-card"[\s\S]*`/, "no backtick is left around a card");
  assert.doesNotMatch(html, /<code[^>]*>\s*<div class="ai-task-card"/, "a card is not wrapped in inline code");
  assert.match(html, /<strong>Send budget draft to finance<\/strong>/, "card titles are rendered");
  assert.match(html, /Add to Tasks/, "the card action button is present");
  assert.doesNotMatch(html, /::::/, "four-colon tags do not reach the editor HTML");
});

test("the reply pipeline and both renderers call the normalizer, and no extra hook repeats it", () => {
  const runHook = '      let text = String(typeof rawRes === "object" && rawRes !== null ? (rawRes.text || "") : (rawRes || "")).trim();\n      text = normalizeAiCardSyntax(text);';
  assert.ok(bundle.includes(runHook), "runAction normalises model text before polish and storage");
  assert.ok(bundle.includes("function formatAiMarkdown(raw){ raw = normalizeAiCardSyntax(raw);"), "the chat renderer normalises before parsing cards");
  assert.ok(bundle.includes("function aiMarkdownToEditorHtml(raw) { raw = normalizeAiCardSyntax(raw);"), "the editor writer normalises before parsing cards");
  const polishStart = bundle.indexOf("  function polishBriefingMarkdown(md){");
  const polishEnd = bundle.indexOf("  function demoResponse", polishStart);
  assert.ok(polishStart > 0 && polishEnd > polishStart, "the briefing tidy pass exists");
  assert.doesNotMatch(bundle.slice(polishStart, polishEnd), /normalizeAiCardSyntax\(/, "the tidy pass relies on the reply pipeline normaliser");
  assert.equal((bundle.match(/normalizeAiCardSyntax\(/g) || []).length, 6, "the definition, three render hooks and the two action_items retry hooks reference the normalizer");
});
