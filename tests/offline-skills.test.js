const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "latin1");

function loadOffline() {
  const start = bundle.indexOf("  /* ===== Works without a model");
  assert.ok(start > 0, "the offline block must exist");
  const end = bundle.indexOf("  function aiMarkdownToEditorHtml(", start);
  assert.ok(end > start, "the offline block must end before the markdown engine");
  const code = bundle.slice(start, end).replace(/\r/g, "");
  const ctx = {
    window: {},
    console: console,
    Date: Date,
    paperussReplyCard: () => "",
    replyCardBtn: () => "",
    ACTIONS: {},
    notify: () => {},
    addMessage: () => {},
    renderMessages: () => {},
    saveCurrentThread: () => {}
  };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx.window.__paperussOffline;
}

const OFFLINE = loadOffline();

test("the offline block exports its skills", () => {
  ["tidyHtml", "cleanHeadings", "findReplace", "parseDate", "extractTasks", "extractDates", "extractSummary", "run"].forEach((name) => {
    assert.equal(typeof OFFLINE[name], "function", name + " must be a function");
  });
});

test("tidy fixes spacing and leaves tags alone", () => {
  const out = OFFLINE.tidyHtml('<p style="margin:  0">Hello  world ,  again ...</p>');
  assert.match(out.html, /<p style="margin:  0">/, "a tag must not be edited");
  assert.ok(out.html.includes("Hello world, again\u2026"), "text must be tidied: " + out.html);
  assert.equal(out.changes, 1);
});

test("tidy reports nothing when the text is clean", () => {
  const out = OFFLINE.tidyHtml("<p>Fine text.</p>");
  assert.equal(out.changes, 0);
  assert.equal(out.html, "<p>Fine text.</p>");
});

test("clean headings starts at level one and never jumps", () => {
  const out = OFFLINE.cleanHeadings("<h1>One</h1><p>x</p><h3>Three</h3><h5>Five</h5>");
  assert.ok(out.html.includes("<h1>One</h1>"));
  assert.ok(out.html.includes("<h2>Three</h2>"), "h3 after h1 becomes h2: " + out.html);
  assert.ok(out.html.includes("<h3>Five</h3>"), "h5 after h2 becomes h3: " + out.html);
  assert.equal(out.changed, 2);
});

test("find and replace never edits a tag and can stop at the first match", () => {
  const html = '<p class="note">cat and cat</p>';
  const all = OFFLINE.findReplace(html, "cat", "dog", true);
  assert.equal(all.count, 2);
  assert.equal(all.html, '<p class="note">dog and dog</p>');
  const first = OFFLINE.findReplace(html, "cat", "dog", false);
  assert.equal(first.count, 1);
  assert.equal(first.html, '<p class="note">dog and cat</p>');
  const inTag = OFFLINE.findReplace(html, "note", "x", true);
  assert.equal(inTag.count, 0, "a class name must not be replaced");
});

test("dates resolve against today and never go backwards", () => {
  assert.equal(OFFLINE.parseDate("due 2026-12-20", "2026-12-13"), "2026-12-20");
  assert.equal(OFFLINE.parseDate("20 Dec", "2026-12-13"), "2026-12-20");
  assert.equal(OFFLINE.parseDate("Dec 20", "2026-12-13"), "2026-12-20");
  assert.equal(OFFLINE.parseDate("tomorrow", "2026-12-13"), "2026-12-14");
  assert.equal(OFFLINE.parseDate("5 Jan", "2026-12-13"), "2027-01-05", "a passed date rolls to next year");
  assert.equal(OFFLINE.parseDate("no date here", "2026-12-13"), "");
});

test("task lines are found and repeated lines are dropped", () => {
  const tasks = OFFLINE.extractTasks("- [ ] Draft the letter\nTODO: call Ana by Dec 20\n- [ ] Draft the letter\nJust a plain sentence.", "2026-12-13");
  assert.equal(tasks.length, 2, JSON.stringify(tasks));
  assert.equal(tasks[0].title, "Draft the letter");
  assert.equal(tasks[1].title, "call Ana by Dec 20");
  assert.equal(tasks[1].dueDate, "2026-12-20", "a due phrase must set the date");
});

test("dated lines become events with a clock time", () => {
  const events = OFFLINE.extractDates("Team review on 2026-12-20 at 2:00 pm\nNo date here.", "2026-12-13");
  assert.equal(events.length, 1);
  assert.equal(events[0].start, "2026-12-20T14:00:00");
  assert.match(events[0].title, /Team review/);
});

test("the extract takes the first sentence of each paragraph", () => {
  const lines = OFFLINE.extractSummary("<h2>Title</h2><p>The first paragraph starts here and ends. Second sentence stays out.</p><p>Another paragraph adds one more sentence.</p>");
  assert.deepEqual(lines, ["The first paragraph starts here and ends.", "Another paragraph adds one more sentence."]);
});

test("every model skill with an offline twin names a real skill", () => {
  const twins = OFFLINE.twins;
  assert.equal(twins.rewrite, "tidy");
  assert.equal(twins.summarize, "offline_summary");
  assert.equal(twins.action_items, "offline_tasks");
  assert.equal(twins.extract_schedules, "offline_dates");
  Object.keys(twins).forEach((key) => {
    assert.ok(String(twins[key]).trim(), key + " needs a twin");
  });
});

test("the six offline skills are in the action table and marked offline", () => {
  const wanted = ["tidy", "clean_headings", "find_replace", "offline_summary", "offline_tasks", "offline_dates"];
  wanted.forEach((id) => {
    const at = bundle.indexOf("    " + id + ":{");
    assert.ok(at > 0, id + " must be in the action table");
    const line = bundle.slice(at, bundle.indexOf("\n", at));
    assert.match(line, /offline:true/, id + " must be marked offline");
  });
});

test("the palette offers the offline commands", () => {
  ["/tidy", "/headings", "/replace", "/extract", "/extract-tasks", "/extract-dates"].forEach((cmd) => {
    assert.ok(bundle.includes('cmd:"' + cmd + '"'), cmd + " must be in the palette");
  });
});
