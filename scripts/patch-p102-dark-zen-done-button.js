/* P102 - Clear Done button in Zen Controls on dark themes.

   The generic .btn fill on dark Zen themes sits close to the modal surface.
   Give the Done button a full accent border, a soft accent fill and the theme
   foreground ink so it is easy to see before it takes focus.

   Idempotent, latin1. Rewrites only its own block at the end of the sheet. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(file, "latin1");
const START = "/* P102 - DARK ZEN DONE BUTTON";
const END = "/* END P102 */";

const selectors = [
  'html[data-theme="dark"] body #paperussZenControlsOverlay .paperuss-page-setup-modal .btn[data-close]',
  'html[data-theme="dark"] body[data-workspace-theme] #paperussZenControlsOverlay .paperuss-page-setup-modal .btn[data-close]',
  'html[data-theme="dark"] body.paperuss-zen-mode[data-zen-theme] #paperussZenControlsOverlay .paperuss-page-setup-modal .btn[data-close]',
].join(",\n");

const hoverSelectors = [
  'html[data-theme="dark"] body #paperussZenControlsOverlay .paperuss-page-setup-modal .btn[data-close]:hover',
  'html[data-theme="dark"] body[data-workspace-theme] #paperussZenControlsOverlay .paperuss-page-setup-modal .btn[data-close]:hover',
  'html[data-theme="dark"] body.paperuss-zen-mode[data-zen-theme] #paperussZenControlsOverlay .paperuss-page-setup-modal .btn[data-close]:hover',
].join(",\n");

const block = `${START}
   The Zen Controls Done button stays clear against every dark Zen modal. */
${selectors} {
  background: color-mix(in srgb, var(--accent) 16%, var(--overlay, var(--card))) !important;
  border: 1px solid var(--accent) !important;
  color: var(--fg) !important;
  font-weight: 600 !important;
}

${hoverSelectors} {
  background: color-mix(in srgb, var(--accent) 26%, var(--overlay, var(--card))) !important;
  border-color: var(--accent-emphasis) !important;
  color: var(--fg) !important;
}
${END}`;

const at = css.indexOf(START);
if (at >= 0) {
  const end = css.indexOf(END, at + START.length);
  if (end < 0) throw new Error("P102 start marker found without end marker");
  const next = css.slice(0, at) + block + css.slice(end + END.length);
  if (next === css) {
    console.log("P102 already current: 0 edit(s)");
    process.exit(0);
  }
  fs.writeFileSync(file, next, "latin1");
  console.log("P102 rewritten.");
  process.exit(0);
}

if (!css.endsWith("\n")) css += "\n";
if (!css.endsWith("\n\n")) css += "\n";
fs.writeFileSync(file, css + block + "\n", "latin1");
console.log("P102 appended.");
