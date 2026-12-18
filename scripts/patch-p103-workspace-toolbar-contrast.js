/* P103 - workspace toolbar contrast and tablet page setup wrap.

   Fixes contrast in the header, Foliage hints and page setup menus across
   all 8 workspace themes, light and dark. On tablet widths the page setup
   bar wraps so no control is hidden.

   Idempotent, latin1. Rewrites only its own block. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "paperuss-docs.css");
const css = fs.readFileSync(file, "latin1");
const START = "/* P103 - WORKSPACE TOOLBAR CONTRAST";
const END = "/* END P103 */";

const block = `${START}
   Header, Foliage and page setup ink stays readable in all 8 workspace
   themes. On tablet widths the page setup bar wraps so no control is hidden. */
html[data-theme] body #appHeader.header .header-actions .header-new-btn,
html[data-theme] body #appHeader.header .header-actions .header-new-btn :is(span, svg, i) {
  color: var(--ed-sheet, var(--paper-bg, var(--surface, #ffffff))) !important;
}

html[data-theme] body #appHeader.header .header-utility-cluster span.notif-badge {
  background: #dc2626 !important;
  color: #ffffff !important;
  opacity: 1 !important;
}

html[data-theme] body #appHeader.header .header-utility-cluster .profile-avatar-btn {
  background: var(--accent) !important;
  color: var(--bg, #ffffff) !important;
}

html[data-theme] body #appHeader.header .header-utility-cluster .profile-avatar-btn > span,
html[data-theme] body .foliage-crop-tab-btn.active,
html[data-theme] body .foliage-freecrop-launch-btn {
  color: var(--bg, #ffffff) !important;
}

html[data-theme] body #appHeader.header .search-wrap .kbd,
html[data-theme] body .foliage-notes-head small,
html[data-theme] body .foliage-empty-tip,
html[data-theme] body .paperuss-print-setup-pop .ribbon-opt small {
  color: var(--fg-secondary, #475569) !important;
}

@media (max-width: 1024px) {
  html[data-theme] body #paperussPrintSetupBar.paperuss-print-setup {
    height: auto !important;
    padding: 5px 7px !important;
  }
  html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-row {
    flex: 1 1 auto !important;
    flex-wrap: wrap !important;
    justify-content: center !important;
    overflow: visible !important;
    row-gap: 2px !important;
  }
  html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn {
    padding: 0 8px !important;
    font-size: 12px !important;
  }
}
${END}`;

const at = css.indexOf(START);
let next;
if (at >= 0) {
  const end = css.indexOf(END, at + START.length);
  if (end < 0) throw new Error("P103 start marker found without end marker");
  next = css.slice(0, at) + block + css.slice(end + END.length);
} else {
  next = css.replace(/\s*$/, "\n\n") + block + "\n";
}
if (next === css) {
  console.log("P103 already current: 0 edit(s)");
} else {
  fs.writeFileSync(file, next, "latin1");
  console.log(at >= 0 ? "P103 rewritten." : "P103 appended.");
}
