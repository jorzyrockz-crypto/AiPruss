/* P91 - tablet toolbar wrap and square avatar.

   On screens 641 px and wider the format bar wraps into rows, so no tool or
   overflow button falls off the right edge. The touch-tablet header avatar
   stays square where the global button floor would stretch it, and the
   641-760 px portrait header keeps its last action on screen.

   Idempotent, latin1. Rewrites the P91 block from its marker up to the next
   block, else appends it. Later blocks are left in place. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(cssFile, "latin1");
const MARK = "/* P91 - TABLET TOOLBAR WRAP AND SQUARE AVATAR";

const block = `/* P91 - TABLET TOOLBAR WRAP AND SQUARE AVATAR
   The format bar wraps into rows on tablet widths so every tool stays on
   screen. The touch-tablet avatar stays square, and the 641-760 px portrait
   header keeps its last action button on screen. */
@media (min-width: 641px) {
  html[data-theme] body #editor #formatBar {
    flex-wrap: wrap !important;
    height: auto !important;
    min-height: 48px !important;
    max-height: none !important;
    overflow: visible !important;
    row-gap: 0 !important;
    padding: 4px 14px !important;
  }
}
@media (min-width: 641px) and (max-width: 1366px), (min-width: 641px) and (pointer: coarse) {
  html[data-theme] body #editor #formatBar .tool-btn {
    height: 40px !important;
    min-height: 40px !important;
    min-width: 36px !important;
  }
}
html[data-theme] body.paperuss-tablet-mode #appHeader .header-utility-cluster .profile-avatar-btn {
  width: 36px !important;
  min-width: 36px !important;
  height: 36px !important;
  min-height: 36px !important;
}
@media (min-width: 641px) and (max-width: 760px) and (orientation: portrait) {
  html[data-theme] body.paperuss-tablet-mode #appHeader #headerDocumentZone {
    min-width: 0 !important;
    flex: 1 1 0 !important;
  }
  html[data-theme] body.paperuss-tablet-mode #appHeader .header-actions {
    max-width: none !important;
    flex: 0 0 auto !important;
    overflow: visible !important;
  }
}`;

const prev = css.indexOf(MARK);
if (prev >= 0) {
  const next = css.indexOf("\n/* ", prev + MARK.length);
  const before = css.slice(0, prev).replace(/\s*$/, "");
  const after = next >= 0 ? css.slice(next).replace(/^\s+/, "").replace(/\s*$/, "\n") : "\n";
  css = before + "\n\n" + block + "\n\n" + after;
} else {
  css = css.replace(/\s*$/, "\n\n") + block + "\n";
}
fs.writeFileSync(cssFile, css, "latin1");
console.log("P91 applied: tablet toolbar wrap and square avatar");
