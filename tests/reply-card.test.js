const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function loadCards() {
  const start = bundle.indexOf("  /* ===== One reply card for every skill");
  assert.ok(start > 0, "the reply card helpers must exist");
  const end = bundle.indexOf("  function aiMarkdownToEditorHtml(raw) {", start);
  assert.ok(end > start, "the helpers must end before the editor markdown writer");
  const source = bundle.slice(start, end);
  const context = Object.create(null);
  context.window = { _paperussContext: { get: () => ({}) } };
  context.esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  vm.createContext(context);
  vm.runInContext(source, context);
  return context;
}

function withContext(ctx, noteApi) {
  ctx.window._paperussActions = { features: () => ["leaf", "foliage"] };
  if (noteApi) ctx.window._paperussAiApp = { createResponseNote: () => ({}) };
}

test("the card has one shape: title, tag, question, hint, buttons", () => {
  const c = loadCards();
  const html = c.paperussReplyCard({
    kind: "task",
    icon: "check-square",
    title: "Christmas Party Checklist",
    tag: "HIGH · Due 2026-12-20",
    line: "Add this task to your list?",
    hint: "It goes to Tasks with its priority and due date.",
    buttons: "<button>one</button>"
  });
  assert.match(html, /class="paperuss-ai-action-card reply-card task"/);
  assert.match(html, /<strong>Christmas Party Checklist<\/strong>/);
  assert.match(html, /<small>HIGH · Due 2026-12-20<\/small>/);
  assert.match(html, /class="paperuss-reply-card-line"/);
  assert.match(html, /class="paperuss-reply-card-hint"/);
  assert.match(html, /<button>one<\/button>/);
});

test("the card escapes the text it shows", () => {
  const c = loadCards();
  const html = c.paperussReplyCard({ title: '<img src=x onerror="alert(1)">' });
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});

test("with no open note the keep row offers Copy only", () => {
  const c = loadCards();
  const html = c.replyCardKeep("Party list", true);
  assert.match(html, /Copy/);
  assert.doesNotMatch(html, /Save as new note/);
  assert.doesNotMatch(html, /Add to open Leaf/);
  assert.doesNotMatch(html, /class="primary"/);
});

test("an open rich-text Leaf adds the attach action as the primary button", () => {
  const c = loadCards();
  withContext(c, true);
  c.window._paperussContext = {
    get: () => ({ activeNote: true, activeLeaf: true, leafType: "richtext", noteTitle: "Untitled Note" })
  };
  const html = c.replyCardKeep("Party list", false);
  assert.match(html, /<button type="button" class="primary" data-attach-reply="leaf"/);
  assert.match(html, /Add to open Leaf/);
  assert.match(html, /Save as new note/);
  assert.match(html, /Copy/);
});

test("a note API without an open Leaf keeps the note action first", () => {
  const c = loadCards();
  withContext(c, true);
  const html = c.replyCardKeep("Party list", false);
  assert.doesNotMatch(html, /Add to open Leaf/);
  assert.match(html, /<button type="button" class="primary" data-attach-reply="note"/);
});

test("a raw body block keeps its own markup inside the card", () => {
  const c = loadCards();
  const html = c.paperussReplyCard({
    title: "CalcuLeaf Grid",
    line: "Insert this table into the open note?",
    html: "<table><tr><td>1</td></tr></table>",
    buttons: ""
  });
  assert.match(html, /<div class="paperuss-reply-card-body"><table><tr><td>1<\/td><\/tr><\/table><\/div>/);
});

test("inserting needs an open note or leaf", () => {
  const c = loadCards();
  assert.equal(c.replyCardCaps().canInsert, false, "nothing is open, so no insert button");
  c.window._paperussContext = { get: () => ({ activeNote: true }) };
  assert.equal(c.replyCardCaps().canInsert, true, "an open note takes the insert");
});

test("a skill action keeps the primary button and the keep row is secondary", () => {
  const c = loadCards();
  withContext(c, true);
  c.window._paperussContext = {
    get: () => ({ activeNote: true, activeLeaf: true, leafType: "richtext", noteTitle: "Untitled Note" })
  };
  c.addTaskFromAi = () => ({ ok: true });
  c.addCalendarEventFromAi = () => ({ ok: true });
  const caps = c.replyCardCaps();
  assert.equal(caps.canTask, true, "the task action is offered when the task API exists");
  assert.equal(caps.canEvent, true, "the event action is offered when the calendar API exists");
  const html = c.replyCardKeep("Party list", true);
  assert.doesNotMatch(html, /class="primary"/, "the skill action stays the only primary button");
});
