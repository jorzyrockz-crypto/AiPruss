const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Citation PR C - live Crossref verification. The DOI Verifier could always
// compare an entry with its record, but the outcome stopped at the
// notification. PR C writes the outcome onto the stored entry
// (verified / verifiedAt / verifiedIssue), flips data-cite-status on the
// chips that cite it, and runs the check automatically when a source with a
// DOI is inserted. These tests load the real helper source out of bundle-13
// into a vm (the prose.test.js pattern) with the lookup layer stubbed, so
// the persistence rules - not the network - are what gets pinned.

const DOI = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");
const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");

function load(opts = {}) {
  const start = DOI.indexOf("  const registryVerifyPending = new Set();");
  assert.ok(start > 0, "verification helpers not found in bundle-13");
  const end = DOI.indexOf("window._paperussCitations = {", start);
  assert.ok(end > start, "the export line must follow the helpers");
  const src = DOI.slice(start, end).replace(/\r/g, "");
  const counters = { persist: 0, sync: 0 };
  const ctx = {
    window: {},
    counters,
    normalizeDoi: (s) => String(s || "").trim(),
    normalizePaperKey: (r) =>
      r && r.doi
        ? "doi:" + String(r.doi).toLowerCase()
        : "title:" + String((r && r.title) || "").toLowerCase() + "::" + String((r && r.year) || ""),
    schedulePrimaryPersist: () => { counters.persist++; },
    syncReferencesLeafHtml: () => { counters.sync++; },
    verifyDoiMetadata: opts.verifyDoiMetadata || (async () => null),
    compareDoiRecord: opts.compareDoiRecord || (() => ({ ok: true, issues: [] })),
    verifyReferenceList: opts.verifyReferenceList || (async () => ({ results: [], counts: {}, total: 0 })),
  };
  vm.createContext(ctx);
  vm.runInContext(
    src +
      "\nthis.RUN = runReferenceVerification; this.SCHEDULE = scheduleRegistryVerification; this.PATCH = patchVerifiedChipStatuses; this.ISSUE = registryIssueText;",
    ctx
  );
  return { ctx, counters, RUN: ctx.RUN, SCHEDULE: ctx.SCHEDULE, PATCH: ctx.PATCH, ISSUE: ctx.ISSUE };
}

// The vm shares the event loop with the host, so a setImmediate checkpoint
// drains every pending microtask inside the vm realm.
const flush = () => new Promise((r) => setImmediate(r));

const chip = (key, status) =>
  '<span class="paperuss-citation-chip" data-cite-key="' + key + '" data-cite-label="(Reyes, 2019)" data-cite-status="' +
  status +
  '" data-cite-insert-id="cci-x" contenteditable="false">(Reyes, 2019)</span>';

const foundRow = (note, i, ok, issues) => ({
  index: i,
  entry: note.references[i],
  status: "found",
  reason: "",
  comparison: ok ? { ok: true, issues: [] } : { ok: false, issues: issues || [] },
});

// ------------------------------------------------------------- verify-all ---

test("a matching entry is persisted as verified with a timestamp", async () => {
  const note = { references: [{ title: "Coastal change", authors: "Reyes, A.", year: 2019, doi: "10.1/a" }] };
  const { RUN, counters } = load({
    verifyReferenceList: async () => ({ results: [foundRow(note, 0, true)], counts: { match: 1 }, total: 1 }),
  });
  const res = await RUN(note);
  assert.equal(res.changed, 1);
  assert.equal(note.references[0].verified, true);
  assert.equal(note.references[0].verifiedIssue, "");
  assert.ok(typeof note.references[0].verifiedAt === "number");
  assert.equal(counters.persist, 1);
  // The References leaf header counts verifications, so it must resync.
  assert.equal(counters.sync, 1);
});

test("a mismatching entry keeps verified false and names the issue", async () => {
  const note = { references: [{ title: "Coastal change", authors: "Reyes, A.", year: 2019, doi: "10.1/a" }] };
  const { RUN } = load({
    verifyReferenceList: async () => ({
      results: [foundRow(note, 0, false, [{ field: "year", filed: "2019", registry: "2020", reason: "year differs" }])],
      counts: { mismatch: 1 },
      total: 1,
    }),
  });
  const res = await RUN(note);
  assert.equal(res.changed, 1);
  assert.equal(note.references[0].verified, false);
  assert.match(note.references[0].verifiedIssue, /year: filed "2019", Crossref has "2020"/);
});

test("a 404, an outage, or a malformed DOI never downgrades or touches the entry", async () => {
  const note = { references: [{ title: "A", doi: "10.9/b" }, { title: "B", doi: "10.1/c" }, { title: "C" }] };
  const { RUN, counters } = load({
    verifyReferenceList: async () => ({
      results: [
        { index: 0, entry: note.references[0], status: "not-found", reason: "Crossref has no record", comparison: null },
        { index: 1, entry: note.references[1], status: "unavailable", reason: "DNS fail", comparison: null },
        { index: 2, entry: note.references[2], status: "malformed", reason: "No DOI given.", comparison: null },
      ],
      counts: { notFound: 1, unavailable: 1, malformed: 1 },
      total: 3,
    }),
  });
  const res = await RUN(note);
  assert.equal(res.changed, 0);
  // Absence of evidence is not evidence of absence: an outage must not
  // downgrade an entry an earlier check confirmed.
  assert.equal(note.references[0].verified, undefined);
  assert.equal(note.references[1].verified, undefined);
  assert.equal(note.references[2].verified, undefined);
  assert.equal(counters.persist, 0);
  assert.equal(counters.sync, 0);
});

test("re-verifying an unchanged match writes nothing", async () => {
  const note = { references: [{ title: "A", doi: "10.1/a", verified: true, verifiedIssue: "", verifiedAt: 1 }] };
  const { RUN, counters } = load({
    verifyReferenceList: async () => ({ results: [foundRow(note, 0, true)], counts: { match: 1 }, total: 1 }),
  });
  const res = await RUN(note);
  assert.equal(res.changed, 0);
  assert.equal(note.references[0].verifiedAt, 1, "a re-check that changes nothing must not rewrite the timestamp");
  assert.equal(counters.persist, 0);
});

test("a note without a reference list is a no-op, not a crash", async () => {
  const { RUN } = load();
  const res = await RUN({});
  assert.deepEqual(JSON.parse(JSON.stringify(res)), { changed: 0, counts: null, total: 0, results: [] });
});

test("verify-all forwards onResult and fetchImpl to the lookup layer", async () => {
  let seen = null;
  const note = { references: [{ title: "A", doi: "10.1/a" }] };
  const { RUN } = load({
    verifyReferenceList: async (n, opts) => {
      seen = opts;
      return { results: [], counts: {}, total: 0 };
    },
  });
  const marker = () => {};
  await RUN(note, { onResult: marker, fetchImpl: "stub-fetch" });
  assert.equal(seen.onResult, marker);
  assert.equal(seen.fetchImpl, "stub-fetch");
});

// ------------------------------------------------------------ chip patches ---

test("verification flips the chip status in stored leaves", () => {
  const note = {
    leaves: [{ id: "l1", content: "<p>" + chip("doi:10.1/a", "unverified") + " and " + chip("doi:10.2/b", "unverified") + "</p>" }],
  };
  const { PATCH } = load();
  const patched = PATCH(note, [{ entry: { doi: "10.1/a" }, status: "found", comparison: { ok: true } }]);
  assert.equal(patched, 1);
  assert.match(note.leaves[0].content, /data-cite-key="doi:10\.1\/a"[^>]*data-cite-status="verified"/);
  assert.match(note.leaves[0].content, /data-cite-key="doi:10\.2\/b"[^>]*data-cite-status="unverified"/);
});

test("a mismatch demotes an already-verified chip", () => {
  const note = { leaves: [{ id: "l1", content: chip("doi:10.1/a", "verified") }] };
  const { PATCH } = load();
  const patched = PATCH(note, [{ entry: { doi: "10.1/a" }, status: "found", comparison: { ok: false, issues: [] } }]);
  assert.equal(patched, 1);
  assert.match(note.leaves[0].content, /data-cite-status="unverified"/);
});

test("patching leaves without the cited chips alone", () => {
  const note = { leaves: [{ id: "l1", content: "<p>plain prose</p>" }] };
  const { PATCH } = load();
  assert.equal(PATCH(note, [{ entry: { doi: "10.1/a" }, status: "found", comparison: { ok: true } }]), 0);
  assert.equal(note.leaves[0].content, "<p>plain prose</p>");
});

test("issue text names the field, the filed value, and the registry value", () => {
  const { ISSUE } = load();
  const text = ISSUE({
    ok: false,
    issues: [
      { field: "title", filed: "Coastal change", registry: "Coastal changes" },
      { field: "year", filed: "2019", registry: "2020" },
    ],
  });
  assert.equal(text, 'title: filed "Coastal change", Crossref has "Coastal changes"; year: filed "2019", Crossref has "2020"');
});

// ------------------------------------------------------- insert-time check ---

test("insert-time verification skips entries without a DOI and already-verified entries", async () => {
  let calls = 0;
  const { SCHEDULE } = load({
    verifyDoiMetadata: async () => {
      calls++;
      return null;
    },
  });
  const note = { references: [{ title: "No DOI" }, { title: "Done", doi: "10.1/x", verified: true }] };
  SCHEDULE(note, note.references[0]);
  SCHEDULE(note, note.references[1]);
  await flush();
  assert.equal(calls, 0);
});

test("insert-time verification promotes a confirmed source and flips its chip", async () => {
  const note = {
    references: [{ title: "Coastal change", authors: "Reyes, A.", year: 2019, doi: "10.1/a" }],
    leaves: [{ id: "l1", content: "<p>see " + chip("doi:10.1/a", "unverified") + "</p>" }],
  };
  const { SCHEDULE, counters } = load({
    verifyDoiMetadata: async () => ({ title: "Coastal change" }),
    compareDoiRecord: () => ({ ok: true, issues: [] }),
  });
  SCHEDULE(note, note.references[0]);
  await flush();
  assert.equal(note.references[0].verified, true);
  assert.equal(note.references[0].verifiedIssue, "");
  assert.ok(typeof note.references[0].verifiedAt === "number");
  assert.match(note.leaves[0].content, /data-cite-status="verified"/);
  assert.equal(counters.persist, 1);
});

test("insert-time verification records a named issue when the registry disagrees", async () => {
  const note = { references: [{ title: "Coastal change", year: 2019, doi: "10.1/a" }], leaves: [] };
  const { SCHEDULE } = load({
    verifyDoiMetadata: async () => ({ title: "Coastal change" }),
    compareDoiRecord: () => ({ ok: false, issues: [{ field: "year", filed: "2019", registry: "2020" }] }),
  });
  SCHEDULE(note, note.references[0]);
  await flush();
  assert.equal(note.references[0].verified, false);
  assert.match(note.references[0].verifiedIssue, /year: filed "2019", Crossref has "2020"/);
});

test("an unreachable registry is silence: no write, no throw, and a retry still works", async () => {
  let calls = 0;
  const note = { references: [{ title: "A", doi: "10.1/a" }], leaves: [] };
  const { SCHEDULE, counters } = load({
    verifyDoiMetadata: async () => {
      calls++;
      return null;
    },
  });
  SCHEDULE(note, note.references[0]);
  await flush();
  assert.equal(calls, 1);
  assert.equal(note.references[0].verified, undefined);
  assert.equal(counters.persist, 0);
  SCHEDULE(note, note.references[0]);
  await flush();
  assert.equal(calls, 2, "the pending set must release so a later attempt can run");
});

test("a double insert fires one lookup, not two", async () => {
  let calls = 0;
  let release;
  const gate = new Promise((r) => {
    release = r;
  });
  const note = { references: [{ title: "A", doi: "10.1/a" }], leaves: [] };
  const { SCHEDULE } = load({
    verifyDoiMetadata: async () => {
      calls++;
      await gate;
      return null;
    },
  });
  SCHEDULE(note, note.references[0]);
  SCHEDULE(note, note.references[0]);
  await flush();
  assert.equal(calls, 1);
  release(null);
  await flush();
});

// ------------------------------------------------------------ wiring pins ---

test("the citation API exports verify behind a typeof guard, additively", () => {
  // Pin the prefix, not the terminator: citation-interop.test.js owns the
  // newest export keys (bibtex / csljson / importReferences), so later
  // additive keys must not break this pin.
  assert.ok(
    DOI.includes('verify: typeof runReferenceVerification === "function" ? runReferenceVerification : undefined'),
    "the verify export must stay guarded"
  );
  for (const key of ["audit:", "surnames:", "addFromCitation:", "removeReference", "evidence:", "formatInText:", "paperKey:", "entryHtml:"]) {
    assert.ok(DOI.includes(key), "old export key " + key + " must remain");
  }
});

test("upsert hands every inserted citation to the background verifier", () => {
  assert.ok(DOI.includes("scheduleRegistryVerification(note, note.references[finalIndex >= 0 ? finalIndex : 0] || cleanEntry);"));
});

test("the audit counts Crossref-verified entries for the pane badge", () => {
  assert.ok(DOI.includes("verifiedCount: entries.filter((e) => e.ref && e.ref.verified === true).length,"));
  assert.ok(EDITOR.includes('stat("Crossref-verified", audit.verifiedCount || 0)'));
  assert.ok(EDITOR.includes('stat("Crossref-verified", rerun.verifiedCount || 0)'));
});

test("the Citations pane runs verification and no longer claims it cannot check existence", () => {
  assert.ok(EDITOR.includes('id="aiMeterCiteVerifyBtn"'));
  assert.ok(EDITOR.includes("window._paperussCitations.verify(note)"));
  assert.ok(!EDITOR.includes("it cannot tell whether a source exists"), "the old copy is no longer true");
  assert.ok(EDITOR.includes("a registry hit proves a source exists, not that it was read"));
});

test("the chip builder still derives status from the stored flag", () => {
  assert.ok(EDITOR.includes('const status = ref && ref.verified ? "verified" : "unverified";'));
});

test("the References leaf header counts verifications, not DOIs", () => {
  assert.ok(DOI.includes("verified against Crossref &bull; Check the rest with the DOI Verifier"));
  assert.ok(!DOI.includes("carry a DOI &bull;"), "verified no longer means 'has a DOI'");
});

test("a verified chip carries a quiet green edge, and print still resets it", () => {
  assert.ok(CSS.includes('.paperuss-citation-chip[data-cite-status="verified"]'));
  assert.match(
    CSS,
    /@media print\s*\{[\s\S]*?\.paperuss-citation-chip\s*\{[^}]*background:\s*transparent\s*!important/,
    "the print reset for chips must survive the new status rule"
  );
});