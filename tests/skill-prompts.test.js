const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "latin1");

function loadActions() {
  const start = bundle.indexOf("  const ACTIONS={");
  assert.ok(start > 0, "the ACTIONS table must exist");
  const end = bundle.indexOf("  };", start) + 4;
  const code = bundle.slice(bundle.indexOf("{", start), end);
  return new Function("humanizeContract", "return " + code)(() => "HUMANIZE");
}

const ACTIONS = loadActions();
const KEYS = Object.keys(ACTIONS);

test("every skill has a label, a mode and a prompt", () => {
  assert.ok(KEYS.length >= 30, "the table must keep every skill");
  KEYS.forEach((key) => {
    const a = ACTIONS[key];
    assert.ok(String(a.label || "").trim(), key + " needs a label");
    assert.ok(String(a.prompt || "").trim(), key + " needs a prompt");
    assert.ok(["text", "notes", "slide_json", "deck_json", "chart_json"].includes(a.mode), key + " has an unknown mode");
  });
});

test("a skill that returns JSON says so and asks for nothing else", () => {
  const json = KEYS.filter((k) => String(ACTIONS[k].mode).endsWith("_json"));
  assert.ok(json.length >= 3, "the JSON skills must stay in the table");
  json.forEach((key) => {
    const p = ACTIONS[key].prompt;
    assert.match(p, /Return only/, key + " must ask for the JSON alone");
    assert.match(p, /JSON/, key + " must name the JSON output");
    assert.match(p, /no code fence|one JSON object|keys /, key + " must block prose or a code fence");
  });
});

test("no skill asks for a bullet glyph the renderer already draws", () => {
  KEYS.forEach((key) => {
    assert.ok(
      !/beginning each line with/.test(ACTIONS[key].prompt),
      key + " must ask for '- ' bullets, not its own bullet glyph"
    );
  });
});

test("the extraction skills ask for cards, not a duplicate list", () => {
  assert.match(ACTIONS.action_items.prompt, /:::task\{/, "action items must emit task cards");
  assert.match(ACTIONS.action_items.prompt, /Do not repeat/, "action items must not duplicate the cards as a checklist");
  assert.match(ACTIONS.extract_schedules.prompt, /:::event\{/, "schedules must emit event cards");
  assert.match(ACTIONS.extract_schedules.prompt, /never guess/i, "schedules must not guess a date");
});

test("the workflow card calls the handler that exists", () => {
  assert.equal(
    bundle.split("data-launch-workflow=").length - 1,
    1,
    "the workflow card must emit the attribute the handler listens for"
  );
  assert.ok(bundle.includes('closest("[data-launch-workflow]")'), "the launch handler must stay");
  assert.ok(!bundle.includes("data-apply-workflow"), "the dead attribute must not come back");
});

test("the project card has a real click handler", () => {
  assert.equal(bundle.split('data-create-project="').length - 1, 1, "the project card must emit the attribute");
  assert.ok(bundle.includes('closest("[data-create-project]")'), "a handler must listen for it");
  assert.ok(bundle.includes("_paperussProjects"), "the handler must use the project API");
});

test("the PDF audit and the multi-leaf skill emit cards", () => {
  assert.match(ACTIONS.pdf_missing.prompt, /:::herbarium\{/, "a missing field must give a focus card");
  assert.match(ACTIONS.pdf_missing.prompt, /never invent one/, "field names must come from the document");
  const at = bundle.indexOf('cmd:"/leaves"');
  assert.ok(at > 0, "the /leaves command must stay");
  const leaves = bundle.slice(at, at + 900);
  assert.ok(leaves.includes(":::leaf"), "/leaves must emit leaf cards so each section can become a Leaf");
});

test("two tasks made in the same millisecond get different ids", () => {
  const at = bundle.indexOf("function addTaskFromAi(");
  assert.ok(at > 0, "the task helper must stay");
  const body = bundle.slice(at, bundle.indexOf("function scanNotesForScheduleCandidates", at));
  assert.ok(
    body.includes("${Math.random().toString(36).slice(2, 7)}"),
    "the fallback task id needs a random suffix, or a bundle of tasks collapses into one id"
  );
});

test("the everyday rewrite skills keep the language and the facts", () => {
  ["rewrite", "shorten", "summarize"].forEach((key) => {
    assert.match(ACTIONS[key].prompt, /language/i, key + " must keep the original language");
    assert.match(ACTIONS[key].prompt, /Return only/, key + " must return only the result");
  });
  assert.match(ACTIONS.shorten.prompt, /number, name, date/i, "shorten must keep figures and names");
});
