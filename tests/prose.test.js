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
    '\nfunction normalizePaperKey(c){return "title:" + String(c && c.title || "").toLowerCase() + "::" + String(c && c.year || "");}' +
    '\nfunction syncReferencesLeafHtml(){}\nfunction schedulePrimaryPersist(){}' +
    "\nfunction upsertReferenceAndSyncLeaf(note, citation){" +
    "const key=normalizePaperKey(citation);const i=note.references.findIndex(r=>normalizePaperKey(r)===key);" +
    "if(i>=0)return{added:false,index:i};note.references.push(Object.assign({},citation));return{added:true,index:note.references.length-1};}";
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.audit = auditCitations; this.surnames = citationSurnameList; this.ADD = addReferenceFromCitation; this.REMOVE = removeReference; this.evidence = documentEvidence;", ctx);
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

test("the audit counts Crossref-verified entries separately from text matching", () => {
  // PR C: verification is a registry fact stored on the entry, not a text
  // match - the pane badge reads it straight from the flag.
  const r = CITE.audit(
    { references: [{ authors: "Reyes, A. B.", year: 2019, title: "Coastal change", verified: true }, { authors: "Cruz, C.", year: 2021, title: "Emissions" }] },
    "<p>Documented elsewhere (Reyes, 2019), and again later (Cruz, 2021).</p>"
  );
  assert.equal(r.verifiedCount, 1);
  assert.equal(r.unverified.length, 0);
  assert.equal(r.ok, true);
});

// ---------------------------------------------------------- style drift ---
// A long manuscript mixes spellings, capitalises a term inconsistently and
// drifts between tenses. All three are text matching, all three are local.
function loadStyle() {
  const ps = BUNDLE.indexOf("  const PROSE = (function () {");
  const pe = BUNDLE.indexOf("  PROSE.install();", ps);
  const ss = BUNDLE.indexOf("  const STYLE = (function () {");
  const se = BUNDLE.indexOf("  STYLE.install();", ss);
  assert.ok(ps > 0 && ss > ps && se > ss, "PROSE and STYLE must both be present");
  const pctx = { window: {} };
  vm.createContext(pctx);
  vm.runInContext(BUNDLE.slice(ps, pe).replace(/\r/g, "") + "\nthis.PROSE = PROSE;", pctx);
  const sctx = { window: {}, PROSE: pctx.PROSE };
  vm.createContext(sctx);
  vm.runInContext(BUNDLE.slice(ss, se).replace(/\r/g, "") + "\nthis.STYLE = STYLE;", sctx);
  return sctx.STYLE;
}

const STYLE = loadStyle();

test("British and American spellings of the same word are both flagged", () => {
  const res = STYLE.analyse("<p>The organisation grew. The organization expanded. We analyse the data and will analyze it again.</p>");
  const kinds = res.findings.map((f) => f.text).join(" ");
  assert.match(kinds, /organisation.*organization/);
  // "analyse" is matched as written; a plural suffix must not swallow the s.
  assert.match(kinds, /analyse.*analyze/);
});

test("one spelling used consistently is not a finding", () => {
  assert.equal(STYLE.analyse("<p>The organisation grew quickly and the organisation hired.</p>").ok, true);
});

test("a term capitalised inconsistently is flagged once", () => {
  const res = STYLE.analyse("<p>The Intervention reduced errors. The intervention was measured.</p>");
  const cap = res.findings.filter((f) => f.kind === "capitalisation");
  assert.equal(cap.length, 1, JSON.stringify(res.findings));
  assert.match(cap[0].text, /Intervention/);
});

test("sentence-initial capitals are not mistaken for term drift", () => {
  const res = STYLE.analyse("<p>Results improved. Results were checked. The results held.</p>");
  // "Results" only ever appears at a sentence start here, so it is not drift.
  assert.equal(res.findings.filter((f) => f.kind === "capitalisation").length, 0);
});

test("paragraphs that mix past and present equally are called out", () => {
  const html = "<p>" + "The data was collected and it is analysed while the team reports findings. ".repeat(3) + "</p>".repeat(1) +
    "<p>" + "The model was fitted and it is validated while the group measures error. ".repeat(3) + "</p>";
  const res = STYLE.analyse(html);
  assert.ok(res.findings.some((f) => f.kind === "tense"), JSON.stringify(res.findings));
});

test("clean prose produces no findings", () => {
  const res = STYLE.analyse("<p>The study used one method throughout. It reports findings plainly and without variation.</p>");
  assert.equal(res.ok, true);
});

test("a missing citation can be filed as a placeholder without inventing details", () => {
  const note = { references: [], referenceStyle: "apa" };
  const res = CITE.ADD(note, { names: ["dela cruz"], year: "2022", raw: "(Dela Cruz, 2022)" });
  assert.equal(res.added, true);
  const entry = note.references[0];
  assert.equal(entry.authors, "Dela cruz");
  assert.equal(entry.year, "2022");
  // It must not claim a title or DOI it was never given.
  assert.match(entry.title, /needs details/);
  assert.equal(entry.verified, false);
});

test("filing the same citation twice is refused rather than duplicated", () => {
  const note = { references: [], referenceStyle: "apa" };
  CITE.ADD(note, { names: ["reyes"], year: "2019" });
  const again = CITE.ADD(note, { names: ["reyes"], year: "2019" });
  assert.equal(again.added, false);
  assert.match(again.reason, /already in the list/);
  assert.equal(note.references.length, 1);
});

test("a citation naming no author is not filed under a made-up name", () => {
  const note = { references: [], referenceStyle: "apa" };
  const res = CITE.ADD(note, { names: [], year: "2020" });
  assert.equal(res.added, false);
  assert.equal(note.references.length, 0);
});

test("an uncited entry can be removed and the removal is reported", () => {
  const note = { references: [{ authors: "Lim, E.", year: 2015, title: "Unused" }], referenceStyle: "apa" };
  const res = CITE.REMOVE(note, note.references[0]);
  assert.equal(res.removed, true);
  assert.equal(note.references.length, 0);
  // Removing something absent changes nothing and says so.
  assert.equal(CITE.REMOVE(note, { authors: "Lim, E.", year: 2015, title: "Unused" }).removed, false);
});

// ------------------------------------------ what the model is told it saw ---
// A truncated context used to be cut at the tail with a one-line marker, so a
// reference list at the end vanished and the assistant answered "there are no
// DOIs in this document" while the reader was looking at two of them.
function loadContextBlock() {
  const i = BUNDLE.indexOf("  function buildLeafContextBlock(");
  assert.ok(i > 0, "buildLeafContextBlock not found");
  const j = BUNDLE.indexOf("  function trimText(", i);
  // The census helper is defined elsewhere in the bundle; give the slice the
  // same shape it would find at runtime rather than reaching across the file.
  const census = loadDoi().census;
  const ctx = { doiCensus: census };
  vm.createContext(ctx);
  vm.runInContext(BUNDLE.slice(i, j).replace(/\r/g, "") + "\nthis.build = buildLeafContextBlock;", ctx);
  return ctx.build;
}

const buildBlock = loadContextBlock();

test("a short document is passed through untouched and marked complete", () => {
  const r = buildBlock({ title: "t", text: "Short body.", limit: 1000 });
  assert.equal(r.truncated, false);
  assert.equal(r.leafText, "Short body.");
  assert.equal(r.omittedChars, undefined);
});

test("a long document keeps both its head and its tail", () => {
  const doc = "HEAD".repeat(2500) + "MIDDLE".repeat(5000) + "doi:10.1007/s40299-023-00718-0";
  const r = buildBlock({ title: "Proposal", text: doc, limit: 18000 });
  assert.equal(r.truncated, true);
  assert.ok(r.leafText.startsWith("HEAD"), "the opening must survive");
  assert.match(r.leafText, /10\.1007\/s40299-023-00718-0/, "the reference list at the end must survive");
  assert.equal(r.includedChars, 18000);
  assert.equal(r.totalChars, doc.length);
  assert.equal(r.omittedChars, doc.length - 18000);
});

test("a Leaf longer than the old 50k adapter cap reports its true size", () => {
  // The app adapter used to slice the Leaf body at 50,000 characters before
  // this block ever saw it, so a longer Leaf was told to the model as exactly
  // "50000 characters" and the DOI census only counted the first slice. The
  // adapter now passes the body through uncapped; the block must report the
  // true totals of whatever it receives.
  const doc = "word ".repeat(20000) + "doi:10.1007/s40299-023-00718-0";
  assert.ok(doc.length > 50000, "the fixture must outgrow the old adapter cap");
  const r = buildBlock({ title: "Long", text: doc, limit: 18000 });
  assert.equal(r.totalChars, doc.length);
  assert.equal(r.headChars, 12600);
  assert.equal(r.tailChars, 5400);
  assert.equal(r.omittedChars, doc.length - 18000);
  assert.match(r.leafText, new RegExp(`this text is ${doc.length} characters`));
  assert.ok(r.leafText.includes("10.1007/s40299-023-00718-0"), "the closing DOI must survive");
});

test("truncation is stated in the text, not implied", () => {
  const r = buildBlock({ title: "t", text: "x".repeat(5000), limit: 1000 });
  assert.match(r.leafText, /PARTIAL VIEW/);
  assert.match(r.leafText, /Do not state that something is absent/);
  assert.match(r.leafText, /middle/, "the omitted span must be described");
});

test("the budget is respected even when it is tiny", () => {
  const r = buildBlock({ title: "t", text: "y".repeat(10000), limit: 10 });
  assert.ok(r.leafText.length < 2000, "a floor stops a runaway marker from dwarfing the text");
  assert.equal(r.truncated, true);
});

test("the system prompt forbids presenting a partial view as complete", () => {
  const start = BUNDLE.indexOf("function actionSystem(");
  const body = BUNDLE.slice(start, BUNDLE.indexOf("\n  }", start));
  assert.match(body, /CONTEXT HONESTY/);
  assert.match(body, /Never claim a/);
  assert.match(body, /contextCoverage\.truncated/);
});

test("chapter outlines read the field the editor actually writes", () => {
  const start = BUNDLE.indexOf("function collectChapterOutlineAndText");
  const body = BUNDLE.slice(start, BUNDLE.indexOf("return {", start));
  assert.match(body, /documentModel\?\.bodyHtml/, "bodyHtml is where the body lives");
  assert.doesNotMatch(body, /lf\.content \|\| lf\.documentModel\?\.html/, "content is not the body field");
});

test("evidence counts find DOIs the assistant might deny", () => {
  const ev = CITE.evidence("Wang, Q. (2024). https://doi.org/10.1007/s40299-023-00718-0 and 10.1596/34606, plus (Reyes, 2019).");
  assert.equal(ev.dois.length, 2, JSON.stringify(ev.dois));
  assert.equal(ev.hasDoi, true);
  assert.ok(ev.citations >= 1);
  assert.ok(ev.years.includes("2019"));
  assert.equal(CITE.evidence("No identifiers here at all.").hasDoi, false);
});

// The system prompt is built by string concatenation. A missing "+" after a
// rule silently turns the rest of the chain into dead expressions, so the
// assistant loses every instruction after that point while node --check still
// passes. This test pins both the content and the size.
function loadActionSystem() {
  const start = BUNDLE.indexOf("  function actionSystem(");
  const paramsEnd = BUNDLE.indexOf(")", start);
  const braceStart = BUNDLE.indexOf("{", paramsEnd);
  let depth = 0;
  let end = -1;
  for (let k = braceStart; k < BUNDLE.length; k++) {
    if (BUNDLE[k] === "{") depth++;
    else if (BUNDLE[k] === "}") { depth--; if (!depth) { end = k + 1; break; } }
  }
  const ctx = { console };
  vm.createContext(ctx);
  vm.runInContext(BUNDLE.slice(start, end).replace(/\r/g, "") + ";this.F=actionSystem;", ctx);
  return ctx.F;
}

const actionSystem = loadActionSystem();
const PROMPT = actionSystem("text", {});

test("the whole system prompt survives concatenation", () => {
  // A broken chain collapsed this to ~1.7k; the real prompt is far larger.
  assert.ok(PROMPT.length > 12000, `system prompt is only ${PROMPT.length} chars — a "+" is probably missing`);
  for (const section of [
    "TIERED SOURCE OF TRUTH",
    "CITATION DENSITY",
    "ANSWER SHAPE",
    "SCIENTIFIC CLAIMS",
    "RESPONSE STRUCTURE & LIST FORMATTING RULES",
    "BOLD ACTION TITLES",
    "CONTEXT HONESTY",
    "ask for the age range before drafting",
    "up to two other genuinely consequential questions",
    "Aim for originality: avoid stock plots, interchangeable characters",
    "Do not force a lesson or moral unless requested",
    "ask one short follow-up: whether the user would like a video-generation prompt",
    "Do not generate that prompt unless the user says yes or asks for it",
    "copy-ready, provider-agnostic prompt based on the story",
    "VIDEO SCRIPT GENERATOR SKILL (/video-script)",
    "timed scene-by-scene breakdown",
    "ready to copy into a production document",
    "avoid conversational filler",
    "never claim a video has been generated",
    "If the user explicitly says to proceed, asks for a surprise",
    "Always format responses with clean, structured markdown"
  ]) {
    assert.ok(PROMPT.includes(section), `missing section: ${section}`);
  }
});

test("citation density is limited to one tag per claim cluster", () => {
  assert.match(PROMPT, /once at the end of a claim cluster, not after every bullet/);
  assert.match(PROMPT, /Never stack two tags on one line/);
});

test("the prompt forbids presenting the null as the hypothesis", () => {
  assert.match(PROMPT, /name it as the alternative \(H1\)/);
  assert.match(PROMPT, /Never present the null as the hypothesis/);
  // Policy text and inference must be separated.
  assert.match(PROMPT, /separate what the document says from what you/);
});

test("no stray escape sequences leak into the prompt text", () => {
  assert.doesNotMatch(PROMPT, /\\U0001F/, "\\U is not a JavaScript escape; use \\u");
  assert.doesNotMatch(PROMPT, /undefined/);
  assert.doesNotMatch(PROMPT, /\[object Object\]/);
});

test("the prompt forbids grading a document and bans LaTeX", () => {
  assert.match(PROMPT, /NO GLOWING REVIEWS/);
  assert.match(PROMPT, /do not grade, score or rate a document/);
  assert.match(PROMPT, /never predict what a committee/);
  assert.match(PROMPT, /bulletproof, seamless/);
  // The app has no maths renderer, so mathtext would reach the reader raw.
  assert.match(PROMPT, /PLAIN TEXT NOTATION/);
  assert.match(PROMPT, /no LaTeX and no mathtext/);
});

// A critique that returns "Highly Robust, grade A" while missing that the
// hypothesis is stated as the null is worse than no critique. The action now
// carries an ordered checklist of the defects that actually matter.
function loadCritiquePrompt() {
  const i = BUNDLE.indexOf("critique:{label:");
  assert.ok(i > 0, "critique action not found");
  const end = BUNDLE.indexOf("},", BUNDLE.indexOf("prompt:", i)) + 2;
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext("this.C=({" + BUNDLE.slice(i, end).replace(/\r/g, "") + "}).critique;", ctx);
  return ctx.C.prompt;
}

const CRITIQUE = loadCritiquePrompt();

test("the critique checks for the defects that matter, not for generalities", () => {
  for (const check of [
    "STATED NULL",
    "UNSOURCED MEASURE",
    "INFERENCE AS POLICY",
    "OVERLAPPING CONSTRUCTS",
    "UNJUSTIFIED SAMPLING",
    "UNTESTED VARIABLE",
    "UNMEASURABLE OUTPUT"
  ]) {
    assert.match(CRITIQUE, new RegExp(check), `missing check: ${check}`);
  }
});

test("the critique is ordered, ranked and allowed to find nothing", () => {
  assert.match(CRITIQUE, /in order and report only what you actually find/);
  assert.match(CRITIQUE, /ranked by damage if left unfixed/);
  assert.match(CRITIQUE, /say so plainly rather than inventing a weakness/);
  // It must forbid grading outright. The word appears only in that prohibition.
  assert.match(CRITIQUE, /Do not grade the work/);
  assert.doesNotMatch(CRITIQUE, /Grade Estimate|Academic Grade|High Pass/i, "a review must never predict a mark");
});

test("the critique prompt is substantial, not a one-line instruction", () => {
  assert.ok(CRITIQUE.length > 900, `critique prompt is only ${CRITIQUE.length} chars`);
});

test("app suggestions are not appended to content questions", () => {
  assert.match(PROMPT, /when the user is asking how to organise their own workspace/);
  assert.match(PROMPT, /Do NOT append tool recommendations to an answer about their content/);
  // The old rule obliged a workspace recommendation in every answer.
  assert.doesNotMatch(PROMPT, /Recommend workflows using native PapeRuss features/);
});

test("an external-source label requires a source the reader could find", () => {
  assert.match(PROMPT, /THE LABEL NEEDS A SOURCE/);
  assert.match(PROMPT, /if you cannot name a source the reader could look up/);
  assert.match(PROMPT, /A tag that signals outside grounding while citing nothing is worse than no tag/);
  // The label must name an author or source, not just say "supplement".
  assert.match(PROMPT, /Online Supplement: Author \(Year\) or source name/);
});

test("the assistant offers structure for a study's artefact, not the artefact", () => {
  assert.match(PROMPT, /AUTHORED BY THE WRITER/);
  assert.match(PROMPT, /never offer to draft the artefact a study is meant to produce/);
  assert.match(PROMPT, /Offer its structure, the criteria it must satisfy/);
  // It must not become a blanket refusal to help with prose.
  assert.match(PROMPT, /does not restrict ordinary help with prose/);
});

// ------------------------------------------------------- DOI verification ---
// A DOI that resolves is not the same as a DOI that points at the paper you
// filed. The lookup is the only networked check in the app, so it takes the
// fetch implementation as a parameter and is tested entirely offline.
function loadDoi() {
  const start = BUNDLE.indexOf("  const DOI_IN_TEXT =");
  assert.ok(start > 0, "DOI extraction block not found");
  const end = BUNDLE.indexOf("\n  function collectChapterOutlineAndText(", start);
  assert.ok(end > start, "end of DOI block not found");
  const prelude = `
    function normalizeDoi(raw){return String(raw||"").trim()
      .replace(/^https?:\\/\\/(?:dx\\.)?doi\\.org\\//i,"").replace(/^doi:\\s*/i,"")
      .replace(/[.,;)\\]]+$/,"");}
    function citationSurnameList(a){return String(a||"").split(/[;,]| et al| and /i)
      .map(x=>x.trim().toLowerCase()).filter(s=>s.length>1).slice(0,1);}
    function normalizeCrossrefItem(item){if(!item||!item.title)return null;
      const t=Array.isArray(item.title)?item.title[0]:item.title;
      return {title:t,authors:(item.author||[]).map(a=>a.family).join(", "),
        year:item.issued&&item.issued["date-parts"]&&item.issued["date-parts"][0][0],doi:item.DOI};}
  `;
  const ctx = {
    window: {},
    doiVerifyCache: new Map(),
    // Filing writes through the existing reference-list code, which is
    // outside this slice; the stub records what it was handed.
    upsertReferenceAndSyncLeaf: (note, entry) => { note.references.push(entry); return { added: true, index: note.references.length - 1 }; }
  };
  vm.createContext(ctx);
  vm.runInContext(prelude + BUNDLE.slice(start, end).replace(/\r/g, "") +
    "\nthis.D={lookup:doiLookup,compare:compareDoiRecord,verifyList:verifyReferenceList,extract:extractDois,pull:pullDoiRecord,verifyPasted:verifyPastedDois,file:fileReferenceFromDoi,referenceLeafText,parseEntries:parseReferenceEntries,fileEntries:fileParsedReferences,census:doiCensus};this.filed=[];", ctx);
  return ctx.D;
}

const DOI = loadDoi();

const registryFetch = (overrides = {}) => async () => ({
  ok: true,
  status: 200,
  json: async () => ({
    message: Object.assign({
      DOI: "10.1007/s40299-023-00718-0",
      title: ["Understanding the impact of technostress on university teachers"],
      author: [{ family: "Wang" }, { family: "Zhao" }],
      issued: { "date-parts": [[2024]] }
    }, overrides)
  })
});

test("a malformed DOI is rejected without a network call", async () => {
  let called = false;
  const res = await DOI.lookup("not-a-doi", async () => { called = true; });
  assert.equal(res.status, "malformed");
  assert.equal(called, false, "no request is made for a string that cannot be a DOI");
  assert.match(res.reason, /must start with 10\./);
});

test("a DOI that resolves is compared with the filed entry field by field", async () => {
  const found = await DOI.lookup("10.1007/s40299-023-00718-0", registryFetch());
  assert.equal(found.status, "found");
  const entry = { title: "Understanding the impact of technostress on university teachers", authors: "Wang, Q.", year: 2024, doi: "10.1007/s40299-023-00718-0" };
  assert.equal(DOI.compare(entry, found.record).ok, true);
});

test("a year or author mismatch is named, not collapsed into 'invalid'", async () => {
  const found = await DOI.lookup("10.1007/s40299-023-00718-0", registryFetch());
  const bad = DOI.compare({ title: "Understanding the impact of technostress on university teachers", authors: "Cruz, C.", year: 2019 }, found.record);
  assert.equal(bad.ok, false);
  // Joined, because arrays built inside a vm have a different prototype.
  const fields = bad.issues.map((i) => i.field).sort().join(",");
  assert.equal(fields, "author,year");
  assert.ok(bad.issues.every((i) => i.filed !== undefined && i.registry !== undefined));
});

test("a mismatched title reports both versions rather than just failing", async () => {
  const found = await DOI.lookup("10.1007/s40299-023-00718-0", registryFetch());
  const bad = DOI.compare({ title: "A completely different paper about coastal erosion", authors: "Wang, Q.", year: 2024 }, found.record);
  const issue = bad.issues.find((i) => i.field === "title");
  assert.ok(issue);
  assert.match(issue.filed, /coastal erosion/);
  assert.match(issue.registry, /technostress/);
});

test("a 404 is not-found, and a network failure is unreachable, not invalid", async () => {
  const missing = await DOI.lookup("10.9999/nope", async () => ({ ok: false, status: 404, json: async () => ({}) }));
  assert.equal(missing.status, "not-found");
  const broken = await DOI.lookup("10.1000/xyz", async () => { throw new Error("DNS fail"); });
  assert.equal(broken.status, "unavailable");
  assert.match(broken.reason, /DNS fail/);
  // An outage must never be reported as a bad DOI.
  assert.notEqual(broken.status, "not-found");
});

test("the whole list is verified and counted by outcome", async () => {
  let n = 0;
  const fetchImpl = async () => {
    n++;
    if (n === 2) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({ message: { DOI: "10.1000/x" + n, title: ["A paper title that is long enough"], author: [{ family: "Wang" }], issued: { "date-parts": [[2024]] } } }) };
  };
  const note = { references: [
    { title: "A paper title that is long enough", authors: "Wang, Q.", year: 2024, doi: "10.1000/a1" },
    { title: "Missing one", authors: "Cruz, C.", year: 2020, doi: "10.1000/b2" },
    { title: "No doi at all", authors: "Lim, E.", year: 2019, doi: "" }
  ] };
  const seen = [];
  const summary = await DOI.verifyList(note, { fetchImpl, onResult: (r, i) => seen.push(i) });
  assert.equal(summary.total, 3);
  assert.equal(summary.counts.notFound, 1);
  assert.equal(summary.counts.malformed, 1);
  assert.deepEqual(seen, [0, 1, 2], "progress is reported per entry");
});

test("the verifier names Crossref as the one destination", () => {
  const editor = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
  assert.match(editor, /DOI Verifier/);
  assert.match(editor, /api\.crossref\.org/, "the disclosure names the actual endpoint");
  assert.match(editor, /the DOI is sent to api\.crossref\.org/);
  assert.match(editor, /Nothing else from the Leaf is transmitted/);
  assert.match(editor, /Crossref did not answer\. This is not a verdict/, "an outage must not read as a bad DOI");
});

// ── Extraction and pulling ──────────────────────────────────────────────

test("DOIs are pulled out of a pasted bibliography", () => {
  const text = [
    "Reyes, A. (2019). Teacher workload. Journal of Policy, 4(2), 1-20. https://doi.org/10.1000/abc.123.",
    "Cruz, C. (2020). Something else. doi:10.5555/XYZ-9",
    "Lim, E. (2021). No identifier at all. Journal of Things."
  ].join("\n");
  const found = DOI.extract(text);
  assert.equal(found.length, 2, JSON.stringify(found));
  assert.equal(found[0].doi, "10.1000/abc.123", "the sentence full stop is not part of the DOI");
  assert.equal(found[1].doi, "10.5555/XYZ-9", "a doi: prefix is stripped");
  assert.equal(found[1].url, "https://doi.org/10.5555/XYZ-9");
});

test("extraction invents nothing for a reference that has no DOI", () => {
  const found = DOI.extract("Cruz, C. (2020). A book with no DOI. Manila: Press.");
  assert.equal(found.length, 0, "absence of a DOI is not a finding to report as a gap");
});

test("a DOI inside a URL or angle-bracket link is not double-counted", () => {
  const found = DOI.extract("See <https://doi.org/10.1000/abc> and https://doi.org/10.1000/abc again");
  assert.equal(found.length, 1);
  // A bracket the DOI itself opened stays; a wrapper bracket does not.
  assert.equal(DOI.extract("(see 10.1000/a(1)b)").pop().doi, "10.1000/a(1)b");
});

test("a pulled DOI produces a full citable record from Crossref alone", async () => {
  const pulled = await DOI.pull("10.1000/xyz", { fetchImpl: registryFetch() });
  assert.equal(pulled.ok, true);
  assert.equal(pulled.source, "Crossref");
  assert.ok(pulled.record.title);
  assert.ok(pulled.record.authors);
});

test("a pulled DOI that Crossref does not hold is refused, not invented", async () => {
  const missing = await DOI.pull("10.9999/nope", { fetchImpl: async () => ({ ok: false, status: 404, json: async () => ({}) }) });
  assert.equal(missing.ok, false);
  assert.equal(missing.status, "not-found");
  assert.equal(missing.record, undefined, "no record may be fabricated for a missing DOI");
});

test("an outage while pulling is not reported as a missing DOI", async () => {
  // A DOI not already in the cache: a cached hit is a real record and is
  // meant to survive, but an outage must not be cached as one.
  const down = await DOI.pull("10.2468/outage-case", { fetchImpl: async () => { throw new Error("offline"); } });
  assert.equal(down.ok, false);
  assert.equal(down.status, "unavailable");
  assert.match(down.reason, /offline/);
});

test("a malformed DOI is rejected before any request is made", async () => {
  let called = 0;
  const res = await DOI.pull("not-a-doi", { fetchImpl: async () => { called++; return { ok: true, status: 200, json: async () => ({}) }; } });
  assert.equal(res.status, "malformed");
  assert.equal(called, 0, "no network traffic for a string that cannot be a DOI");
});

test("pasted DOIs are resolved one by one and counted by outcome", async () => {
  let n = 0;
  const fetchImpl = async () => {
    n++;
    if (n === 2) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({ message: { DOI: "10.1000/x" + n, title: ["A paper title that is long enough"], author: [{ family: "Wang" }], issued: { "date-parts": [[2024]] } } }) };
  };
  const seen = [];
  const summary = await DOI.verifyPasted("10.1000/a 10.1000/b 10.1000/c", { fetchImpl, onResult: (r, i) => seen.push(i) });
  assert.equal(summary.total, 3);
  assert.equal(summary.counts.found, 2);
  assert.equal(summary.counts.notFound, 1);
  assert.deepEqual(seen, [0, 1, 2]);
});

test("the References leaf is read for DOIs without leaving the device", () => {
  const note = { leaves: [
    { title: "Chapter 1", documentModel: { bodyHtml: "<p>10.1000/not-here</p>" } },
    { title: "References", documentModel: { bodyHtml: "<li>Reyes (2019). https://doi.org/10.1000/abc</li>" } }
  ] };
  const leaf = DOI.referenceLeafText(note);
  assert.equal(leaf.found, true);
  const found = DOI.extract(leaf.text);
  assert.equal(found.length, 1);
  assert.equal(found[0].doi, "10.1000/abc");
  assert.equal(DOI.referenceLeafText({ leaves: [] }).found, false);
});

test("an extracted DOI cannot be filed twice, and is filed as unverified", async () => {
  const note = { references: [], referenceStyle: "apa" };
  const first = await DOI.file("10.1000/filed-1", { note, fetchImpl: registryFetch() });
  assert.equal(first.ok, true);
  assert.equal(note.references.length, 1);
  assert.equal(note.references[0].verified, false, "Crossref holding a record is not the writer confirming the source");
  assert.equal(note.references[0].doi, "10.1000/filed-1");
  const again = await DOI.file("10.1000/filed-1", { note, fetchImpl: registryFetch() });
  assert.equal(again.ok, false);
  assert.match(again.reason, /already in the reference list/);
  assert.equal(note.references.length, 1, "no duplicate entry");
});

test("filing needs an open note rather than silently dropping the entry", async () => {
  const res = await DOI.file("10.1000/abc", { note: null, fetchImpl: registryFetch() });
  assert.equal(res.ok, false);
  assert.match(res.reason, /Open a Note/);
});

// ── One thesis skill instead of nine research commands ──────────────────
function loadThesis() {
  const brand = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");
  const start = brand.indexOf("  const THESIS_STAGES = [");
  const end = brand.indexOf("  window._paperussThesis =", start);
  assert.ok(start > 0 && end > start, "THESIS_STAGES not found");
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(src(start, end) + ";this.T={stages:thesisStageList,build:buildThesisPrompt,find:findThesisStage};", ctx);
  function src(a, b) { return brand.slice(a, b).replace(/\r/g, ""); }
  return { T: ctx.T, brand };
}
const THESIS = loadThesis();

test("the thesis skill has seven stages with distinct commands", () => {
  const stages = THESIS.T.stages();
  assert.equal(stages.length, 7, JSON.stringify(stages.map((s) => s.id)));
  assert.equal(stages.map((s) => s.id).join(","), "problem,framework,variables,method,analysis,writing,defence");
  const cmds = new Set(stages.map((s) => s.cmd));
  assert.equal(cmds.size, 7, "a duplicate command would be two entries for one stage");
  stages.forEach((s) => assert.ok(s.hint && s.label, `${s.id} needs a label and a hint`));
});

test("each stage asks for the thing that stage owns", () => {
  const p = (id) => THESIS.T.build(id, "Teacher workload in SIIF schools");
  assert.match(p("problem"), /what would falsify it/);
  assert.match(p("method"), /how the sample size was computed/);
  assert.match(p("analysis"), /what a null result would mean/);
  assert.match(p("defence"), /Do not predict a grade/);
  assert.match(p("framework"), /origin unverified/);
  // The study topic must actually reach the prompt.
  assert.match(p("variables"), /Teacher workload in SIIF schools/);
});

test("the drafting stage keeps the writer's data theirs", () => {
  const p = THESIS.T.build("writing", "A study of X");
  assert.match(p, /\[WRITER: what is needed\]/, "a draft must mark where the writer's own material goes");
  assert.match(p, /Never invent findings, statistics or DOIs/);
});

test("a stage with no subject asks for one instead of inventing a study", () => {
  const p = THESIS.T.build("method", "");
  assert.match(p, /has not named the study/);
  assert.doesNotMatch(p, /Research Topic/, "no placeholder subject may be substituted");
});

test("an unknown stage builds nothing rather than guessing", () => {
  assert.equal(THESIS.T.build("conclusion", "X"), "");
  assert.equal(THESIS.T.find("nonsense"), null);
  assert.equal(THESIS.T.find("thesis:method").id, "method");
});

test("the palette offers one thesis entry and no retired research commands", () => {
  const src = THESIS.brand.replace(/\r/g, "");
  const commands = [...src.matchAll(/\{cmd:"(\/[^"]+)"/g)].map((m) => m[1]);
  assert.ok(commands.includes("/thesis"), "the thesis entry must be in the palette");
  for (const gone of ["/imrad", "/study", "/matrix", "/variables", "/align", "/chapter", "/research", "/research:imrad", "/research:academic", "/research:market", "/research:tech"]) {
    assert.ok(!commands.includes(gone), `${gone} is still offered in the palette`);
  }
  // The stage commands live in the stage table, not as separate palette entries.
  THESIS.T.stages().forEach((s) => assert.ok(!commands.includes(s.cmd), `${s.cmd} is both a stage and a palette entry`));
});

test("a starter chip never sends the retired /research command", () => {
  const prompts = [...BUNDLE.matchAll(/data-starter-prompt="([^"]*)"/g)].map((m) => m[1]);
  assert.ok(!prompts.some((p) => /^\/research\b/.test(p)), "/research is retired");
  // The deep research chip is the thesis entry now.
  assert.ok(prompts.some((p) => /^\/thesis\b/.test(p)), "a starter chip must open /thesis");
});

test("a retired command names its replacement instead of running a near-copy", () => {
  const src = THESIS.brand.replace(/\r/g, "");
  assert.match(src, /That command was retired/);
  assert.match(src, /const wentTo = \{ imrad: "\/thesis:writing"/);
  assert.match(src, /matrix: "\/thesis:framework"/);
  assert.match(src, /align: "\/grill-me"/);
});

test("the authoring rule no longer forbids the draft the writer asked for", () => {
  assert.match(PROMPT, /This governs review, audit and critique work/);
  assert.match(PROMPT, /when the writer explicitly asks for a draft/);
  // The original prohibition must still be present for review work.
  assert.match(PROMPT, /never offer to draft the artefact a study is meant to produce/);
  assert.match(PROMPT, /THESIS WORKFLOW/);
  assert.doesNotMatch(PROMPT, /IMRAD ACADEMIC RESEARCH SUITE/, "the retired suite paragraph must be replaced, not duplicated");
});

// ── Reference entries read off the page, and the DOI census ─────────────
test("reference entries are split out of real pages of a reference list", () => {
  // The shape from a real thesis reference leaf: wrapped lines, a letter-spaced
  // URL, a page number (22) sitting just above the first entry.
  const html = `<p>22</p>
    <p>Abbas, Q., Zulfiqar, A., Gavrishyk, E., &amp; Gilani, N. (2025). Navigating leadership challenges: Stress and coping strategies among secondary school principals. <em>The Knowledge, 4</em>(1), 37–47. https://doi.org/10.63062/tk/2k25a.41030</p>
    <p>Abinales, R. S., &amp; Callo, E. C. (2025). The impact of school heads' digital leadership competence and readiness to Education 4.0 in promoting elementary schools' digital transformation. <em>International Journal of Social Science, Humanity &amp; Management Research, 4</em>(12). https://doi.org/10.58806/ijsshmr.2025.v4i12n10</p>
    <p>Ayyagari, R., Grover, V., &amp; Purvis, R. (2011). Technostress: Technological antecedents and implications. <em>MIS Quarterly, 35</em>(4), 831–858. https://doi.org/10.2307/41409963</p>`;
  const entries = DOI.parseEntries(html);
  assert.equal(entries.length, 3, JSON.stringify(entries.map((e) => e.doi)));
  assert.equal(entries[0].doi, "10.63062/tk/2k25a.41030", "a page number above must not be glued onto the DOI");
  assert.equal(entries[0].year, "2025");
  assert.match(entries[0].authors, /^Abbas/);
  assert.match(entries[0].title, /Navigating leadership challenges/);
  assert.match(entries[0].source, /The Knowledge/);
  assert.equal(entries[2].year, "2011");
  assert.match(entries[2].authors, /Ayyagari/);
});

test("a parsed entry is flagged for checking and never marked verified", () => {
  const entries = DOI.parseEntries("<p>Cruz, C. (2020). A title that is long enough here. Journal, 1(2). https://doi.org/10.1000/abc</p>");
  assert.equal(entries[0].needsCheck, true);
  assert.equal(entries[0].verified, undefined, "parsing is not verification");
});

test("an entry with no DOI is not invented, and parsing an empty page is quiet", () => {
  assert.equal(DOI.parseEntries("<p>Cruz, C. (2020). A book with no identifier. Manila: Press.</p>").length, 0);
  assert.equal(DOI.parseEntries("").length, 0);
  assert.equal(DOI.parseEntries(null).length, 0);
});

test("the DOI census counts the whole leaf, not the visible excerpt", () => {
  const page = "One reference. https://doi.org/10.1000/a\nSecond. https://doi.org/10.1000/b\nThird. 10.1000/c";
  const c = DOI.census(page);
  assert.equal(c.count, 3);
  assert.equal(c.sample.length, 3);
  assert.equal(DOI.census("No identifiers at all.").count, 0);
});

test("filing parsed entries skips what is already listed", () => {
  const note = { references: [{ title: "Existing", authors: "Cruz, C.", year: "2020", doi: "10.1000/abc" }], referenceStyle: "apa" };
  const entries = [
    { doi: "10.1000/abc", authors: "Cruz, C.", year: "2020", title: "Existing" },
    { doi: "10.1000/new", authors: "Reyes, A.", year: "2019", title: "New" }
  ];
  const res = DOI.fileEntries(note, entries);
  assert.equal(res.added, 1);
  assert.equal(res.skipped, 1);
  assert.equal(note.references.length, 2, "no duplicate was filed");
  const filed = note.references.find((r) => r.doi === "10.1000/new");
  assert.equal(filed.verified, false, "reading a DOI off the page is not verification");
});

test("a truncated leaf says how many DOIs exist in the part it cannot show", () => {
  // The failure from the screenshot: a reference page full of DOIs, a model
  // shown only a slice, answering "there are no DOIs".
  const body = "Chapter text. ".repeat(2000) +
    "Abbas, Q. (2025). A title. Journal. https://doi.org/10.63062/tk/2k25a.41030\n" +
    "Ayyagari, R. (2011). Technostress. MIS Quarterly. https://doi.org/10.2307/41409963";
  const block = buildBlock({ text: body, limit: 4000 });
  assert.equal(block.truncated, true);
  assert.match(block.leafText, /The FULL Leaf contains 2 DOIs/);
  assert.match(block.leafText, /never that the Leaf has none/);
  // With no DOIs, no claim is made in either direction.
  const plain = buildBlock({ text: "Chapter text. ".repeat(3000), limit: 4000 });
  assert.doesNotMatch(plain.leafText, /contains 0 DOI/);
});

test("re-reading the page fills a missing DOI instead of duplicating the entry", () => {
  // A placeholder filed from an in-text citation, then the reference page read.
  const note = {
    references: [{ title: "Needs details", authors: "Reyes, A.", year: "2019", doi: "", verified: false }],
    referenceStyle: "apa"
  };
  const entries = DOI.parseEntries("<p>Reyes, A. (2019). Teacher workload and retention in public schools. <em>Journal of Policy, 4</em>(2), 1-20. https://doi.org/10.1000/reyes2019</p>");
  const res = DOI.fileEntries(note, entries);
  assert.equal(res.filled, 1, JSON.stringify(res));
  assert.equal(res.added, 0, "the entry already existed; it must not be duplicated");
  assert.equal(note.references.length, 1);
  assert.equal(note.references[0].doi, "10.1000/reyes2019");
  assert.equal(note.references[0].title, "Needs details", "a parse must not overwrite what the writer typed");
  assert.equal(note.references[0].verified, false);
});

test("re-reading the same page twice adds nothing the second time", () => {
  const note = { references: [], referenceStyle: "apa" };
  const html = "<p>Cruz, C. (2020). A title that is long enough here. <em>Journal, 1</em>(2). https://doi.org/10.1000/cruz2020</p>";
  const first = DOI.fileEntries(note, DOI.parseEntries(html));
  assert.equal(first.added, 1);
  const second = DOI.fileEntries(note, DOI.parseEntries(html));
  assert.equal(second.added, 0);
  assert.equal(second.filled, 0);
  assert.equal(note.references.length, 1);
});

test("an entry whose author is mistyped is not confused with another author", () => {
  const note = { references: [{ title: "Something", authors: "Santos, B.", year: "2019", doi: "" }], referenceStyle: "apa" };
  const entries = DOI.parseEntries("<p>Reyes, A. (2019). A different paper entirely here. <em>Journal, 1</em>(2). https://doi.org/10.1000/reyes2019</p>");
  const res = DOI.fileEntries(note, entries);
  assert.equal(res.added, 1, "a different surname and year is a different reference");
  assert.equal(note.references[0].doi, "", "the other author's entry is left alone");
});

test("carrying a DOI is not the same as being verified", () => {
  const note = { references: [], referenceStyle: "apa" };
  const entries = DOI.parseEntries("<p>Cruz, C. (2020). A title that is long enough. <em>Journal, 1</em>(2). https://doi.org/10.1000/cruz2020</p>");
  DOI.fileEntries(note, entries);
  assert.equal(note.references[0].verified, false, "a DOI read off the page was never checked against the publisher");
  const src = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");
  assert.match(src, /verified: citation\.verified === true/);
  assert.doesNotMatch(src, /verified: Boolean\(citation\.verified \|\| normalizeDoi/);
});
