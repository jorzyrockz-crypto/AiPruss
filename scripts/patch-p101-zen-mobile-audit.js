/* P101 - Zen phone and tablet audit fixes.

   - Phone Zen HUD wraps into two centered rows so every control stays on screen.
   - The Zen Controls subtitle keeps full opacity and readable secondary ink.
   - Dashboard quick-action icons use the stronger theme accent ink.

   Idempotent, latin1. Rewrites only its own block at the end of the sheet. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(file, "latin1");
const START = "/* P101 - ZEN PHONE AND TABLET AUDIT";
const END = "/* END P101 */";

const block = `${START}
   The Zen HUD fits every phone width and the Zen Controls and Home accents
   keep readable contrast in all 8 Zen themes, light and dark. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard :is(.ap-dash-action-icon, .ap-dash-note-icon, .ap-dash-music-art) {
  color: var(--accent-emphasis, var(--dash-accent)) !important;
}

html[data-theme] body #paperussZenControlsOverlay .paperuss-page-setup-modal h3 + p {
  color: var(--fg-secondary, #475569) !important;
  opacity: 1 !important;
}

@media (max-width: 720px) {
  body.paperuss-zen-mode .zen-floating-hud,
  body.paperuss-zen-mode #zenFloatingHud {
    left: 8px !important;
    right: 8px !important;
    max-width: none !important;
    height: auto !important;
    min-height: 38px !important;
    flex-wrap: wrap !important;
    justify-content: center !important;
    gap: 4px 6px !important;
    padding: 6px 8px !important;
    border-radius: 20px !important;
  }
  body.paperuss-zen-mode .zen-floating-hud > * {
    flex-shrink: 0 !important;
  }
  body.paperuss-zen-mode .zen-floating-hud > .zen-hud-divider {
    display: none !important;
  }
  body.paperuss-zen-mode .zen-floating-hud .zen-hud-title {
    max-width: 96px !important;
  }
}
${END}`;

const at = css.indexOf(START);
if (at >= 0) {
  const end = css.indexOf(END, at + START.length);
  if (end < 0) throw new Error("P101 start marker found without end marker");
  const next = css.slice(0, at) + block + css.slice(end + END.length);
  if (next === css) {
    console.log("P101 already current: 0 edit(s)");
    process.exit(0);
  }
  fs.writeFileSync(file, next, "latin1");
  console.log("P101 rewritten.");
  process.exit(0);
}

if (!css.endsWith("\n")) css += "\n";
if (!css.endsWith("\n\n")) css += "\n";
fs.writeFileSync(file, css + block + "\n", "latin1");
console.log("P101 appended.");
