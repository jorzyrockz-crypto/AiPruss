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

// ------------------------------------------------- v2 crumbs (PR E) ----------
// Double-click chip editing and paste-to-chip conversion. The matcher is the
// one piece of real logic here, so it is vm-loaded from the actual bundle
// source with stubbed note state - hand-copied logic would prove nothing.

function matchSlice() {
  const start = EDITOR.indexOf("function paperussChipCitationMatch");
  assert.ok(start > 0, "the paste matcher must exist");
  const end = EDITOR.indexOf("function paperussUnwrapCitationChip", start);
  assert.ok(end > start, "matcher must precede the unwrap helper");
  return EDITOR.slice(start, end).replace(/\r/g, "");
}

function loadMatcher(refs, surnamesImpl) {
  const vm = require("node:vm");
  const ctx = {
    notes2: [{ id: "n1", title: "T", references: refs }],
    state2: { currentId: "n1" },
    window: {},
  };
  if (surnamesImpl !== null) ctx.window._paperussCitations = { surnames: surnamesImpl };
  vm.createContext(ctx);
  vm.runInContext(matchSlice() + "\nthis.MATCH = paperussChipCitationMatch;", ctx);
  return ctx.MATCH;
}

const REF_GARCIA = { authors: "García, Miguel.", year: "2024", doi: "10.1234/g" };
const REF_REYES = { authors: "Reyes, A.; Cruz, C.", year: "2021" };

test("a bare parenthetical citation matches a stored reference", () => {
  const MATCH = loadMatcher([REF_GARCIA, REF_REYES], (a) =>
    String(a).split(";").map((p) => p.split(",")[0].trim().toLowerCase()).filter(Boolean)
  );
  const hit = MATCH("(García et al., 2024)");
  assert.ok(hit, "et al. form must match");
  assert.equal(hit.ref, REF_GARCIA);
  assert.equal(hit.year, "2024");
  assert.equal(hit.text, "(García et al., 2024)");
  const hit2 = MATCH("(Reyes & Cruz, 2021)");
  assert.ok(hit2, "ampersand pair must match");
  assert.equal(hit2.ref, REF_REYES);
});

test("the matcher refuses anything that is not one citable parenthetical", () => {
  const MATCH = loadMatcher([REF_GARCIA], (a) => String(a).split(",")[0].trim().toLowerCase());
  assert.equal(MATCH("(García et al., 2020)"), null, "year mismatch");
  assert.equal(MATCH("(Smith, 2024)"), null, "unknown surname");
  assert.equal(MATCH("(García, 2024) and (Reyes, 2021)"), null, "two citations");
  assert.equal(MATCH("(García)"), null, "no year");
  assert.equal(MATCH("(García, n.d.)"), null, "non-numeric year");
  assert.equal(MATCH("García et al., 2024"), null, "no parentheses");
  assert.equal(MATCH("10.1234/garcia"), null, "DOI text is the picker's job");
  assert.equal(MATCH(""), null);
  assert.equal(MATCH(null), null);
});

test("the matcher falls back to raw author splitting without the engine", () => {
  const MATCH = loadMatcher([REF_REYES], null);
  const hit = MATCH("(Reyes and Cruz, 2021)");
  assert.ok(hit, "authors fallback must still match");
  assert.equal(hit.ref, REF_REYES);
  assert.equal(loadMatcher([], null)("(Reyes, 2021)"), null, "no references, no match");
});

test("double-click opens the chip menu wired to the live node", () => {
  const at = EDITOR.indexOf('ed.addEventListener("dblclick"');
  assert.ok(at > 0, "the editor must listen for chip double-clicks");
  const body = EDITOR.slice(at, at + 320);
  assert.match(body, /e\.target\.closest\?\.\("\.paperuss-citation-chip"\)/);
  assert.match(body, /if \(chip\) \{ e\.preventDefault\(\); paperussOpenChipMenu\(chip\); \}/);
});

test("label editing touches only the display label, never the key or status", () => {
  const start = EDITOR.indexOf("function paperussOpenChipMenu");
  const end = EDITOR.indexOf("function paperussInsertPastedCitationChip", start);
  assert.ok(start > 0 && end > start, "the chip menu must exist");
  const body = EDITOR.slice(start, end).replace(/\r/g, "");
  assert.match(body, /prompt\("Citation label:", current\)/);
  assert.match(body, /chipEl\.setAttribute\("data-cite-label", v\);/);
  assert.match(body, /chipEl\.setAttribute\("aria-label", "Citation " \+ v\);/);
  assert.ok(!body.includes("data-cite-key"), "the key is engine-owned and must not be edited");
  assert.ok(!body.includes("data-cite-status"), "verification status is engine-owned");
  // two-step unlink: arm, confirm, then unwrap
  assert.match(body, /unlinkBtn\.dataset\.armed !== "1"/);
  assert.match(body, /unlinkBtn\.textContent = "Confirm unlink";/);
  assert.match(body, /paperussUnwrapCitationChip\(chipEl, null\);/);
  // the menu closes on Escape and on outside clicks
  assert.match(body, /ev\.key === "Escape"/);
  assert.match(body, /if \(!host\.contains\(ev\.target\)\) close\(\);/);
});

test("unlink turns the chip back into plain text and persists", () => {
  const start = EDITOR.indexOf("function paperussUnwrapCitationChip");
  const end = EDITOR.indexOf("function paperussOpenChipMenu", start);
  assert.ok(start > 0 && end > start, "the unwrap helper must exist");
  const body = EDITOR.slice(start, end).replace(/\r/g, "");
  assert.match(body, /chipEl\.parentNode\.replaceChild\(document\.createTextNode\(label \+ " "\), chipEl\);/);
  assert.match(body, /handleBodyInput\(\)/);
});

test("pasting a citable parenthetical inserts a chip with an Undo", () => {
  const plainAt = EDITOR.indexOf('const plain = e.clipboardData.getData("text/plain");');
  const richAt = EDITOR.indexOf("if (rich) {", plainAt);
  assert.ok(plainAt > 0 && richAt > plainAt, "paste handler shape");
  const between = EDITOR.slice(plainAt, richAt);
  assert.match(between, /const cited = plain \? paperussChipCitationMatch\(plain\) : null;/);
  assert.match(between, /if \(paperussInsertPastedCitationChip\(cited\)\) return;/);
  assert.match(between, /insertNormalizedPaste\(normalizePlainPaste\(cited\.text\)\);/);
  // the conversion toast offers Undo by insert id and restores the original text
  const start = EDITOR.indexOf("function paperussInsertPastedCitationChip");
  const end = EDITOR.indexOf("async function paperussFileReferenceFromHit", start);
  assert.ok(start > 0 && end > start, "the paste-chip helper must exist");
  const body = EDITOR.slice(start, end).replace(/\r/g, "");
  assert.match(body, /toast\("Pasted citation became a chip"/);
  assert.match(body, /\[data-cite-insert-id="' \+ res\.iid \+ '"\]/);
  assert.match(body, /paperussUnwrapCitationChip\(chip, match\.text\)/);
  assert.match(body, /actionLabel: "Undo", tone: "info", duration: 9000/);
});

test("the chip API grows additively with the v2 crumbs", () => {
  assert.match(EDITOR, /window\._paperussCitationChips = \{/);
  assert.match(EDITOR, /open: paperussOpenCitationPicker/);
  assert.match(EDITOR, /insert: paperussInsertCitationChip/);
  assert.match(EDITOR, /buildHtml: paperussBuildCitationChipHtml/);
  assert.match(EDITOR, /fileFromHit: paperussFileReferenceFromHit/);
  assert.match(EDITOR, /chipMenu: paperussOpenChipMenu/);
  assert.match(EDITOR, /matchPastedCitation: paperussChipCitationMatch/);
});
