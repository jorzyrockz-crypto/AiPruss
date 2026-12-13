/* P47A - the user row stays transparent in dark mode.
   [data-theme="dark"] .paperuss-ai-msg.user carries three class weights, so
   its #2d3748 tile beat the later transparent row rule at 0,2,0. The copy and
   edit buttons then sat on a grey block below the bubble. This block repeats
   the dark prefixes, so the row paint is cleared in every theme. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const MARK = "P47A - THE USER ROW SHOWS NO TILE BEHIND ITS ACTIONS";

let css = fs.readFileSync(CSS, "latin1");

if (css.includes(MARK)) {
  console.log("css: already patched");
} else {
  const block = `
/* ========================================================
   ${MARK}
   A dark-theme rule painted the whole user row, so the copy and edit buttons
   sat on a grey tile under the bubble. The dark prefixes outranked the later
   transparent row, so this block repeats them and clears the paint. The
   bubble alone keeps its fill, and the row is a plain column again.
   ======================================================== */
html[data-theme="dark"] .paperuss-ai-msg.user,
body.dark .paperuss-ai-msg.user,
.dark-theme .paperuss-ai-msg.user,
.paperuss-ai-msg.user{
  background:transparent!important;
  border:none!important;
  border-radius:0!important;
  box-shadow:none!important
}
`;
  css = css.trimEnd() + "\n" + block;
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: appended P47A block");
}
