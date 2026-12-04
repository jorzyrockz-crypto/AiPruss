const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

// Citation PR B - the References section in print/PDF composition
// (CITATION-CHIP-SPEC.md M2). The section is injected once, inside the
// composeDocumentPages split callback - the only caller of
// splitContentIntoPages in the repo - so screen Print View, the detached
// print sheet, and every composition consumer stay in sync. The builder is a
// pure function: it never mutates the note and never rewrites chip labels
// (stored chips keep APA-style labels so auditCitations keeps matching and
// print write-back stays honest). These tests load the real builder source
// into a vm (the prose.test.js pattern) and exercise the ordering rules.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const DOI = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");
const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");

function builderSource() {
  const start = EDITOR.indexOf("function paperussReferencesSectionHtml");
  assert.ok(start > 0, "the references-section builder must exist");
  const end = EDITOR.indexOf("window._paperussCitationChips = {", start);
  assert.ok(end > start, "builder must sit before the public API export");
  return EDITOR.slice(start, end);
}

function loadBuilder(citeApi) {
  const ctx = {
    window: { _paperussCitations: citeApi },
    esc: (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
    getActiveLeaf: (n) => (n && Array.isArray(n.leaves) ? n.leaves.find((l) => l.id === n.activeLeafId) : null),
  };
  vm.createContext(ctx);
  vm.runInContext(builderSource(), ctx);
  return ctx;
}

const paperKey = (r) => (r && r.doi ? "doi:" + String(r.doi).toLowerCase() : "title:" + String((r && r.title) || "").toLowerCase());
const entryHtml = (r, style, i) =>
  '<li data-ref-key="' + paperKey(r) + '" data-style="' + style + '" data-idx="' + i + '">ENTRY</li>';
const CITE = { paperKey, entryHtml };

const refA = { authors: "Alvarez, A.", year: 2020, title: "Alpha", doi: "10.1/a" };
const refB = { authors: "Baker, B.", year: 2021, title: "Beta", doi: "10.1/b" };
const refC = { authors: "Chen, C.", year: 2022, title: "Gamma" };
const chip = (key) => '<span class="paperuss-citation-chip" data-cite-key="' + key + '" contenteditable="false">' + key + "</span>";

function note(overrides) {
  return Object.assign({
    id: "n1",
    activeLeafId: "l1",
    leaves: [{ id: "l1", title: "Body" }],
    references: [],
  }, overrides);
}

// ------------------------------------------------------------ empty cases ---
test("nothing to list yields the empty string", () => {
  const ctx = loadBuilder(CITE);
  // chips but no references at all
  assert.equal(ctx.paperussReferencesSectionHtml(note({ references: [] }), chip("doi:10.1/a")), "");
  // references but no chips and no References leaf
  assert.equal(ctx.paperussReferencesSectionHtml(note({ references: [refA] }), "<p>prose</p>"), "");
});

test("the References leaf itself never gets a second list", () => {
  const ctx = loadBuilder(CITE);
  const n = note({
    leaves: [{ id: "l1", title: "References" }],
    references: [refA],
  });
  assert.equal(ctx.paperussReferencesSectionHtml(n, chip("doi:10.1/a")), "");
});

// -------------------------------------------------------------- ordering ---
test("cited references lead in chip order; uncited follow", () => {
  const ctx = loadBuilder(CITE);
  // stored list order is B, C, A - the bibliography must reorder to cited A,B then C
  const n = note({ references: [refB, refC, refA] });
  const html = ctx.paperussReferencesSectionHtml(n, "<p>a " + chip("doi:10.1/a") + " b " + chip("doi:10.1/b") + "</p>");
  assert.match(html, /data-references-section="1"/);
  const keys = [...html.matchAll(/data-ref-key="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ["doi:10.1/a", "doi:10.1/b", "title:gamma"]);
  const idxs = [...html.matchAll(/data-idx="(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(idxs, [0, 1, 2]);
});

test("biblioIncludeUncited:false prints cited-only", () => {
  const ctx = loadBuilder(CITE);
  const n = note({ references: [refB, refC, refA], biblioIncludeUncited: false });
  const html = ctx.paperussReferencesSectionHtml(n, "<p>a " + chip("doi:10.1/a") + "</p>");
  const keys = [...html.matchAll(/data-ref-key="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ["doi:10.1/a"]);
});

test("duplicate chips list their reference once", () => {
  const ctx = loadBuilder(CITE);
  const n = note({ references: [refA] });
  const html = ctx.paperussReferencesSectionHtml(n, chip("doi:10.1/a") + " and " + chip("doi:10.1/a"));
  const keys = [...html.matchAll(/data-ref-key="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ["doi:10.1/a"]);
});

test("orphan chips still print the bibliography when a References leaf exists", () => {
  const ctx = loadBuilder(CITE);
  const n = note({
    leaves: [{ id: "l1", title: "Body" }, { id: "l2", title: "References" }],
    references: [refC],
  });
  const html = ctx.paperussReferencesSectionHtml(n, "<p>" + chip("doi:10.1/unknown") + "</p>");
  const keys = [...html.matchAll(/data-ref-key="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ["title:gamma"]);
});

// ---------------------------------------------------------------- styles ---
test("IEEE switches the list to ol and passes the style through", () => {
  const ctx = loadBuilder(CITE);
  const n = note({ references: [refA], referenceStyle: "ieee" });
  const html = ctx.paperussReferencesSectionHtml(n, chip("doi:10.1/a"));
  assert.match(html, /<ol class="paperuss-references-list" style="padding-left:22px;">/);
  assert.match(html, /data-style="ieee"/);
  assert.ok(!/<ul /.test(html));
});

test("APA renders an unstyled list and sorts uncited by author", () => {
  const ctx = loadBuilder(CITE);
  const n = note({ references: [refC, { authors: "Aba, Z.", year: 2019, title: "Zed" }, refA] });
  const html = ctx.paperussReferencesSectionHtml(n, chip("doi:10.1/a"));
  assert.match(html, /<ul class="paperuss-references-list" style="list-style:none;padding-left:0;">/);
  const keys = [...html.matchAll(/data-ref-key="([^"]+)"/g)].map((m) => m[1]);
  // cited first, then uncited sorted by author: Aba before Chen
  assert.deepEqual(keys, ["doi:10.1/a", "title:zed", "title:gamma"]);
});

test("a missing entry formatter degrades to plain li text instead of throwing", () => {
  const ctx = loadBuilder({ paperKey });
  const n = note({ references: [refA] });
  const html = ctx.paperussReferencesSectionHtml(n, chip("doi:10.1/a"));
  assert.match(html, /<li>Alvarez, A\. \(2020\)\. Alpha<\/li>/);
});

// ------------------------------------------------------- static contracts ---
test("the injection is the single split callback inside composeDocumentPages", () => {
  assert.match(EDITOR, /if\(rawHtml===undefined\)\{rawHtml=getDocumentBodyHtml\(note\);rawHtml\+=paperussReferencesSectionHtml\(note,rawHtml\);\}/);
  // and it is the only splitContentIntoPages call site
  const sites = EDITOR.match(/splitContentIntoPages\(/g) || [];
  assert.equal(sites.length, 2, "definition + the injected split callback only");
});

test("the composition signature invalidates when references, style, or the flag change", () => {
  assert.match(
    EDITOR,
    /pageContractHash\(JSON\.stringify\(note\.references\|\|\[\]\)\+"\|"\+\(note\.referenceStyle\|\|"apa"\)\+"\|"\+\(note\.biblioIncludeUncited!==false\?"inc":"cited-only"\)\)\]\.join\(":"\);/
  );
  // the LRU lookup honesty.test.js pins must stay byte-identical
  assert.match(EDITOR, /pageCompositionLRU\.get\(pageCompositionSignature\(note\)\)/);
});

test("bundle-13 exports entryHtml additively behind a typeof guard", () => {
  assert.match(
    DOI,
    // Pin the prefix, not the terminator: citation-verification.test.js owns
    // the newest export key (verify), so later additive keys must not break this.
    /paperKey: normalizePaperKey, entryHtml: typeof formatReferenceEntryHtml === "function" \? formatReferenceEntryHtml : undefined/
  );
  for (const key of ["audit:", "surnames:", "addFromCitation:", "removeReference", "evidence:", "formatInText:", "paperKey:"]) {
    assert.ok(DOI.includes(key), `old export key ${key} must remain`);
  }
});

test("the builder never rewrites stored chip labels", () => {
  // deferred IEEE in-text rendering must stay deferred: touching data-cite-label
  // would break auditCitations matching and leak through print write-back
  assert.doesNotMatch(builderSource(), /data-cite-label/);
  assert.doesNotMatch(builderSource(), /note\.references\s*=/);
});

test("references flow rules: heading stays with its list, entries never split", () => {
  assert.match(CSS, /\.paperuss-references-section h1 \{\s*break-after: avoid;/);
  assert.match(CSS, /\.paperuss-references-section \.paperuss-references-list li \{\s*break-inside: avoid;/);
});
