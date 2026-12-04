const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// Offline PDF-to-Leaves conversion (Option A: vendored pdf.js).
//
// Before this work the Herbarium viewer, the AI text decoder and every PDF
// feature loaded pdf.js from jsDelivr at runtime, and the shell service
// worker explicitly never caches external resources - so none of it was
// truly offline. This suite pins the vendored runtime, the local-first
// loaders (CDN kept as fallback), the new Convert PDF to Leaves flow, and
// the shell precache entries.

const root = path.join(__dirname, "..");
const VENDOR = "assets/vendor/pdfjs-5.7.284";
const b10 = fs.readFileSync(path.join(root, "assets", "bundle-10.js"), "latin1");
const b13 = fs.readFileSync(path.join(root, "assets", "bundle-13.js"), "latin1");
const sw = fs.readFileSync(path.join(root, "paperuss-sw.js"), "utf8");

// ------------------------------------------------- the vendored runtime ---

test("the vendored pdf.js runtime is present, sized and licensed", () => {
  const core = fs.statSync(path.join(root, VENDOR, "pdf.min.js"));
  const worker = fs.statSync(path.join(root, VENDOR, "pdf.worker.js"));
  const lic = fs.readFileSync(path.join(root, VENDOR, "LICENSE"), "utf8");
  assert.ok(core.size > 300000, "pdf.min.js looks truncated: " + core.size);
  assert.ok(worker.size > 900000, "pdf.worker.js looks truncated: " + worker.size);
  assert.match(lic, /Apache License/, "the vendored copy must ship its license");
  const coreSrc = fs.readFileSync(path.join(root, VENDOR, "pdf.min.js"), "utf8");
  assert.ok(coreSrc.includes("GlobalWorkerOptions"), "this must be the real pdf.js build");
  assert.ok(coreSrc.includes('type:"module"'), "the worker must spawn as a module worker");
});

test("the vendor folder explains itself", () => {
  const readme = fs.readFileSync(path.join(root, "assets", "vendor", "README.md"), "utf8");
  assert.match(readme, /pdfjs-5\.7\.284/);
  assert.match(readme, /not.*vendored|cmaps/i, "the cmaps trade-off must be documented");
});

// ------------------------------------------- bundle-10: viewer/forms load ---

test("ensurePdfJsRuntime loads the vendored pdf.js before the CDN", () => {
  assert.ok(b10.includes(`var PDFJS_LOCAL="${VENDOR}/pdf.min.js";`));
  assert.ok(b10.includes(`var PDFJS_WORKER_LOCAL="${VENDOR}/pdf.worker.js";`));
  const start = b10.indexOf("async function ensurePdfJsRuntime()");
  assert.ok(start > 0);
  const end = b10.indexOf("async function ensurePdfLibRuntime()", start);
  assert.ok(end > start);
  const body = b10.slice(start, end);
  assert.ok(body.includes("loadLocal()"), "a local loader must exist");
  assert.ok(body.includes("loadCdn()"), "the CDN fallback must stay");
  assert.ok(body.indexOf("loadLocal()") < body.indexOf("loadCdn()"), "local must win the race");
  assert.ok(b10.includes("https://cdn.jsdelivr.net/npm/pdfjs-dist@5.7.284/build/pdf.min.mjs"),
    "the pinned CDN fallback URL must stay");
});

// ------------------------------------------ bundle-13: AI text decoder ---

test("ensurePdfTextRuntime loads the vendored pdf.js before the CDN", () => {
  assert.ok(b13.includes(`const PDFJS_VENDOR_BASE = "${VENDOR}/";`));
  const start = b13.indexOf("function ensurePdfTextRuntime()");
  assert.ok(start > 0);
  const end = b13.indexOf("async function decodePdfFile", start);
  assert.ok(end > start);
  const body = b13.slice(start, end);
  assert.ok(body.includes('paperussPdfJsUrl("pdf.min.js")'), "the local module must be imported");
  assert.ok(body.includes("PDFJS_CDN_BASE + \"pdf.min.mjs\""), "the CDN fallback must stay");
  assert.ok(body.indexOf("loadPdfJsModule(paperussPdfJsUrl") < body.indexOf("PDFJS_CDN_BASE +"),
    "local must win");
});

// --------------------------------------------- the Convert PDF to Leaves ---

test("the Herbarium home renders a Convert PDF to Leaves button with exactly one handler", () => {
  assert.equal(b10.split("data-herbarium-convert-leaves").length - 1, 2,
    "exactly one markup site plus one click-handler site");
  assert.ok(b10.includes("> Convert PDF to Leaves</button>"));
  assert.ok(b10.includes('input.accept="application/pdf,.pdf"'));
  // the pre-existing Import PDF button is untouched
  assert.equal(b10.split("data-herbarium-import").length - 1 >= 2, true);
});

test("the converter uses room-sized caps and page markers, not the AI context caps", () => {
  assert.ok(b10.includes("const PDF_TO_LEAVES_MAX_PAGES = 500;"));
  assert.ok(b10.includes("const PDF_TO_LEAVES_MAX_CHARS = 500000;"));
  assert.ok(b10.includes("--- Page ${i} ---"), "extraction keeps the --- Page N --- markers");
  // the AI attachment decoder keeps its own caps - untouched
  assert.ok(b13.includes("chars > 35000"), "the AI decoder's 35k cap must stay");
});

test("the extractor decodes like the AI decoder: y-grouped lines, destroyed doc", () => {
  const start = b10.indexOf("async function paperussExtractPdfTextForLeaves(file,onProgress)");
  assert.ok(start > 0, "the extractor must accept an onProgress callback");
  const body = b10.slice(start, start + 2200);
  assert.ok(body.includes("ensurePdfJsRuntime()"), "must reuse the local-first loader");
  assert.ok(body.includes("getTextContent()"));
  assert.ok(body.includes("Math.abs(item.transform[5]-last[5])>2"));
  assert.ok(body.includes('onProgress(i,totalPages)'), "every page must report progress");
  assert.ok(body.includes("doc.destroy"));
});

test("the converter hands off to the Leaves Architect and fails loudly on scans", () => {
  const start = b10.indexOf("async function paperussConvertPdfFileToLeaves(file)");
  assert.ok(start > 0);
  const body = b10.slice(start, start + 2600);
  assert.ok(body.includes("openCreateLeavesModal(res.text,null,"),
    "extracted text must go to the Architect with the note self-resolved");
  assert.ok(body.includes("No text layer found"), "a scanned PDF must not convert silently");
  assert.ok(body.includes("needs OCR first"), "the failure must say what PapeRuss cannot do");
  assert.ok(body.includes('if(isErr)toastError(msg);else toast(msg,null,{tone:"success"})'),
    "the notify wrapper must keep error and success tones apart");
});

test("long conversions show a live progress toast that is always cleaned up", () => {
  const start = b10.indexOf("async function paperussConvertPdfFileToLeaves(file)");
  const body = b10.slice(start, start + 2600);
  assert.ok(body.includes("paperussExtractPdfTextForLeaves(file,markProgress)"),
    "the converter must wire the extractor's progress callback");
  assert.ok(body.includes("if(total<10)return;"),
    "small documents open the Architect immediately - no toast noise");
  assert.ok(body.includes("progressToast.__paperussToast.rearm()"),
    "each page must re-arm the toast timer");
  assert.ok(body.includes("progressToast.__paperussToast.remove()"),
    "the toast must be removable");
  assert.ok(body.split("endProgress()").length - 1 >= 2,
    "every exit path (error and completion) must clear the progress toast");
  // the toast respects the notifToasts setting: suppressed means silent, never a crash
  assert.ok(body.includes("if(!progressToast)return;"));
});

// ------------------------------------------------ the shell precache list ---

test("the app shell precaches both vendored pdf.js files", () => {
  assert.ok(sw.includes(`"./assets/vendor/pdfjs-5.7.284/pdf.min.js"`));
  assert.ok(sw.includes(`"./assets/vendor/pdfjs-5.7.284/pdf.worker.js"`));
  // and the header's design promise still holds: nothing external is cached
  assert.ok(sw.includes("never runtime-caches documents, APIs, authentication, or external resources"));
});
