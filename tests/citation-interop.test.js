const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Citation PR D - the v2 interop milestone: a reference list leaves as
// BibTeX or CSL-JSON and comes back the same way ("feed the stack, don't
// replace it"), and the DOCX export finally carries the References section
// that PR B injects into print composition. The interchange functions are
// loaded from the real bundle-13 source into a vm (the prose.test.js
// pattern) with upsert stubbed, so the field mapping and the merge rules -
// not the file system - are what gets pinned.

const DOI = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");
const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

function load() {
  const start = DOI.indexOf("function bibtexEscape(");
  assert.ok(start > 0, "interchange helpers not found in bundle-13");
  const end = DOI.indexOf("window._paperussCitations = {", start);
  assert.ok(end > start, "the export line must follow the helpers");
  const src = DOI.slice(start, end).replace(/\r/g, "");
  const counters = { upserts: 0 };
  const ctx = {
    window: {},
    counters,
    citationSurnameList: (s) =>
      String(s || "")
        .split(/;/)
        .map((part) => {
          const p = part.trim();
          if (!p) return "";
          return (p.includes(",") ? p.split(",")[0] : p.split(/\s+/).pop()).trim().toLowerCase();
        })
        .filter(Boolean),
    normalizePaperKey: (r) =>
      r && r.doi
        ? "doi:" + String(r.doi).toLowerCase()
        : "title:" + String((r && r.title) || "").toLowerCase() + "::" + String((r && r.year) || ""),
    upsertReferenceAndSyncLeaf: (note, citation) => {
      counters.upserts++;
      const key = ctx.normalizePaperKey(citation);
      const i = note.references.findIndex((r) => ctx.normalizePaperKey(r) === key);
      if (i >= 0) return { added: false, index: i };
      note.references.push(Object.assign({}, citation));
      return { added: true, index: note.references.length - 1 };
    },
  };
  vm.createContext(ctx);
  vm.runInContext(
    src +
      "\nthis.BIB = exportBibTeX; this.CSL = exportCSLJSON; this.PB = parseBibTeX; this.PC = parseCSLJSON; this.IMPORT = importReferences;",
    ctx
  );
  return { ctx, counters, BIB: ctx.BIB, CSL: ctx.CSL, PB: ctx.PB, PC: ctx.PC, IMPORT: ctx.IMPORT };
}

const refA = {
  title: "Coastal change {Cebu} study",
  authors: "Reyes, A. B.; Cruz, C.",
  year: 2019,
  source: "Philippine Journal of Science",
  doi: "10.1/a",
  url: "https://doi.org/10.1/a",
};
const refB = { title: "Emissions", authors: "Reyes, A. B.", year: 2019, source: "", doi: "" };

// ---------------------------------------------------------------- BibTeX ---

test("BibTeX export writes article fields and a surname-year key", () => {
  const { BIB } = load();
  const out = BIB([refA]);
  assert.match(out, /@article\{reyes2019,/);
  // braces are escaped so the title survives the round trip
  assert.ok(out.includes("title={Coastal change \\{Cebu\\} study}"));
  assert.ok(out.includes("author={Reyes, A. B. and Cruz, C.}"));
  assert.ok(out.includes("journal={Philippine Journal of Science}"));
  assert.ok(out.includes("year={2019}"));
  assert.ok(out.includes("doi={10.1/a}"));
  assert.ok(out.includes("url={https://doi.org/10.1/a}"));
});

test("keys stay unique within one file and books never emit an empty publisher", () => {
  const { BIB } = load();
  const out = BIB([refA, refB]);
  assert.ok(out.includes("@article{reyes2019,"), "first entry keeps the plain key");
  assert.ok(out.includes("@book{reyes2019a,"), "the collision gets a letter suffix");
  assert.ok(!out.includes("publisher={}"), "no source means no publisher field");
});

test("BibTeX export round-trips through the parser", () => {
  const { BIB, PB } = load();
  const back = PB(BIB([refA]));
  assert.equal(back.length, 1);
  assert.equal(back[0].title, "Coastal change {Cebu} study");
  assert.equal(back[0].authors, "Reyes, A. B.; Cruz, C.");
  assert.equal(back[0].year, "2019");
  assert.equal(back[0].source, "Philippine Journal of Science");
  assert.equal(back[0].doi, "10.1/a");
  assert.equal(back[0].bibKey, "reyes2019");
});

test("parseBibTeX skips comments, honours quotes and nested braces, and keeps the citation key", () => {
  const { PB } = load();
  const text =
    "@comment{ignore me}\n" +
    '@article{key1, title = "A {Nested} Title", author = {One, X. and Two, Y.}, year = {2020}, journal = {J}}\n';
  const entries = PB(text);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].bibKey, "key1");
  assert.equal(entries[0].title, "A {Nested} Title");
  assert.equal(entries[0].authors, "One, X.; Two, Y.");
  assert.equal(entries[0].year, "2020");
});

test("empty export is empty, not a crash", () => {
  const { BIB, CSL } = load();
  assert.equal(BIB([]), "");
  assert.equal(CSL([]), "[]\n");
});

// -------------------------------------------------------------- CSL-JSON ---

test("CSL export maps authors, dates, venue, DOI and URL", () => {
  const { CSL } = load();
  const items = JSON.parse(CSL([refA]));
  assert.equal(items.length, 1);
  assert.equal(items[0].type, "article-journal");
  assert.deepEqual(JSON.parse(JSON.stringify(items[0].author)), [
    { family: "Reyes", given: "A. B." },
    { family: "Cruz", given: "C." },
  ]);
  assert.deepEqual(items[0].issued["date-parts"], [[2019]]);
  assert.equal(items[0]["container-title"], "Philippine Journal of Science");
  assert.equal(items[0].DOI, "10.1/a");
  assert.equal(items[0].URL, "https://doi.org/10.1/a");
});

test("a book with a junk year carries no issued date, and a venue always means article-journal", () => {
  const { CSL } = load();
  // The type heuristic is the same in both exporters: a source/venue string
  // means article-journal (container-title in CSL, journal in BibTeX); no
  // source means book. "UP Press" as a source cannot be told apart from a
  // journal name, and guessing would be worse than the documented rule.
  const items = JSON.parse(CSL([{ title: "Old Sea Charts", authors: "Legazpi, M.", year: "n.d.", source: "" }]));
  assert.equal(items[0].type, "book");
  assert.equal(items[0].issued, undefined, "n.d. is not a date");
  assert.equal(items[0].publisher, undefined, "no source means no publisher field");
  const withVenue = JSON.parse(CSL([{ title: "Old Sea Charts", authors: "Legazpi, M.", year: "n.d.", source: "UP Press" }]));
  assert.equal(withVenue[0].type, "article-journal");
  assert.equal(withVenue[0]["container-title"], "UP Press");
});

test("CSL parses back into the note reference shape", () => {
  const { CSL, PC } = load();
  const back = PC(CSL([refA]));
  assert.equal(back.length, 1);
  assert.equal(back[0].title, refA.title);
  assert.equal(back[0].authors, "Reyes, A. B.; Cruz, C.");
  assert.equal(back[0].year, "2019");
  assert.equal(back[0].source, "Philippine Journal of Science");
  assert.equal(back[0].doi, "10.1/a");
});

test("malformed CSL-JSON throws instead of importing half a list", () => {
  const { PC } = load();
  assert.throws(() => PC("{not json"));
});

// ---------------------------------------------------------------- import ---

test("import merges BibTeX through the upsert path and counts added entries", () => {
  const { IMPORT, counters } = load();
  const note = { references: [] };
  const bibText =
    "@article{reyes2019, title={Imported paper}, author={Reyes, A. B.}, year={2019}, journal={J Sci}, doi={10.9/new}}\n";
  const res = IMPORT(note, bibText);
  assert.equal(res.ok, true);
  assert.equal(res.format, "bibtex");
  assert.equal(res.added, 1);
  assert.equal(res.updated, 0);
  assert.equal(note.references.length, 1);
  assert.equal(note.references[0].doi, "10.9/new");
  assert.equal(counters.upserts, 1);
});

test("import updates an existing entry instead of duplicating it", () => {
  const { IMPORT, counters } = load();
  const note = { references: [{ title: "Old title", authors: "Reyes, A. B.", year: 2019, doi: "10.9/new" }] };
  const bibText =
    "@article{reyes2019, title={New title}, author={Reyes, A. B.}, year={2019}, journal={J Sci}, doi={10.9/new}}\n";
  const res = IMPORT(note, bibText);
  assert.equal(res.ok, true);
  assert.equal(res.added, 0);
  assert.equal(res.updated, 1);
  assert.equal(note.references.length, 1, "the list must not grow a duplicate");
  assert.equal(counters.upserts, 1);
});

test("import reads CSL-JSON files as well", () => {
  const { IMPORT } = load();
  const note = { references: [] };
  const cslText = JSON.stringify([
    { type: "article-journal", title: "CSL import", author: [{ family: "Lim", given: "E." }], issued: { "date-parts": [[2021]] }, DOI: "10.9/csl" },
  ]);
  const res = IMPORT(note, cslText);
  assert.equal(res.ok, true);
  assert.equal(res.format, "csljson");
  assert.equal(note.references[0].doi, "10.9/csl");
  assert.equal(note.references[0].authors, "Lim, E.");
  assert.equal(note.references[0].year, "2021");
});

test("import refuses garbage, empty files, and a missing note without touching references", () => {
  const { IMPORT, counters } = load();
  const note = { references: [] };
  const garbage = IMPORT(note, "hello, this is prose");
  assert.equal(garbage.ok, false);
  assert.match(garbage.error, /No BibTeX entries or CSL-JSON/);
  const empty = IMPORT(note, "   ");
  assert.equal(empty.ok, false);
  assert.match(empty.error, /empty/i);
  const noNote = IMPORT(null, "@article{x, title={T}}");
  assert.equal(noNote.ok, false);
  assert.match(noNote.error, /Note/);
  assert.equal(counters.upserts, 0);
  assert.equal(note.references.length, 0);
});

// ------------------------------------------------------------ wiring pins ---

test("the citation API exports the interchange trio behind typeof guards", () => {
  assert.ok(
    DOI.includes(
      'bibtex: typeof exportBibTeX === "function" ? exportBibTeX : undefined, csljson: typeof exportCSLJSON === "function" ? exportCSLJSON : undefined, importReferences: typeof importReferences === "function" ? importReferences : undefined };'
    ),
    "the interchange keys must be the guarded tail of the export"
  );
  for (const key of ["audit:", "surnames:", "addFromCitation:", "removeReference", "evidence:", "formatInText:", "paperKey:", "entryHtml:", "verify:"]) {
    assert.ok(DOI.includes(key), "old export key " + key + " must remain");
  }
});

test("the DOCX export composes the References section like print does", () => {
  assert.ok(
    EDITOR.includes("cleanForDocumentExport(bodyMarkup + paperussReferencesSectionHtml(currentNote, bodyMarkup))"),
    "DOCX must run the same builder print composition runs"
  );
  assert.ok(EDITOR.includes("const bodyMarkup = getDocumentOutputHtml(currentNote);"));
});

test("the citation picker carries the interchange row", () => {
  for (const pin of [
    'id="paperussCiteExportBib"',
    'id="paperussCiteExportCsl"',
    'id="paperussCiteImportBtn"',
    'id="paperussCiteImportFile"',
    'accept=".bib,.csl,.json,text/plain,application/json"',
    'api.bibtex(refs)',
    'api.csljson(refs)',
    'api.importReferences(note, text)',
    "downloadDocumentBlob(new Blob([text]",
  ]) {
    assert.ok(EDITOR.includes(pin), "picker must contain " + pin);
  }
});