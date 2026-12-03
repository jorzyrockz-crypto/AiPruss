const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Local prose analysis: the honest, offline alternative to asking a model to
// judge whether writing is clear. These tests pin the arithmetic and the
// sentence splitting, because a splitter that breaks on "e.g." marks the wrong
// sentences and the numbers become fiction.

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function loadProse() {
  const start = BUNDLE.indexOf("  const PROSE = (function () {");
  assert.ok(start > 0, "PROSE module not found");
  const end = BUNDLE.indexOf("PROSE.install();", start);
  assert.ok(end > start);
  const src = BUNDLE.slice(start, end).replace(/\r/g, "");
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.PROSE = PROSE;", ctx);
  return ctx.PROSE;
}

const PROSE = loadProse();

test("HTML is stripped without splitting words", () => {
  const plain = PROSE.plain("<p>Hello <strong>there</strong>, world &amp; all.</p>");
  assert.equal(plain, "Hello there , world & all.");
  assert.ok(!/[<>]/.test(PROSE.plain("<p>x</p><script>y()</script>")));
});

test("abbreviations and decimals do not split sentences", () => {
  // Compared as a joined string: arrays built inside a vm have a different
  // prototype, so deepEqual would fail on identity rather than content.
  assert.equal(
    PROSE.sentences("See Fig. 3 for details. The mean was 2.5 in 2024. Results, e.g. latency, improved.").join("|"),
    ["See Fig. 3 for details.", "The mean was 2.5 in 2024.", "Results, e.g. latency, improved."].join("|")
  );
  assert.equal(PROSE.sentences("Reyes et al. reported a gain. Castro agreed.").length, 2);
  assert.equal(PROSE.sentences("Dr. Cruz wrote it.").join("|"), "Dr. Cruz wrote it.");
});

test("syllables are counted well enough for a grade band", () => {
  assert.equal(PROSE.syllables("the"), 1);
  assert.equal(PROSE.syllables("data"), 2);
  assert.ok(PROSE.syllables("methodology") >= 4);
});

test("the grade is a band, not a false precision", () => {
  const simple = PROSE.readingGrade("The cat sat on the mat. It was warm. The sun was out.");
  const dense = PROSE.readingGrade("The methodological operationalisation of institutional frameworks necessitates comprehensive consideration of structural determinants.");
  assert.ok(simple < dense, `simple (${simple}) must score below dense (${dense})`);
  assert.equal(PROSE.readingGrade(""), null);
});

test("passive constructions are found, actives are not", () => {
  const passive = PROSE.analyse("<p>The data was collected in 2024.</p>");
  assert.equal(passive.passiveCount, 1);
  assert.match(passive.passiveExamples[0], /was collected/);
  // Adverbs between the auxiliary and the participle still count.
  assert.equal(PROSE.analyse("<p>It has been carefully reviewed.</p>").passiveCount, 1);
  assert.equal(PROSE.analyse("<p>The committee collected the data in 2024.</p>").passiveCount, 0);
  assert.equal(PROSE.analyse("<p>The results are consistent with prior work.</p>").passiveCount, 0);
});

test("hedges and nominalisations are counted, not judged", () => {
  const res = PROSE.analyse("<p>It is perhaps somewhat unclear whether the implementation was effective.</p>");
  assert.ok(res.hedgeCount >= 2, `expected hedges, got ${res.hedgeCount}`);
  assert.ok(res.nominalisations >= 1, `expected nominalisations, got ${res.nominalisations}`);
  assert.match(res.nominalExamples.join(","), /implementation/);
});

test("repeated openings are detected", () => {
  const res = PROSE.analyse("<p>The study ran. The study failed. The study ended. It was late.</p>");
  assert.ok(res.repeatedOpeners.some(([k]) => k === "the study"), JSON.stringify(res.repeatedOpeners));
});

test("long sentences are counted at the documented threshold", () => {
  const long = "word ".repeat(25).trim();
  const short = "A short sentence.";
  const res = PROSE.analyse(`<p>${short} ${long}.</p>`);
  assert.equal(res.longSentences, 1);
  assert.equal(res.longestSentence, 25);
});

test("notes describe shape without claiming authorship", () => {
  const res = PROSE.analyse("<p>The data was collected. " + "word ".repeat(26) + ".</p>");
  const text = PROSE.notes(res).map((n) => n.text).join(" ");
  assert.match(text, /passive/i);
  assert.match(text, /over 24 words/);
  assert.doesNotMatch(text, /AI|generated|authorship/i, "structure is not evidence of authorship");
});

test("an empty document says so rather than reporting zeroes as a finding", () => {
  const res = PROSE.analyse("<p></p>");
  assert.equal(res.words, 0);
  assert.equal(PROSE.notes(res)[0].text, "Nothing to read yet.");
});

// ------------------------------------------------------------ citations ---
// A thesis fails on a citation that names a source with no entry, or an entry
// nothing cites. Both are text matching, so they are checked locally. The
// finding is "unverified", never "fake": a name missing from one note's list
// says nothing about whether the source exists.
function loadCitations() {
  const start = BUNDLE.indexOf("  function citationSurnameList(");
  assert.ok(start > 0, "citation audit not found");
  const end = BUNDLE.indexOf("  function formatReferenceEntryHtml(", start);
  const src = BUNDLE.slice(start, end).replace(/\r/g, "") +
    '\nfunction normalizePaperKey(r){return [r.title, r.year].join("|").toLowerCase();}';
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.audit = auditCitations; this.surnames = citationSurnameList;", ctx);
  return ctx;
}

const CITE = loadCitations();
const refs = [
  { authors: "Reyes, A. B.", year: 2019, title: "Coastal change" },
  { authors: "Cruz, C.; Santos, D.", year: 2021, title: "Emissions" },
  { authors: "Lim, E.", year: 2015, title: "Never cited anywhere" }
];

test("surnames are extracted from the shapes reference lists actually use", () => {
  assert.equal(CITE.surnames("Reyes, A. B.").join(","), "reyes");
  assert.equal(CITE.surnames("Cruz, C.; Santos, D.").join(","), "cruz,santos");
  assert.equal(CITE.surnames("Reyes and Cruz").join(","), "reyes,cruz");
  assert.equal(CITE.surnames("Cruz et al.").join(","), "cruz");
});

test("a matching citation is accepted and marks its entry as cited", () => {
  const r = CITE.audit({ references: [refs[0]] }, "<p>Documented elsewhere (Reyes, 2019).</p>");
  assert.equal(r.unverified.length, 0, JSON.stringify(r.unverified));
  assert.equal(r.uncited.length, 0);
  assert.equal(r.ok, true);
});

test("a citation with no entry is reported as unverified, not as fake", () => {
  const r = CITE.audit({ references: [refs[0]] }, "<p>A claim rests on (Dela Cruz, 2022).</p>");
  assert.equal(r.unverified.length, 1);
  assert.match(r.unverified[0].reason, /no entry in this note matches/);
  assert.doesNotMatch(r.unverified[0].reason, /fake|fabricat|invalid/i);
});

test("a year mismatch is distinguished from a missing source", () => {
  const r = CITE.audit({ references: [refs[0]] }, "<p>Earlier work (Reyes, 2020) disagreed.</p>");
  assert.equal(r.unverified.length, 1);
  assert.match(r.unverified[0].reason, /entry says 2019, citation says 2020/);
});

test("an entry nothing cites is reported separately", () => {
  const r = CITE.audit({ references: refs }, "<p>(Reyes, 2019) and (Cruz et al., 2021).</p>");
  assert.equal(r.uncited.length, 1);
  assert.equal(r.uncited[0].authors, "Lim, E.");
});

test("numeric citations resolve by position or are flagged", () => {
  const r = CITE.audit({ references: refs }, "<p>Prior work [1] and [2] agrees.</p><p>Also see [7].</p>");
  assert.equal(r.unverified.length, 1);
  assert.match(r.unverified[0].reason, /\[7\] has no entry at that position/);
});

test("parenthetical prose is not mistaken for a citation", () => {
  const r = CITE.audit({ references: refs }, "<p>The sample (n = 120) was small (see above).</p>");
  assert.equal(r.citationCount, 0);
  assert.equal(r.unverified.length, 0);
});

test("a note with no reference list and no citations is clean, not alarming", () => {
  const r = CITE.audit({ references: [] }, "<p>Plain prose with no citations at all.</p>");
  assert.equal(r.ok, true);
  assert.equal(r.entryCount, 0);
});
