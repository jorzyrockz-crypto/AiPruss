/* P48 - shared shape tokens for the ButterflAI drawer.
   The workspace home uses one card language: a 16px radius, a hairline line,
   a soft shadow, a caps eyebrow, and a tinted icon tile. ButterflAI will take
   the same shapes in small steps. Step one declares the tokens only, so this
   patch must not change any pixel. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const MARK = "P48 - ONE SHAPE LANGUAGE FOR THE BUTTERFLAI DRAWER";

let css = fs.readFileSync(CSS, "latin1");

if (css.includes(MARK)) {
  console.log("css: already patched");
} else {
  const block = `
/* ========================================================
   ${MARK}
   The home draw a card with a 16px radius, a hairline line, a soft shadow, a
   caps eyebrow and a tinted icon tile. These tokens name those shapes for the
   drawer, so each later step only has to use them. Nothing reads them yet, so
   this block changes no pixel.
   ======================================================== */
#paperussAiDrawer{
  --bf-card-radius:16px;
  --bf-card-line:color-mix(in srgb,var(--border,#e2e8f0) 70%,transparent);
  --bf-card-shadow:0 1px 2px rgba(15,23,42,.04);
  --bf-card-pad:14px;
  --bf-eyebrow-size:10px;
  --bf-eyebrow-track:.14em;
  --bf-eyebrow-weight:750;
  --bf-tile-size:32px;
  --bf-tile-radius:9px;
  --bf-gap:8px
}
html[data-theme="dark"] #paperussAiDrawer,
body.dark #paperussAiDrawer,
.dark-theme #paperussAiDrawer{
  --bf-card-line:color-mix(in srgb,var(--fg,#f0f4f1) 14%,transparent);
  --bf-card-shadow:0 2px 10px rgba(0,0,0,.28)
}
`;
  css = css.trimEnd() + "\n" + block;
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: appended P48 token block");
}
