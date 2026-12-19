/* P105 - living canvas behind the desk and page sheet.

   The living canvas particles sit on the editor desk, behind the page sheets
   and UI chrome. The desk layers go clear so the editor background carries the
   desk colour behind the particles. Views without the document desk hide the
   canvas. The canvas moves from body into #editor so it stays inside the
   editor stacking context.

   Idempotent, latin1. Rewrites only its own CSS block and one JS line,
   preserving line endings. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");

const START = "/* P105 - LIVING CANVAS BEHIND THE DESK";
const END = "/* END P105 */";

const SURFACES = "#app #editor :is(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer)";

const block = `${START}
   The living canvas particles sit on the editor desk, behind the page sheets
   and UI chrome. The desk layers go clear so the editor keeps the desk colour
   behind the particles. Views without the document desk hide the canvas. */
#editor #zenLivingCanvas {
  position: fixed !important;
  inset: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  z-index: -1 !important;
  pointer-events: none !important;
}
html[data-workspace-canvas-theme="themed"][data-theme="dark"] ${SURFACES},
html[data-workspace-canvas-theme="themed"] body[data-workspace-theme] ${SURFACES},
html[data-workspace-canvas-theme] body.paperuss-zen-mode[data-zen-theme] ${SURFACES},
${SURFACES} {
  background: transparent !important;
}
#editor :is(.print-page-card, .page-sheet, .page-print-wrapper, .paperuss-print-sheet, #noteBody, #printRuler) {
  z-index: 1 !important;
}
#editor:not(:has(.editor-content.show)) #zenLivingCanvas,
#editor:is(.foliage-mode, .pdf-smart-mode) #zenLivingCanvas,
#editor[data-canopy-web-mode="web"] #zenLivingCanvas {
  display: none !important;
}
${END}`;

let css = fs.readFileSync(cssFile, "latin1");
const at = css.indexOf(START);
let next;
if (at >= 0) {
  const end = css.indexOf(END, at + START.length);
  if (end < 0) throw new Error("P105 start marker found without end marker");
  next = css.slice(0, at) + block + css.slice(end + END.length);
} else {
  next = css.replace(/\s*$/, "\n\n") + block + "\n";
}
if (next === css) {
  console.log("P105 CSS already current: 0 edit(s)");
} else {
  fs.writeFileSync(cssFile, next, "latin1");
  console.log(at >= 0 ? "P105 CSS rewritten." : "P105 CSS appended.");
}

const js = fs.readFileSync(jsFile, "latin1");
const oldJs = 'this.canvas = document.getElementById("zenLivingCanvas"); if (this.canvas && this.canvas.parentElement !== document.body) document.body.appendChild(this.canvas);';
const newJs = 'this.canvas = document.getElementById("zenLivingCanvas"); const zenHost = document.getElementById("editor") || document.body; if (this.canvas && this.canvas.parentElement !== zenHost) zenHost.appendChild(this.canvas);';
if (js.includes(newJs)) {
  console.log("P105 JS already current: 0 edit(s)");
} else if (js.split(oldJs).length === 2) {
  fs.writeFileSync(jsFile, js.replace(oldJs, newJs), "latin1");
  console.log("P105 JS rewritten.");
} else {
  throw new Error("P105 expected one living canvas host line in bundle-10.js");
}
