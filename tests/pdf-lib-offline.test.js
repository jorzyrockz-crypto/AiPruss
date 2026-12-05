const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// Offline PDF form write-back (vendored pdf-lib).
//
// pdf-lib powers Herbarium form filling, signatures and annotation
// flattening. Like pdf.js before it, it was loaded from jsDelivr at runtime
// while the shell worker never caches external resources. This suite pins
// the vendored copy, the local-first loader with its onerror CDN fallback,
// and the shell precache entry.

const root = path.join(__dirname, "..");
const VENDOR = "assets/vendor/pdflib-1.17.1";
const b10 = fs.readFileSync(path.join(root, "assets", "bundle-10.js"), "latin1");
const sw = fs.readFileSync(path.join(root, "paperuss-sw.js"), "utf8");

test("the vendored pdf-lib is present, sized and licensed", () => {
  const lib = fs.statSync(path.join(root, VENDOR, "pdf-lib.min.js"));
  const lic = fs.readFileSync(path.join(root, VENDOR, "LICENSE.md"), "utf8");
  assert.ok(lib.size > 400000, "pdf-lib.min.js looks truncated: " + lib.size);
  assert.match(lic, /MIT License/);
  const src = fs.readFileSync(path.join(root, VENDOR, "pdf-lib.min.js"), "utf8");
  assert.ok(src.includes("PDFLib"), "the UMD build must expose PDFLib");
});

test("ensurePdfLibRuntime loads the vendored pdf-lib before the CDN", () => {
  assert.ok(b10.includes(`var PDFLIB_LOCAL="${VENDOR}/pdf-lib.min.js";`));
  const start = b10.indexOf("async function ensurePdfLibRuntime()");
  assert.ok(start > 0);
  const end = b10.indexOf("function pdfSmartCurrent()", start);
  assert.ok(end > start);
  const body = b10.slice(start, end);
  assert.ok(body.indexOf("PDFLIB_LOCAL") < body.indexOf("PDFLIB_CDN"), "local must win the race");
  assert.ok(body.includes("fb.src=PDFLIB_CDN"), "the CDN fallback must stay");
  assert.ok(b10.includes("https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js"),
    "the pinned CDN fallback URL must stay");
  // dead script elements are removed so a retry starts clean
  assert.ok(body.includes("sc.remove()"));
  assert.ok(body.includes("fb.remove()"));
  // the existing-script reuse branch must survive untouched
  assert.ok(body.includes('document.querySelector(\'script[data-paperuss-pdf-lib]\')'));
});

test("the app shell precaches the vendored pdf-lib", () => {
  assert.ok(sw.includes(`"./assets/vendor/pdflib-1.17.1/pdf-lib.min.js"`));
});

test("the vendor README documents pdf-lib and its upgrade path", () => {
  const readme = fs.readFileSync(path.join(root, "assets", "vendor", "README.md"), "utf8");
  assert.match(readme, /pdflib-1\.17\.1/);
  assert.match(readme, /MIT/);
  assert.match(readme, /ensurePdfLibRuntime/);
});
