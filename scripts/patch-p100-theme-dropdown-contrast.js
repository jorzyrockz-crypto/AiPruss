/* P100 - readable accent ink for open toolbar triggers.

   Light palettes with mid-tone accents (Cyberpunk, Hearth, Abyss, Papyrus,
   Redwood, Washi, Forest) put the raw accent on the 12% accent tint. The text
   then drops just below 4.5:1. Dark palettes do the same with white text on
   the tint in the text-effects controls.

   --tb-accent-ink mixes the accent with the theme ink: darker on light
   themes, lighter on dark themes. It keeps the accent hue and lifts every
   open trigger and active row above 4.5:1. P94, P95 and P99 use this token
   in their own control rules. Idempotent; writes one CSS block only. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
const start = "/* P100 - TOOLBAR DROPDOWN CONTRAST IN EVERY THEME */";
const end = "/* END P100 */";

const block = `${start}
html[data-theme] body {
  --tb-accent-ink: color-mix(in srgb, var(--accent, #517153) 72%, var(--fg, #0f172a));
}

  /* Open and active toolbar triggers keep the accent hue with readable ink. */
html[data-theme] body #editor #formatBar .tool-btn.active,
html[data-theme] body #editor #formatBar .tool-btn[aria-expanded="true"],
html[data-theme] body #editor #formatBar .tool-btn.active:focus-visible,
html[data-theme] body #editor #formatBar .tool-btn[aria-expanded="true"]:focus-visible,
html[data-theme] body #editor #formatBar #paraStyleBtn.active,
html[data-theme] body #editor #formatBar #fontStyleBtn.active,
html[data-theme] body #editor #formatBar #paraStyleBtn[aria-expanded="true"],
html[data-theme] body #editor #formatBar #fontStyleBtn[aria-expanded="true"],
html[data-theme] body #editor #formatBar #insertMenuBtn.active,
html[data-theme] body #editor #formatBar #insertMenuBtn[aria-expanded="true"] {
  color: var(--tb-accent-ink) !important;
}
${end}`;

let css = fs.readFileSync(cssFile, "latin1");
const re = /\/\* P100 - TOOLBAR DROPDOWN CONTRAST IN EVERY THEME \*\/[\s\S]*?\/\* END P100 \*\//;
if (re.test(css)) css = css.replace(re, block);
else css = css.replace(/\s*$/, "\n\n") + block + "\n";
fs.writeFileSync(cssFile, css, "latin1");
console.log("P100 CSS block written");
