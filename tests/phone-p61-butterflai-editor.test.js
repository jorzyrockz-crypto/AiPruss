const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P61 - ButterflAI actions that missed the phone editor. The app ships as a
// browser bundle, so the phone contract is asserted on the source it runs.

const ROOT = path.join(__dirname, "..");
const BUNDLE10 = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "utf8");
const BUNDLE13 = fs.readFileSync(path.join(ROOT, "assets", "bundle-13.js"), "utf8");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");

function slice(source, startText, length = 2600) {
  const at = source.indexOf(startText);
  assert.ok(at >= 0, "missing " + startText);
  return source.slice(at, at + length);
}

test("a reply insert asks the live surface, not the saved layout", () => {
  const fn = slice(BUNDLE10, "function paperussAiInsertResponseHtml(html)");
  assert.match(fn, /isPaginatedPrintActive\(\)/);
  assert.doesNotMatch(fn, /getEditorLayout\(\) === "print"/);
  // A phone in Mobile View has no page slots, so #noteBody must be the fallback.
  assert.match(fn, /const roots = printRoots\.length \? printRoots : \[flowRoot\]\.filter\(Boolean\)/);
});

test("the insert still refuses when no surface exists", () => {
  const fn = slice(BUNDLE10, "function paperussAiInsertResponseHtml(html)");
  assert.match(fn, /if \(!roots\.length\) return \{ ok: false, message: "No active document is available\." \}/);
});

test("a phone keeps the AI sheet open after an insert and scrolls the change above it", () => {
  const helper = slice(BUNDLE10, "function paperussPhoneRevealAiInsert(");
  assert.match(helper, /window\.innerWidth <= 640/);
  // P62 - the sheet stays open; the desk keeps room below the last line.
  assert.doesNotMatch(helper, /closeDrawer/);
  assert.match(helper, /sheetTop/);
  // A smooth scroll did nothing on the phone layout, so the reveal sets the
  // position directly.
  assert.match(helper, /scroller\.scrollTop = next;/);
  assert.doesNotMatch(helper, /behavior: "smooth"/);
  // A note can end with empty paragraphs, so the reveal must pick the last
  // block that has content.
  assert.match(helper, /paperussLastContentBlock\(root\)/);
  const picker = slice(BUNDLE10, "function paperussLastContentBlock(");
  assert.match(picker, /el\.textContent \|\| ""\)\.trim\(\)/);
  const fn = slice(BUNDLE10, "function paperussAiInsertResponseHtml(html)");
  assert.match(fn, /paperussPhoneRevealAiInsert\(root\)/);
});

test("an applied reply keeps the phone sheet open and shows the change", () => {
  const helper = slice(BUNDLE13, "function paperussButterflaiPhoneRevealAfterApply(");
  assert.match(helper, /window\.innerWidth <= 640/);
  assert.doesNotMatch(helper, /closeDrawer/);
  // A replace changes the selection, so the pending edit is the target first.
  assert.match(helper, /\[data-ai-pending-id\]/);
  assert.match(helper, /paperussButterflaiLastContentBlock\(document\.getElementById\("noteBody"\)\)/);
  assert.match(helper, /paperussButterflaiRevealAboveSheet\(staged\)/);
  const reveal = slice(BUNDLE13, "function paperussButterflaiRevealAboveSheet(");
  assert.match(reveal, /sheetTop/);
  assert.match(reveal, /scroller\.scrollTop = next;/);
  assert.doesNotMatch(reveal, /behavior: "smooth"/);
  const insert = slice(BUNDLE13, "function applyInsert(result)");
  assert.match(insert, /if \(inserted && inserted\.ok\) paperussButterflaiPhoneRevealAfterApply\(\);/);
  assert.match(BUNDLE13, /notify\("PapeRuss AI change applied"\);paperussButterflaiPhoneRevealAfterApply\(\);/);
});

test("the phone note keeps scroll room below it while the sheet is open", () => {
  assert.match(CSS, /P62 - THE AI SHEET LEAVES ROOM TO READ/);
  const at = CSS.indexOf("body.paperuss-ai-open #editor #noteBody");
  assert.ok(at >= 0, "missing the P62 noteBody rule");
  const block = CSS.slice(at, at + 300);
  assert.match(block, /var\(--paperuss-ai-sheet-clearance/);
  // Padding on the desk left a content box of zero and broke the scroll, so
  // the slack is a margin on the note: it grows the scroll content instead.
  assert.match(block, /margin-bottom:[^;]*!important/);
  assert.doesNotMatch(block, /padding-bottom:calc\(var\(--paperuss-ai-sheet-clearance/);
  // The rule must outrank the note padding rules that carry !important.
  assert.match(CSS, /body\.paperuss-ai-open #editor #noteBody\{/);
});

test("the sheet clearance is measured from the open drawer", () => {
  const sync = slice(BUNDLE13, "function paperussButterflaiSyncSheetClearance(");
  assert.match(sync, /--paperuss-ai-sheet-clearance/);
  assert.match(sync, /getBoundingClientRect\(\)/);
  assert.match(sync, /removeProperty\("--paperuss-ai-sheet-clearance"\)/);
  // The measurement must follow the sheet as it opens, closes and resizes.
  assert.match(BUNDLE13, /paperussButterflaiSyncSheetClearance\(\);/);
  assert.match(BUNDLE13, /addEventListener\("resize", \(\) => paperussButterflaiSyncSheetClearance\(\)\)/);
  // The sheet has no height in the open frame, so an observer measures it
  // when its box appears or expands.
  assert.match(sync, /paperussButterflaiWatchSheet\(drawer\)/);
  assert.match(BUNDLE13, /new ResizeObserver\(\(\) => paperussButterflaiSyncSheetClearance\(\)\)/);
});

test("a reply saved as a note closes the phone sheet", () => {
  const adapter = slice(BUNDLE10, "createResponseNote: (title, html) => {");
  assert.match(adapter, /const createdNote = createNote\(/);
  assert.match(adapter, /if \(createdNote && window\.innerWidth <= 640\)/);
  assert.match(adapter, /window\.closeDrawer/);
  assert.match(adapter, /return createdNote;/);
  // A wide screen keeps its drawer open.
  assert.match(adapter, /window\.innerWidth <= 640/);
  assert.doesNotMatch(adapter, /if \(window\.innerWidth > 640\) \{\s*try \{ if \(typeof window\.closeDrawer/);
});
