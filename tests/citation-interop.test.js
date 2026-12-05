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
  // Prefix-only pin on purpose: later additive PRs append export keys after
  // importReferences, so the closing brace is deliberately not part of the pin.
  assert.ok(
    DOI.includes(
      'bibtex: typeof exportBibTeX === "function" ? exportBibTeX : undefined, csljson: typeof exportCSLJSON === "function" ? exportCSLJSON : undefined, importReferences: typeof importReferences === "function" ? importReferences : undefined'
    ),
    "the interchange keys must stay guarded exports, in order"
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
// ---------------------------------------------------------- Zotero item URIs ---
// The scan rule: interoperate with the library the writer already runs. A
// pasted Zotero item link or key becomes a normal reference entry carrying its
// Zotero key, the key survives re-cites and re-imports, and an unreachable or
// private library fails with a reason instead of filing a stub. The lookup
// layer is injected, exactly like the Crossref engine - the network is never
// what gets pinned.

function loadZotero() {
  const start = DOI.indexOf("function parseZoteroUri");
  assert.ok(start > 0, "Zotero interop helpers not found in bundle-13");
  const end = DOI.indexOf("window._paperussCitations = {", start);
  assert.ok(end > start, "the export line must follow the helpers");
  const src = DOI.slice(start, end).replace(/\r/g, "");
  const counters = { upserts: 0, style: undefined };
  const ctx = {
    window: {},
    counters,
    upsertReferenceAndSyncLeaf: (note, citation, style) => {
      counters.upserts++;
      counters.style = style;
      note.references = note.references || [];
      note.references.push(Object.assign({}, citation));
      return { added: true, index: note.references.length - 1, entry: citation };
    },
  };
  vm.createContext(ctx);
  vm.runInContext(
    src +
      "\nthis.PARSE = parseZoteroUri; this.APIURL = zoteroApiUrl; this.FETCH = fetchZoteroItem; this.ENTRY = zoteroItemToEntry; this.FILE = fileZoteroReference;",
    ctx
  );
  return { ctx, counters, PARSE: ctx.PARSE, APIURL: ctx.APIURL, FETCH: ctx.FETCH, ENTRY: ctx.ENTRY, FILE: ctx.FILE };
}

function loadUpsert() {
  const start = DOI.indexOf("function upsertReferenceAndSyncLeaf");
  const end = DOI.indexOf("function insertCitationIntoActiveChapter", start);
  assert.ok(start > 0 && end > start, "the upsert helper must exist");
  const src = DOI.slice(start, end).replace(/\r/g, "");
  const counters = { sync: 0, registry: 0 };
  const ctx = {
    window: {},
    counters,
    normalizeDoi: (s) => String(s || "").trim(),
    normalizePaperKey: (r) =>
      r && r.doi
        ? "doi:" + String(r.doi).toLowerCase()
        : "title:" + String((r && r.title) || "").toLowerCase() + "::" + String((r && r.year) || ""),
    syncReferencesLeafHtml: () => { counters.sync++; },
    scheduleRegistryVerification: () => { counters.registry++; },
  };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.UPSERT = upsertReferenceAndSyncLeaf;", ctx);
  return { ctx, counters, UPSERT: ctx.UPSERT };
}

// The data API returns Zotero's own item shape; the tests pin that the normalizer
// also accepts the CSL-JSON dialect, and that neither shape slips past the guard.
const zoteroItem = (over = {}) =>
  Object.assign(
    {
      key: "ABCD1234",
      version: 2,
      itemType: "journalArticle",
      title: "Mangrove recovery after typhoon disturbance",
      creator: [
        { creatorType: "author", firstName: "Alfredo", lastName: "Reyes" },
        { creatorType: "author", firstName: "Ciel", lastName: "Cruz" },
      ],
      date: "2024-06-01",
      containerTitle: "Philippine Journal of Science",
      DOI: "10.1234/pjs.2024.001",
      url: "https://example.org/mangrove",
    },
    over
  );

const webLink = "https://www.zotero.org/users/42/items/ABCD1234";
const okResponse = (item) => async () => ({ ok: true, status: 200, json: async () => item });

test("Zotero URIs parse from the desktop protocol, the web link, and a bare key", () => {
  const { PARSE } = loadZotero();
  const j = (v) => JSON.parse(JSON.stringify(v));
  assert.deepEqual(j(PARSE("zotero://select/items/ABCD1234")), { key: "ABCD1234", owner: "", ownerType: "" });
  assert.deepEqual(j(PARSE("zotero://select/library/items/abcd1234")), { key: "ABCD1234", owner: "", ownerType: "" }, "lowercase keys are normalized");
  assert.deepEqual(j(PARSE(webLink)), { key: "ABCD1234", owner: "42", ownerType: "user" });
  assert.deepEqual(j(PARSE("https://www.zotero.org/groups/5426428/items/xy9z2w7q")), { key: "XY9Z2W7Q", owner: "5426428", ownerType: "group" });
  assert.deepEqual(j(PARSE("http://zotero.org/users/7/items/ABCD1234/?v=1")), { key: "ABCD1234", owner: "7", ownerType: "user" }, "query strings ride along");
  assert.deepEqual(j(PARSE("  ABCD1234  ")), { key: "ABCD1234", owner: "", ownerType: "" }, "a bare key parses");
  assert.equal(PARSE("https://example.com/users/1/items/ABCD1234"), null, "a lookalike domain is not a Zotero link");
  assert.equal(PARSE("https://www.zotero.org/users/abc/items/ABCD1234"), null, "the library id is numeric");
  assert.equal(PARSE("https://www.zotero.org/users/1/items/abc"), null, "the key length is bounded");
  assert.equal(PARSE("hello world"), null);
  assert.equal(PARSE("doi:10.1/a"), null);
  assert.equal(PARSE(""), null);
  assert.equal(PARSE(null), null);
  assert.equal(PARSE(undefined), null);
});

test("the lookup hits the data API and every failure carries an honest reason", async () => {
  const { FETCH, APIURL, counters } = loadZotero();
  assert.equal(APIURL({ key: "ABCD1234", owner: "42", ownerType: "user" }), "https://api.zotero.org/users/42/items/ABCD1234");
  assert.equal(APIURL({ key: "XY9Z2W7Q", owner: "99", ownerType: "group" }), "https://api.zotero.org/groups/99/items/XY9Z2W7Q");

  let seen = [];
  const spyFetch = async (url) => { seen.push(url); return { ok: true, status: 200, json: async () => zoteroItem() }; };
  const res = await FETCH({ key: "ABCD1234", owner: "42", ownerType: "user" }, { fetchImpl: spyFetch });
  assert.equal(res.ok, true);
  assert.equal(res.item.title, "Mangrove recovery after typhoon disturbance");
  await FETCH({ key: "XY9Z2W7Q", owner: "99", ownerType: "group" }, { fetchImpl: spyFetch });
  assert.deepEqual(seen, ["https://api.zotero.org/users/42/items/ABCD1234", "https://api.zotero.org/groups/99/items/XY9Z2W7Q"]);

  // A key without a library never reaches the network.
  let touched = 0;
  const noOwner = await FETCH({ key: "ABCD1234", owner: "", ownerType: "" }, { fetchImpl: async () => { touched++; return { ok: true }; } });
  assert.equal(noOwner.ok, false);
  assert.match(noOwner.reason, /carries no library/);
  assert.equal(touched, 0);
  assert.equal(counters.upserts, 0);

  const nf = await FETCH({ key: "ABCD1234", owner: "42", ownerType: "user" }, { fetchImpl: async () => ({ ok: false, status: 404 }) });
  assert.equal(nf.ok, false);
  assert.match(nf.reason, /private, deleted, or the key is wrong/);
  const forb = await FETCH({ key: "ABCD1234", owner: "42", ownerType: "user" }, { fetchImpl: async () => ({ ok: false, status: 403 }) });
  assert.match(forb.reason, /public reads/);
  const teapot = await FETCH({ key: "ABCD1234", owner: "42", ownerType: "user" }, { fetchImpl: async () => ({ ok: false, status: 418 }) });
  assert.match(teapot.reason, /HTTP 418/);
  const off = await FETCH({ key: "ABCD1234", owner: "42", ownerType: "user" }, { fetchImpl: async () => { throw new Error("boom"); } });
  assert.match(off.reason, /offline/);
  const badJson = await FETCH({ key: "ABCD1234", owner: "42", ownerType: "user" }, { fetchImpl: async () => ({ ok: true, status: 200, json: async () => { throw new Error("nope"); } }) });
  assert.match(badJson.reason, /cannot read/);
});

test("a Zotero item maps onto the reference entry shape, in both API dialects", () => {
  const { ENTRY } = loadZotero();
  const parsed = { key: "ABCD1234", owner: "42", ownerType: "user" };
  const entry = ENTRY(zoteroItem(), parsed);
  assert.equal(entry.title, "Mangrove recovery after typhoon disturbance");
  assert.equal(entry.authors, "Reyes, Alfredo; Cruz, Ciel");
  assert.equal(entry.year, "2024");
  assert.equal(entry.source, "Philippine Journal of Science");
  assert.equal(entry.doi, "10.1234/pjs.2024.001");
  assert.equal(entry.url, "https://example.org/mangrove");
  assert.equal(entry.zoteroKey, "ABCD1234");
  assert.equal(entry.zoteroOwner, "42");
  assert.equal(entry.zoteroOwnerType, "user");

  // The CSL-JSON dialect: author array, issued date-parts, container-title, lowercase doi.
  const csl = ENTRY(
    {
      title: "Coral bleaching thresholds",
      author: [{ family: "Reyes", given: "A. B." }],
      issued: { "date-parts": [[2021, 3]] },
      "container-title": "Coral Reefs",
      doi: "10.2/cr.2021",
      URL: "https://example.org/coral",
    },
    { key: "ZZ9YYYY8", owner: "7", ownerType: "group" }
  );
  assert.equal(csl.authors, "Reyes, A. B.");
  assert.equal(csl.year, "2021");
  assert.equal(csl.source, "Coral Reefs");
  assert.equal(csl.doi, "10.2/cr.2021");
  assert.equal(csl.zoteroKey, "ZZ9YYYY8");
  assert.equal(csl.zoteroOwnerType, "group");

  // A data wrapper is unwrapped; an untitled item (attachment, note) is refused.
  assert.equal(ENTRY({ data: zoteroItem() }, parsed).title, "Mangrove recovery after typhoon disturbance");
  assert.equal(ENTRY({ itemType: "attachment", title: "" }, parsed), null);
  // Editors are not authors; a missing author list still files.
  const ed = ENTRY({ title: "T", creator: [{ creatorType: "editor", firstName: "Q", lastName: "Ed" }, { creatorType: "author", firstName: "A", lastName: "Thor" }] }, parsed);
  assert.equal(ed.authors, "Thor, A");
  const bare = ENTRY({ title: "T", date: "spring 1998" }, parsed);
  assert.equal(bare.authors, "Unknown Authors");
  assert.equal(bare.year, "1998");
  assert.equal(bare.source, "");
});

test("filing a Zotero link writes one entry with its key, and never writes a stub", async () => {
  const { FILE, counters } = loadZotero();
  const note = { references: [], referenceStyle: "ieee" };
  const res = await FILE(note, webLink, { fetchImpl: okResponse(zoteroItem()) });
  assert.equal(res.ok, true);
  assert.equal(res.added, true);
  assert.equal(counters.upserts, 1);
  assert.equal(counters.style, "ieee", "the note style rides through");
  assert.equal(note.references[0].zoteroKey, "ABCD1234");
  assert.equal(note.references[0].zoteroOwner, "42");
  assert.equal(note.references[0].title, "Mangrove recovery after typhoon disturbance");

  // Garbage never reaches the network and never files.
  let fetched = 0;
  const bad = await FILE(note, "not a zotero link", { fetchImpl: async () => { fetched++; return okResponse({})(  ); } });
  assert.equal(bad.ok, false);
  assert.match(bad.reason, /not a Zotero item link/);
  assert.equal(fetched, 0);
  assert.equal(counters.upserts, 1, "nothing was filed for garbage");

  // An unreachable library files nothing and says why.
  const off = await FILE(note, webLink, { fetchImpl: async () => { throw new Error("offline"); } });
  assert.equal(off.ok, false);
  assert.match(off.reason, /offline/);
  assert.equal(counters.upserts, 1, "an offline lookup leaves the list untouched");

  // An attachment-shaped item files nothing - no stub entries in a bibliography.
  const att = await FILE(note, webLink, { fetchImpl: okResponse({ title: "", itemType: "attachment" }) });
  assert.equal(att.ok, false);
  assert.match(att.reason, /without a title/);
  assert.equal(counters.upserts, 1, "an attachment never becomes a reference");

  // A bare key without its library is refused before any fetch.
  const noLib = await FILE(note, "ABCD1234", { fetchImpl: async () => { throw new Error("must not fetch"); } });
  assert.equal(noLib.ok, false);
  assert.match(noLib.reason, /carries no library/);

  // No note, no filing.
  const noNote = await FILE(null, webLink, { fetchImpl: okResponse(zoteroItem()) });
  assert.equal(noNote.ok, false);
  assert.match(noNote.reason, /Note/);
});

test("a Zotero key survives re-cites and re-imports of the same paper", () => {
  const { UPSERT, counters } = loadUpsert();
  const note = { references: [], leaves: [], activeLeafId: null };
  const first = UPSERT(note, { title: "Mangrove recovery", authors: "Reyes, A.", year: "2024", doi: "10.1/m", zoteroKey: "abcd1234", zoteroOwner: "42", zoteroOwnerType: "user" });
  assert.equal(first.added, true);
  assert.equal(note.references[0].zoteroKey, "ABCD1234", "the stored key is normalized");
  assert.equal(note.references[0].zoteroOwner, "42");
  assert.equal(note.references[0].zoteroOwnerType, "user");

  // A re-cite without a Zotero key must not drop the stored one.
  UPSERT(note, { title: "Mangrove recovery", authors: "Reyes, A.", year: "2024", doi: "10.1/m" });
  assert.equal(note.references.length, 1);
  assert.equal(note.references[0].zoteroKey, "ABCD1234", "the key rides through the update spread");
  assert.equal(note.references[0].zoteroOwner, "42");

  // A plain import never grows the fields at all.
  const plain = { references: [], leaves: [], activeLeafId: null };
  UPSERT(plain, { title: "Coral", authors: "Cruz, C.", year: "2021", doi: "" });
  assert.equal("zoteroKey" in plain.references[0], false, "non-Zotero entries keep their shape");
  assert.ok(counters.sync >= 3, "every write resyncs the References leaf");
  assert.equal(counters.registry, 3, "background verification still runs for every write");
});

test("the picker files Zotero links from its interop row, with an open action", () => {
  const btnAt = EDITOR.indexOf('id="paperussCiteZoteroBtn"');
  assert.ok(btnAt > 0, "the Zotero button sits in the picker");
  assert.ok(EDITOR.slice(btnAt - 300, btnAt + 300).includes("File a reference from a Zotero item link"), "the button says what it does");

  const handlerAt = EDITOR.indexOf('host.querySelector("#paperussCiteZoteroBtn").onclick');
  assert.ok(handlerAt > 0, "the button is wired");
  const handlerBody = EDITOR.slice(handlerAt, handlerAt + 2200);
  assert.ok(handlerBody.includes("api.fileZotero(note, text"), "it files through the engine");
  assert.ok(handlerBody.includes('prompt("Paste a Zotero item link'), "it asks for the link in the house prompt voice");
  assert.ok(handlerBody.includes("setInteropMsg(reason, true)"), "a failed lookup speaks in the interop row");
  assert.ok(handlerBody.includes('actionLabel: "Open in Zotero"'), "the success toast offers the open action");
  assert.ok(handlerBody.includes("paperussOpenZoteroItem(res.entry)"), "the action opens the filed entry");
  assert.ok(handlerBody.includes("refresh();"), "the row list refreshes after filing");

  const openAt = EDITOR.indexOf("function paperussOpenZoteroItem(entry)");
  assert.ok(openAt > 0, "the open helper exists");
  const openBody = EDITOR.slice(openAt, openAt + 1000);
  assert.ok(openBody.includes("https://www.zotero.org/"), "a known owner opens the public page");
  assert.ok(openBody.includes("zotero://select/items/"), "a key-only entry falls back to the desktop protocol");
  assert.ok(openBody.includes('"_blank", "noopener"'), "the web page opens in a new tab");

  // Linked rows carry the tag and the key is searchable.
  assert.ok(EDITOR.includes('(ref.zoteroKey ? " - in Zotero" : "")'), "linked rows carry the tag");
  assert.ok(EDITOR.includes("[ref.title, ref.authors, ref.doi, ref.source, ref.year, ref.zoteroKey]"), "search matches the key");
});

test("the engine exports the Zotero helpers behind typeof guards, additively", () => {
  assert.ok(DOI.includes('zoteroUri: typeof parseZoteroUri === "function" ? parseZoteroUri : undefined'), "parse is exported guarded");
  assert.ok(DOI.includes('fileZotero: typeof fileZoteroReference === "function" ? fileZoteroReference : undefined'), "filing is exported guarded");
  // The interchange keys keep their guarded prefix; the Zotero keys extend it.
  const exportAt = DOI.indexOf("window._paperussCitations = {");
  assert.ok(exportAt > 0);
  const exportLine = DOI.slice(exportAt, DOI.indexOf("\n", exportAt));
  assert.ok(exportLine.indexOf("importReferences:") < exportLine.indexOf("zoteroUri:"), "additive order: the Zotero keys come after the interchange keys");
  assert.ok(exportLine.replace(/\r+$/, "").endsWith("};"), "the export object still closes");
});
