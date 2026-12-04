const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// Inserted images are stored as blobs in the media store (IndexedDB + OPFS);
// the document HTML keeps <img data-media-id="..."> with a blob: src stamped
// in. Blob URLs die on page refresh, so every rendered note must re-resolve
// its data-media-id elements to fresh object URLs. These pins guard the fix
// for "inserted images don't survive refresh":
//
//   1. hydration must assign src to nodes re-queried AT MUTATION TIME - in
//      Print layout renderDiscretePageContainers() rebuilds #pagesContainer
//      immediately after hydration starts, so a captured element reference
//      can be detached before the awaited URL arrives;
//   2. the rebuilt print pages must trigger a second hydration pass;
//   3. card swaps must not run against detached nodes.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

function fnSlice(startMarker, endMarker) {
  const i = EDITOR.indexOf(startMarker);
  assert.ok(i > 0, `missing: ${startMarker}`);
  const j = EDITOR.indexOf(endMarker, i + startMarker.length);
  assert.ok(j > i, `missing end marker: ${endMarker}`);
  return EDITOR.slice(i, j);
}

test("inserted images are persisted to the media store with a stable id", () => {
  const body = fnSlice("async function insertImageFile(file)", "async function insertVideoFile");
  assert.match(body, /const id = await saveMediaBlob\(file, file\.name, "image"\)/);
  assert.match(body, /const url = await getMediaURL\(id\)/);
  assert.match(body, /insertHTMLAtCaret\(`<img data-media-id="\$\{id\}"/);
});

test("the media store round-trips blobs through IndexedDB", () => {
  const body = fnSlice("async function saveMediaBlob", "async function getMediaURL");
  assert.match(body, /await mediaPut\(record\)/);
  assert.match(body, /blob, \/\/ Retain indexedDB blob as safety baseline/);
  const get = fnSlice("async function getMediaURL", "function blobToDataURL");
  assert.match(get, /const rec = await mediaGet\(id\)/);
  assert.match(get, /URL\.createObjectURL\(rec\.blob\)/);
});

test("hydration assigns src to freshly re-queried live nodes, not captured refs", () => {
  const body = fnSlice("async function hydrateMediaInEditor()", "// src/js/modules/touch/touch-haptics.js");
  // it re-resolves both the element and the URL from the media store
  assert.match(body, /const rec=await mediaGet\(id\)/);
  assert.match(body, /const url=await getMediaURL\(id\)/);
  // the IMG/VIDEO/AUDIO branch re-queries every live node by media id ...
  assert.match(body, /const liveSel='\[data-media-id="'\+\(window\.CSS&&CSS\.escape\?CSS\.escape\(id\):id\)\+'"\]'/);
  assert.match(body, /document\.querySelectorAll\(liveSel\)\.forEach\(node=>\{[\s\S]{0,200}node\.src=url/);
  // ... and must not assign to the possibly-stale captured element any more
  assert.doesNotMatch(body, /if\(url\) el\.src = url;/);
  // card swaps skip detached nodes
  assert.match(body, /if\(!el\.isConnected\)continue;\s*el\.replaceWith\(card\);/);
  // coverage: the writing surface and the print page slots
  assert.match(body, /const roots=\[bodyEl\(\),\.\.\.document\.querySelectorAll\("#pagesContainer \.page-content-slot"\)\]/);
});

test("renderEditor re-hydrates after the print pages are rebuilt", () => {
  assert.match(
    EDITOR,
    /applyPrintConfiguration\(\); renderDiscretePageContainers\(\); hydrateMediaInEditor\(\);/
  );
  // and the first pass still runs for the flow layout, guarded the same way
  assert.match(
    EDITOR,
    /if\(!isPdfLeaf&&!isFoliageLeafActive\)\{hydrateMediaInEditor\(\);normalizeEditorImages\(\)/
  );
});

test("the save path keeps stamped images instead of stripping them", () => {
  // the document-model setter sanitizes with sanitizeForStorage ...
  assert.match(EDITOR, /let next = shouldSanitize && typeof sanitizeForStorage === "function" \? sanitizeForStorage/);
  // ... and sanitizeForStorage only strips selection classes from imgs
  const s = EDITOR.indexOf("function sanitizeForStorage");
  assert.ok(s > 0, "sanitizeForStorage must exist");
  const imgAt = EDITOR.indexOf('querySelectorAll("img")', s);
  const tdAt = EDITOR.indexOf('querySelectorAll("td,th")', s);
  assert.ok(imgAt > s && tdAt > imgAt, "img handling must sit inside sanitizeForStorage");
  const imgPart = EDITOR.slice(imgAt, tdAt);
  assert.ok(imgPart.length < 400, "img handling must be the small class-cleanup block");
  assert.match(imgPart, /classList\.remove\("img-selected", "img-multi-selected"\)/);
  assert.doesNotMatch(imgPart, /removeAttribute\("src"\)|\.remove\(\)/);
  // the XSS layer never treats blob: as unsafe (it only blocks script schemes
  // and data:text/html / data:image/svg+xml)
  const x = EDITOR.indexOf("function paperussXssClean");
  assert.ok(x > 0, "paperussXssClean must exist");
  const srcRule = EDITOR.slice(x, EDITOR.indexOf('name === "href"', x));
  assert.match(srcRule, /\^\(javascript\|vbscript\|livescript\|file\)\\s\*:/);
  assert.doesNotMatch(srcRule, /blob/);
});
