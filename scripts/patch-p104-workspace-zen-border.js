/* P104 - workspace Zen border in dark themes.

   Dark workspace and Zen themes use the theme border token and a dark page
   shadow instead of the legacy fixed dark green border.

   Idempotent, latin1. Rewrites only its own block. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "paperuss-docs.css");
const css = fs.readFileSync(file, "latin1");
const START = "/* P104 - WORKSPACE ZEN BORDER";
const END = "/* END P104 */";

const block = `${START}
   Dark workspace and Zen themes use the theme border and a dark page shadow
   instead of the legacy fixed dark green border. */
html[data-workspace-canvas-theme="themed"][data-theme="dark"] body:is([data-workspace-theme], .paperuss-zen-mode[data-zen-theme]) :is(#noteBody, .note-editor, .print-page-card, .page-content-slot, .page-sheet, .canopy-canvas-card, .canopy-page-card, .cw-viewport-shell) {
  --border: var(--zen-hud-border) !important;
  border-color: var(--zen-hud-border) !important;
}

html[data-theme="dark"] body:is([data-workspace-theme], .paperuss-zen-mode[data-zen-theme]) #editor .pages-container .print-page-card {
  outline-color: var(--zen-hud-border) !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .28), 0 18px 44px rgba(0, 0, 0, .38) !important;
}
${END}`;

const at = css.indexOf(START);
let next;
if (at >= 0) {
  const end = css.indexOf(END, at + START.length);
  if (end < 0) throw new Error("P104 start marker found without end marker");
  next = css.slice(0, at) + block + css.slice(end + END.length);
} else {
  next = css.replace(/\s*$/, "\n\n") + block + "\n";
}
if (next === css) {
  console.log("P104 already current: 0 edit(s)");
} else {
  fs.writeFileSync(file, next, "latin1");
  console.log(at >= 0 ? "P104 rewritten." : "P104 appended.");
}
