/* P111 - Zen Controls modal opens next to its entry button.

   The Zen Controls card used to open in the top-right corner, far from the
   footer Zen button (#footerZenBtn) that opens it. The card now sits directly
   above that button: JS reads the button rect and sets --zen-anchor-* values
   on the overlay, and CSS uses them on desktop widths. Phone widths keep the
   full-width sheet. Fallback values keep the old top-right placement when the
   button rect is not available.

   Idempotent, latin1. Rewrites only its own CSS block and one JS insert,
   preserving line endings. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");

const START = "/* P111 - ZEN CONTROLS MODAL NEXT TO ITS ENTRY BUTTON";
const END = "/* END P111 */";

const block = `${START}
   The Zen Controls card opens above the footer Zen button that opened it.
   JS sets the --zen-anchor-* values from the button rect. The fallbacks keep
   the old top-right placement. Phone widths keep the full-width sheet. */
@media (min-width: 641px) {
  #paperussZenControlsOverlay {
    align-items: var(--zen-anchor-align, flex-start) !important;
    padding: var(--zen-anchor-top, 98px) var(--zen-anchor-right, 20px) var(--zen-anchor-bottom, 16px) var(--zen-anchor-left, 20px) !important;
  }
  #paperussZenControlsOverlay .paperuss-page-setup-modal {
    max-height: calc(100vh - var(--zen-anchor-top, 98px) - var(--zen-anchor-bottom, 16px)) !important;
    overflow-y: auto !important;
  }
}
${END}`;

let css = fs.readFileSync(cssFile, "latin1");
let nextCss;
if (css.includes(START)) {
  const at = css.indexOf(START);
  const end = css.indexOf(END, at + START.length);
  if (end < 0) throw new Error("P111 start marker found without end marker");
  nextCss = css.slice(0, at) + block + css.slice(end + END.length);
  if (nextCss === css) {
    console.log("P111 CSS already current: 0 edit(s)");
  } else {
    fs.writeFileSync(cssFile, nextCss, "latin1");
    console.log("P111 CSS rewritten.");
  }
} else {
  nextCss = css.replace(/\s*$/, "\n\n") + block + "\n";
  fs.writeFileSync(cssFile, nextCss, "latin1");
  console.log("P111 CSS appended.");
}

const js = fs.readFileSync(jsFile, "latin1");
if (js.includes("// P111 - anchor Zen Controls modal")) {
  console.log("P111 JS already current: 0 edit(s)");
} else {
  const oldLine =
    '        root.querySelector("#paperussZenControlsOverlay")?.addEventListener("click", (ev) => { if (ev.target.id === "paperussZenControlsOverlay") close(); });\n';
  const count = js.split(oldLine).length - 1;
  if (count !== 1) throw new Error("P111 expected one Zen overlay listener line, got " + count);
  const insert = [
    "        // P111 - anchor Zen Controls modal to the footer Zen button that opened it.",
    "        const anchorZenOverlay = () => {",
    '          const overlay = root.querySelector("#paperussZenControlsOverlay");',
    '          const trigger = document.getElementById("footerZenBtn");',
    "          if (!overlay || !trigger || window.innerWidth <= 640) return;",
    "          const r = trigger.getBoundingClientRect();",
    "          if (r.width < 1 || r.height < 1) return;",
    '          overlay.style.setProperty("--zen-anchor-align", "flex-end");',
    '          overlay.style.setProperty("--zen-anchor-top", "16px");',
    '          overlay.style.setProperty("--zen-anchor-right", Math.max(8, Math.round(window.innerWidth - r.right)) + "px");',
    '          overlay.style.setProperty("--zen-anchor-bottom", Math.max(8, Math.round(window.innerHeight - r.top + 8)) + "px");',
    "        };",
    "        anchorZenOverlay();",
    "        if (!window._paperussZenAnchorWired) {",
    "          window._paperussZenAnchorWired = true;",
    '          window.addEventListener("resize", () => {',
    '            if (document.getElementById("paperussZenControlsOverlay")) anchorZenOverlay();',
    "          });",
    "        }",
    ""
  ].join("\n");
  const nextJs = js.replace(oldLine, oldLine + insert);
  fs.writeFileSync(jsFile, nextJs, "latin1");
  console.log("P111 rewritten: Zen Controls modal anchors to the entry button.");
}
