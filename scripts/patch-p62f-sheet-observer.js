/*
 * P62f - measure the sheet when its box changes.
 *
 * openDrawer measured the sheet inside requestAnimationFrame, while its box
 * was still 0 high, so the clearance var was only set on the next resize.
 * A ResizeObserver on the drawer keeps the measurement right when the sheet
 * opens, grows to the expanded size, or the screen turns.
 *
 * Idempotent, latin1, string replacements only.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const file = 'assets/bundle-13.js';
let js = fs.readFileSync(path.join(ROOT, file), 'latin1');

const OLD =
  '  function paperussButterflaiSyncSheetClearance() {\n' +
  '    const body = document.body;\n' +
  '    if (!body) return;\n' +
  '    const drawer = document.getElementById("paperussAiDrawer");\n';

const NEW =
  '  let paperussButterflaiSheetObserver = null;\n' +
  '  function paperussButterflaiWatchSheet(drawer) {\n' +
  '    if (paperussButterflaiSheetObserver || typeof ResizeObserver !== "function" || !drawer) return;\n' +
  '    paperussButterflaiSheetObserver = new ResizeObserver(() => paperussButterflaiSyncSheetClearance());\n' +
  '    paperussButterflaiSheetObserver.observe(drawer);\n' +
  '  }\n\n' +
  '  function paperussButterflaiSyncSheetClearance() {\n' +
  '    const body = document.body;\n' +
  '    if (!body) return;\n' +
  '    const drawer = document.getElementById("paperussAiDrawer");\n' +
  '    paperussButterflaiWatchSheet(drawer);\n';

if (js.includes('function paperussButterflaiWatchSheet(drawer)')) {
  console.log('P62f already present, nothing to do.');
} else {
  const count = js.split(OLD).length - 1;
  if (count !== 1) throw new Error(`P62f: expected 1 sync function head, found ${count}`);
  js = js.replace(OLD, NEW);
  fs.writeFileSync(path.join(ROOT, file), js, 'latin1');
  console.log('P62f bundle-13 patched.');
}
