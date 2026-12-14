/*
 * P62g - measure the sheet before the context work, not after it.
 *
 * The P62 sync sat at the end of openDrawer's requestAnimationFrame, after
 * captureContext and the chevron work, and the var never got set. Live
 * measurement showed the drawer 422px tall from the first frame, so the
 * measurement was fine and the call was skipped. It now runs right after the
 * body class, before the code that can throw.
 *
 * Idempotent, latin1, string replacements only.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const file = 'assets/bundle-13.js';
let js = fs.readFileSync(path.join(ROOT, file), 'latin1');

const OLD_RAF =
  '      if (window.innerWidth > 640) d.querySelector("#paperussAiPrompt")?.focus();\n' +
  '      paperussButterflaiSyncSheetClearance();\n' +
  '    });\n';
const NEW_RAF =
  '      if (window.innerWidth > 640) d.querySelector("#paperussAiPrompt")?.focus();\n' +
  '    });\n';

const OLD_OPEN =
  '    document.body.classList.add("paperuss-ai-open");\n' +
  '    d._butterflaiSplitLayout?.sync();\n';
const NEW_OPEN =
  '    document.body.classList.add("paperuss-ai-open");\n' +
  '    paperussButterflaiSyncSheetClearance();\n' +
  '    d._butterflaiSplitLayout?.sync();\n';

if (js.includes(NEW_OPEN)) {
  console.log('P62g already present, nothing to do.');
} else {
  const a = js.split(OLD_RAF).length - 1;
  const b = js.split(OLD_OPEN).length - 1;
  if (a !== 1 || b !== 1) throw new Error(`P62g: expected 1 each, found ${a} and ${b}`);
  js = js.replace(OLD_RAF, NEW_RAF).replace(OLD_OPEN, NEW_OPEN);
  fs.writeFileSync(path.join(ROOT, file), js, 'latin1');
  console.log('P62g bundle-13 patched.');
}
