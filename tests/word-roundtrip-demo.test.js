const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Word round-trip demo - COMPETITIVE-SCAN product move #2 ("hero the Word
// round-trip"). The loop (export -> annotate in Word -> readDocxComments ->
// threads) already exists; this demo makes it discoverable and instant:
// download a sample manuscript that already carries three advisor comments,
// then import it back. The download runs through the REAL export machinery
// surface (htmlDocx + Veins importThreads/decorateDocxBlob), so the tests
// vm-load the actual function with the libraries stubbed and pin:
//   - the comments are attached through the documented interop calls
//   - nothing persists under the synthetic demo id afterwards
//   - missing exporters fail honestly instead of downloading a comment-less
//     file and calling it a demo

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

function downloadSlice() {
  const start = EDITOR.indexOf("async function paperussDownloadWordRoundTripDemoDocx");
  assert.ok(start > 0, "the demo download must exist");
  const end = EDITOR.indexOf("function exportCurrentNoteHtml", start);
  assert.ok(end > start, "the download must precede exportCurrentNoteHtml");
  return EDITOR.slice(start, end).replace(/\r/g, "");
}

function loadDemo(opts = {}) {
  const captured = { toasts: [], downloads: [], imported: null, decorated: null, saves: 0 };
  const db = { notes: {} };
  const ctx = {
    captured,
    toast: (msg, action, options) => captured.toasts.push({ msg, action, options }),
    downloadDocumentBlob: (blob, name) => captured.downloads.push({ blob, name }),
    paperussVeinsDb: db,
    paperussSaveVeinsDb: () => { captured.saves++; },
    window: {
      JSZip: opts.noJSZip ? undefined : function JSZip() {},
      htmlDocx: opts.noHtmlDocx ? undefined : {
        asBlob: (html) => { captured.blobHtml = html; return { fake: "blob", html }; },
      },
      _paperussVeinsInterop: {
        importThreads: (noteId, leafId, threads, meta) => {
          captured.imported = { noteId, leafId, threads, meta };
          // mirror the real store write so the cleanup pin is meaningful
          db.notes[noteId] = { members: [], threads: threads.slice(), activity: [], createdAt: Date.now() };
          return threads.length;
        },
        decorateDocxBlob: opts.decorateThrows
          ? async () => { throw new Error("zip exploded"); }
          : async (blob, spec) => { captured.decorated = spec; return { fake: "blob", decorated: true }; },
      },
    },
  };
  vm.createContext(ctx);
  vm.runInContext(downloadSlice() + "\nthis.RUN = paperussDownloadWordRoundTripDemoDocx;", ctx);
  return { ctx, captured, db, RUN: ctx.RUN };
}

test("the demo download attaches comments through the real interop surface", async () => {
  const { captured, RUN } = loadDemo();
  await RUN();
  assert.ok(captured.imported, "threads must be seeded through importThreads");
  assert.equal(captured.imported.noteId, "paperuss-demo-wordroundtrip");
  assert.equal(captured.imported.leafId, "demo-leaf");
  assert.equal(captured.imported.threads.length, 3);
  const keys = captured.imported.threads.map((t) => t.externalKey);
  assert.equal(new Set(keys).size, 3, "externalKeys must be unique (re-run safe)");
  for (const t of captured.imported.threads) {
    assert.ok(t.authorName && t.body && t.anchor && t.anchor.quote, "each thread carries author, body and an anchored quote");
  }
  // field-by-field: the spec object is created in the vm realm and would
  // fail strict deepEqual on prototype identity alone
  assert.equal(captured.decorated.noteId, "paperuss-demo-wordroundtrip");
  assert.equal(captured.decorated.leafId, "demo-leaf");
  assert.equal(captured.decorated.title, "Advisor Round-Trip Demo");
  assert.equal(captured.downloads.length, 1, "exactly one download");
  assert.equal(captured.downloads[0].name, "advisor-round-trip-demo.docx");
  assert.ok(captured.toasts.some((t) => t.msg.includes("Demo manuscript downloaded")), "the success toast names the next step");
});

test("the anchored quotes all appear in the sample manuscript", async () => {
  const { captured, RUN } = loadDemo();
  await RUN();
  const html = String(captured.blobHtml || "");
  assert.ok(html.includes("Advisor Round-Trip Demo"), "the sample has a title");
  for (const t of captured.imported.threads) {
    assert.ok(html.includes(t.anchor.quote), "quote must exist in the sample: " + t.anchor.quote);
  }
});

test("nothing persists under the synthetic demo id", async () => {
  const { db, captured, RUN } = loadDemo();
  await RUN();
  assert.ok(captured.imported, "the stub wrote a store entry");
  assert.equal(db.notes["paperuss-demo-wordroundtrip"], undefined, "the demo entry is cleaned up");
  assert.ok(captured.saves >= 1, "the cleanup persists the store");
});

test("a failed decorate still cleans up and fails honestly", async () => {
  const { db, captured, RUN } = loadDemo({ decorateThrows: true });
  await RUN();
  assert.equal(db.notes["paperuss-demo-wordroundtrip"], undefined, "finally-block cleanup runs even on failure");
  assert.equal(captured.downloads.length, 0, "a broken demo must not download");
  assert.ok(captured.toasts.some((t) => t.options && t.options.tone === "error"), "the failure is stated, not swallowed");
});

test("missing exporters fail honestly instead of downloading a comment-less file", async () => {
  const a = loadDemo({ noHtmlDocx: true });
  await a.RUN();
  assert.equal(a.captured.downloads.length, 0);
  assert.ok(a.captured.toasts.some((t) => t.msg.includes("still loading")));
  const b = loadDemo({ noJSZip: true });
  await b.RUN();
  assert.equal(b.captured.downloads.length, 0, "no JSZip means no comments, so no download");
});

// ------------------------------------------------------------- dialog pins ---

test("the demo dialog wires download, import-back, and the Veins panel", () => {
  const start = EDITOR.indexOf("function paperussOpenWordRoundTripDemo");
  assert.ok(start > 0, "the dialog must exist");
  const end = EDITOR.indexOf("async function paperussDownloadWordRoundTripDemoDocx", start);
  const body = EDITOR.slice(start, end);
  assert.ok(body.includes('host.id = "paperussWordRoundTripOverlay"'), "the dialog owns its overlay id");
  assert.ok(body.includes('id="paperussWordRoundTripDownload"'), "download button");
  assert.ok(body.includes('id="paperussWordRoundTripImport"'), "import-back button");
  assert.ok(body.includes('id="paperussWordRoundTripVeins"'), "Veins comments button");
  assert.ok(body.includes('document.getElementById("documentImportFile")'), "import-back reuses the shell document import input");
  assert.ok(body.includes('openPaperussVeins("comments")'), "the comments panel is one click away");
  assert.ok(body.includes('ev.key === "Escape"'), "Escape closes");
  assert.ok(body.includes("if (ev.target === host) close();"), "outside click closes");
  // the loop is explained in the app's voice, in three steps
  assert.ok(body.includes("Download the demo manuscript"), "step 1");
  assert.ok(body.includes("Open it in Word"), "step 2");
  assert.ok(body.includes("Import it back"), "step 3");
});

test("the command palette offers the Word Round-Trip Demo", () => {
  assert.ok(
    EDITOR.includes('{ id: "word_roundtrip_demo", title: "Word Round-Trip Demo", badge: "Research", icon: "message-square-text", action: () => paperussOpenWordRoundTripDemo() }'),
    "the palette entry must exist"
  );
  // and it sits next to the citation entries, Research badge
  const citeAt = EDITOR.indexOf('{ id: "cite_insert"');
  const demoAt = EDITOR.indexOf('{ id: "word_roundtrip_demo"');
  assert.ok(citeAt > 0 && demoAt > citeAt && demoAt - citeAt < 600, "the demo belongs to the Research cluster");
});
