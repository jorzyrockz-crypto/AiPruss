/* P115 - more side padding for the Home music pill.

   The Home music pill had tight side padding. The art tile sat close to the
   left edge of the card and the close button sat close to the right edge.
   Both side paddings are now 16px, so the pill has clear space at each end.

   Idempotent, latin1. Rewrites only its own CSS block. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");

const START = "/* P115 - HOME MUSIC PILL SIDE PADDING";
const END = "/* END P115 */";

const block = `${START}
   The art tile and the close button keep clear space from the pill edges. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-card {
  padding-left: 16px !important;
  padding-right: 16px !important;
}
${END}`;

const css = fs.readFileSync(cssFile, "latin1");
const LEGACY = "/* P115 - HOME MUSIC PILL ART LEFT PADDING";
const existing = css.includes(START) ? START : (css.includes(LEGACY) ? LEGACY : null);
let nextCss;
if (existing) {
  const at = css.indexOf(existing);
  const end = css.indexOf(END, at + existing.length);
  if (end < 0) throw new Error("P115 start marker found without end marker");
  nextCss = css.slice(0, at) + block + css.slice(end + END.length);
  if (nextCss === css) {
    console.log("P115 CSS already current: 0 edit(s)");
  } else {
    fs.writeFileSync(cssFile, nextCss, "latin1");
    console.log("P115 CSS rewritten.");
  }
} else {
  nextCss = css.replace(/\s*$/, "\n\n") + block + "\n";
  fs.writeFileSync(cssFile, nextCss, "latin1");
  console.log("P115 CSS appended.");
}
