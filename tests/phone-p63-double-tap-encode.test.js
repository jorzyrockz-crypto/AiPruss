const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P63 - "In-Cell Double Click to Encode" was a mouse-only gesture. A touch
// screen gets the same gesture from a second touch on the same cell.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "utf8");

test("a second touch on a table cell opens the cell editor", () => {
  assert.match(BUNDLE, /P63B - a double touch opens a table cell/);
  const at = BUNDLE.indexOf("function bindPaperussDoubleTapEncode()");
  assert.ok(at > 0, "the double-tap binder is missing");
  const block = BUNDLE.slice(at, at + 1800);
  assert.match(block, /document\.addEventListener\("pointerup"/);
  assert.match(block, /e\.pointerType !== "touch"/);
  assert.match(block, /last\.cell === cell/);
  assert.match(block, /now - last\.time <= 350/);
  assert.match(block, /Math\.hypot\(e\.clientX - last\.x, e\.clientY - last\.y\) <= 24/);
  assert.match(block, /enterCalcuLeafEditMode\(cell, x, y\)/);
  assert.match(block, /startFormulaEdit\(cell\)/);
  // The table's own tap handler runs after this listener and would close the
  // cell again, so the cell opens on the next turn.
  assert.match(block, /setTimeout\(\(\) => \{\s*\n\s*if \(!cell\.isConnected\) return;/);
  // The first tap's handler can run long after the touch, so the gap is
  // measured by the event clock, not by Date.now().
  assert.match(block, /const now = e\.timeStamp \|\| Date\.now\(\);/);
  assert.doesNotMatch(block, /const now = Date\.now\(\);/);
});

test("an open cell and a touch range keep their own behaviour", () => {
  const at = BUNDLE.indexOf("function bindPaperussDoubleTapEncode()");
  const block = BUNDLE.slice(at, at + 1200);
  assert.match(block, /tableState\.touchSelectionMode/);
  assert.match(block, /tableState\.editCell === cell/);
  assert.match(block, /calculeafSurfaceFor\(cell\)/);
});

test("the binder is installed once and the old dead attempt is gone", () => {
  const at = BUNDLE.indexOf("function bindPaperussDoubleTapEncode()");
  const block = BUNDLE.slice(at, at + 400);
  assert.match(block, /window\.__paperussDoubleTapEncode/);
  assert.doesNotMatch(BUNDLE, /P63 - a finger has no double-click/);
  assert.doesNotMatch(BUNDLE, /paperussLastCellTap/);
});
