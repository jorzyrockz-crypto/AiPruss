/*
 * P63 - a double touch opens a table cell for typing.
 *
 * "In-Cell Double Click to Encode" is a mouse gesture: the cell editor opens
 * from a dblclick event. A finger never gets that event, so a cell cannot be
 * opened for typing on a touch screen.
 *
 * The gesture lives on a document listener, beside the cell editor, and calls
 * the cell editor directly:
 *   - a second touch on the same cell, within 350ms and 24px, opens it;
 *   - the gap is timed with e.timeStamp, because the first tap's handler can
 *     take most of a second on a busy note;
 *   - the cell opens on the next turn, because the table's own tap handler runs
 *     after this listener and would close the cell again;
 *   - a touch range keeps its taps, and an open cell is left alone.
 *
 * Idempotent, latin1, string replacements only.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const file = 'assets/bundle-10.js';
let js = fs.readFileSync(path.join(ROOT, file), 'latin1');

if (js.includes('bindPaperussDoubleTapEncode')) {
  console.log('P63 already present, nothing to do.');
  process.exit(0);
}

// An early attempt hung the tap memory on the table binder, which does not see
// the gesture on the phone layout. Drop it if it is still there.
if (js.includes('      // P63 - a finger has no double-click')) {
  const start = js.indexOf('      // P63 - a finger has no double-click');
  const end = js.indexOf('      touchGesture = null;', start);
  if (start < 0 || end < start) throw new Error('P63: old tap block not found');
  js = js.slice(0, start) + js.slice(end);
  js = js.replace('    let paperussLastCellTap = null;\n', '');
  console.log('P63 removed the first attempt.');
}

const anchor = '  function exitCalcuLeafEditMode(focusEditor = true) {';
const count = js.split(anchor).length - 1;
if (count !== 1) throw new Error(`P63: expected 1 exit function, found ${count}`);

const BLOCK =
  '  /* P63B - a double touch opens a table cell for typing. A finger has no\n' +
  '     dblclick, so the second touch on the same cell calls the cell editor\n' +
  '     directly. A touch range keeps its taps, and an open cell is left alone. */\n' +
  '  (function bindPaperussDoubleTapEncode() {\n' +
  '    if (window.__paperussDoubleTapEncode) return;\n' +
  '    window.__paperussDoubleTapEncode = true;\n' +
  '    let last = null;\n' +
  '    document.addEventListener("pointerup", (e) => {\n' +
  '      if (e.pointerType !== "touch") return;\n' +
  '      const cell = e.target.closest?.("td,th");\n' +
  '      if (!cell || !cell.closest("table") || !calculeafSurfaceFor(cell)) { last = null; return; }\n' +
  '      if (tableState.touchSelectionMode || tableState.editCell === cell) { last = null; return; }\n' +
  '      // The first tap\'s handler can take long enough to swallow the gap, so\n' +
  '      // time the gesture by when each touch happened, not when it was handled.\n' +
  '      const now = e.timeStamp || Date.now();\n' +
  '      if (last && last.cell === cell && now - last.time <= 350\n' +
  '          && Math.hypot(e.clientX - last.x, e.clientY - last.y) <= 24) {\n' +
  '        last = null;\n' +
  '        const x = e.clientX, y = e.clientY;\n' +
  '        // The table\'s own tap handler runs after this listener and would\n' +
  '        // close the cell again, so open it on the next turn.\n' +
  '        setTimeout(() => {\n' +
  '          if (!cell.isConnected) return;\n' +
  '          if (cell.hasAttribute("data-formula-tokens")) startFormulaEdit(cell);\n' +
  '          else enterCalcuLeafEditMode(cell, x, y);\n' +
  '        }, 0);\n' +
  '        return;\n' +
  '      }\n' +
  '      last = { cell, time: now, x: e.clientX, y: e.clientY };\n' +
  '    }, true);\n' +
  '  })();\n\n';

js = js.replace(anchor, BLOCK + anchor);
fs.writeFileSync(path.join(ROOT, file), js, 'latin1');
console.log('P63 patched.');
