const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// Citation chips - CITATION-CHIP-SPEC.md PR A (chip markup + picker + caret
// insert). The chip must be storage-stable: a data-attribute span with no
// ephemeral state, so it survives sanitizeForStorage, print recomposition,
// and page refreshes by construction. These pins also guard the additive
// contract with bundle-13's reference engine (old export keys must remain)
// and the PR #17 lesson: live-node re-queries, never captured references.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const DOI = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");
const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");

function pickerSlice() {
  const start = EDITOR.indexOf("function paperussOpenCitationPicker");
  assert.ok(start > 0, "the picker must exist");
  const end = EDITOR.indexOf("window._paperussCitationChips = {", start);
  assert.ok(end > start, "the picker must precede the public API export");
  return EDITOR.slice(start, end);
}

// ------------------------------------------------------------ chip markup ---
test("the chip is a storage-stable data-attribute span", () => {
  assert.match(EDITOR, /'<span class="paperuss-citation-chip"'/);
  assert.match(EDITOR, /data-cite-key="' \+ esc\(key\)/);
  assert.match(EDITOR, /data-cite-label="' \+ esc\(label\)/);
  assert.match(EDITOR, /data-cite-status="' \+ status/);
  assert.match(EDITOR, /contenteditable="false"/);
  // the unique insert id exists only to place the caret after insertion
  assert.match(EDITOR, /data-cite-insert-id="' \+ iid/);
  // label + key come from the shared reference engine, with offline fallbacks
  assert.match(EDITOR, /api\.formatInText\(ref, "apa", 0\)/);
  assert.match(EDITOR, /api\.paperKey\(ref\)/);
  assert.match(EDITOR, /key = "doi:" \+ String\(ref\.doi\)\.toLowerCase\(\)/);
});

test("insertion goes through insertHTMLAtCaret and re-queries the live node", () => {
  // inline insert: no trailing empty paragraph
  assert.match(EDITOR, /insertHTMLAtCaret\(built\.html, \{ ensureTrailingParagraph: false \}\)/);
  // PR #17 lesson: the caret fix re-queries by insert id ...
  assert.match(EDITOR, /document\.querySelector\('\[data-cite-insert-id="' \+ built\.iid \+ '"\]'\)/);
  // ... and lands after the chip's trailing space when the node is still live
  assert.match(EDITOR, /r\.setStartAfter\(chip\.nextSibling \|\| chip\)/);
  // the chip html ends with a plain space so writing continues naturally
  assert.match(EDITOR, /esc\(label\) \+ "<\/span> "/);
});

test("chips survive the storage sanitizers", () => {
  // sanitizeForStorage strips contenteditable only from table cells, never spans
  assert.match(EDITOR, /cell\.removeAttribute\("contenteditable"\)/);
  // the XSS layer's strip list removes media/form tags - never span
  const m = EDITOR.match(/querySelectorAll\("(script,noscript[^"]+)"\)/);
  assert.ok(m, "the XSS strip list must exist");
  assert.doesNotMatch(m[1], /(^|,)span(,|$)/);
  assert.doesNotMatch(m[1], /\bcite\b/);
});

// --------------------------------------------------------- reference files ---
test("the picker files references through _paperussDoi.file with an explicit note", () => {
  assert.match(EDITOR, /const api = window\._paperussDoi \|\| \{\};/);
  assert.match(EDITOR, /await api\.file\(hit\.doi, \{ note: note \}\)/);
  // a duplicate DOI reuses the existing entry instead of failing the insert
  assert.match(EDITOR, /res\.duplicate && res\.entry/);
  // offline / engine-not-loaded never throws into the editor
  assert.match(EDITOR, /Crossref lookup failed - you appear to be offline\./);
  assert.match(EDITOR, /The reference engine is still loading/);
});

test("the picker degrades gracefully and stays dismissible", () => {
  const body = pickerSlice();
  // backdrop + Escape + button all close it, and the listener is removed
  assert.match(body, /host\.addEventListener\("mousedown", \(e\) => \{ if \(e\.target === host\) close\(\); \}\)/);
  assert.match(body, /if \(e\.key === "Escape"\) \{ e\.stopPropagation\(\); e\.preventDefault\(\); close\(\); \}/);
  assert.match(body, /document\.removeEventListener\("keydown", onKey, true\)/);
  // Enter inserts the first result; remote search is debounced + sequence-guarded
  assert.match(body, /if \(e\.key === "Enter"\)/);
  assert.match(body, /setTimeout\(\(\) => \{ runRemoteSearch\(ql\); \}, 350\)/);
  assert.match(body, /if \(seq !== searchSeq\) return;/);
  // DOI paste detection: a 10.x suffix gets its own resolve row, no search
  assert.match(body, /ql\.match\(\/10\\\.\\d\{4,9\}\\\/\\S\+\/\)/);
  // no Note, no picker
  assert.match(body, /toast\("Open a Note first, then insert a citation\."/);
});

// ------------------------------------------------------------- public APIs ---
test("bundle-13 exports are extended additively - old keys all remain", () => {
  // The new keys use safe-typeof guards: tests/prose.test.js evals a slice of
  // bundle-13 that contains the _paperussCitations export line but not
  // formatInTextCitation's definition, and a bare reference would throw there.
  // The tail is intentionally unpinned: later PRs may append additive keys
  // (PR B added entryHtml) - the bibliography suite pins those instead.
  assert.match(
    DOI,
    /window\._paperussCitations = \{ audit: auditCitations, surnames: citationSurnameList, addFromCitation: addReferenceFromCitation, removeReference, evidence: documentEvidence, formatInText: typeof formatInTextCitation === "function" \? formatInTextCitation : undefined, paperKey: normalizePaperKey/
  );
  assert.match(
    DOI,
    /census: doiCensus, search: typeof searchAcademicPapers === "function" \? searchAcademicPapers : undefined \};/
  );
  for (const key of ["audit:", "surnames:", "addFromCitation:", "removeReference", "evidence:"]) {
    assert.ok(DOI.includes(key), `old export key ${key} must remain`);
  }
  for (const key of ["lookup:", "compare:", "verifyList:", "normalize:", "extract:", "pull:", "file:"]) {
    assert.ok(DOI.includes(key), `old _paperussDoi key ${key} must remain`);
  }
});

test("the picker and builder are exposed for the palette and tests", () => {
  assert.match(EDITOR, /window\._paperussCitationChips = \{/);
  assert.match(EDITOR, /open: paperussOpenCitationPicker/);
  assert.match(EDITOR, /insert: paperussInsertCitationChip/);
  assert.match(EDITOR, /buildHtml: paperussBuildCitationChipHtml/);
});

test("the command palette offers Insert Citation at Caret", () => {
  assert.match(
    EDITOR,
    /\{ id: "cite_insert", title: "Insert Citation at Caret", badge: "Research", icon: "quote", action: \(\) => window\._paperussCitationChips\?\.open\(\) \}/
  );
});

// ------------------------------------------------------------------- style ---
test("chips are subtle on screen and invisible in print", () => {
  assert.match(CSS, /\.paperuss-citation-chip \{\s*background: rgba\(49, 90, 69, 0\.08\);/);
  assert.match(CSS, /@media print \{\s*\.paperuss-citation-chip \{\s*background: transparent !important;/);
  assert.match(CSS, /\.paperuss-citation-chip[\s\S]{0,500}?white-space: normal;/);
});
