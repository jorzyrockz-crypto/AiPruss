/* P49 - the welcome block takes the home card shape.
   The empty state was a loose stack on the messages sheet. It now reads as one
   card: a caps eyebrow, a soft tinted circle behind the mascot, a 15px line and
   one quiet sentence. Shapes come from the P48 tokens. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const MARK = "P49 - THE WELCOME BLOCK BECOMES A HOME CARD";

let css = fs.readFileSync(CSS, "latin1");

if (css.includes(MARK)) {
  console.log("css: already patched");
} else {
  const block = `
/* ========================================================
   ${MARK}
   The home greets you with an eyebrow, a short line and a calm card. The
   ButterflAI welcome block now does the same: one card, a caps eyebrow, a soft
   circle behind the mascot, and a single quiet sentence. The card takes its
   shapes from the P48 tokens.
   ======================================================== */
#paperussAiDrawer .paperuss-ai-empty,
.paperuss-ai-empty{
  max-width:min(100%,320px)!important;
  padding:18px 16px!important;
  gap:6px!important;
  border:1px solid var(--bf-card-line,color-mix(in srgb,var(--border,#e2e8f0) 70%,transparent))!important;
  border-radius:var(--bf-card-radius,16px)!important;
  background:color-mix(in srgb,#ffffff 4%,transparent)!important;
  box-shadow:var(--bf-card-shadow,0 1px 2px rgba(15,23,42,.04))!important
}
/* The caps eyebrow, above the mascot, as on the home. */
#paperussAiDrawer .paperuss-ai-empty::before,
.paperuss-ai-empty::before{
  content:"A CALM PLACE TO THINK";
  display:block;
  margin-bottom:2px;
  color:color-mix(in srgb,var(--fg,#1e293b) 52%,transparent);
  font-size:var(--bf-eyebrow-size,10px);
  font-weight:var(--bf-eyebrow-weight,750);
  letter-spacing:var(--bf-eyebrow-track,.14em);
  line-height:1.2;
  text-transform:uppercase
}
/* A soft tinted circle behind the mascot, like the home art. */
#paperussAiDrawer .paperuss-ai-empty-mascot,
.paperuss-ai-empty-mascot{
  width:64px!important;
  height:64px!important;
  margin-bottom:6px!important;
  border-radius:50%!important;
  background:radial-gradient(circle at 50% 38%,color-mix(in srgb,#7c5ce6 22%,transparent),color-mix(in srgb,#7c5ce6 8%,transparent) 68%,transparent 72%)!important;
  box-shadow:inset 0 0 0 1px color-mix(in srgb,#7c5ce6 16%,transparent)!important
}
#paperussAiDrawer .paperuss-ai-empty-mascot svg,
.paperuss-ai-empty-mascot svg{
  width:30px!important;
  height:30px!important
}
#paperussAiDrawer .paperuss-ai-empty strong,
.paperuss-ai-empty strong{
  font-size:15px!important;
  letter-spacing:-.01em;
  line-height:1.25!important
}
#paperussAiDrawer .paperuss-ai-empty p,
.paperuss-ai-empty p{
  max-width:30ch;
  font-size:11.5px!important;
  line-height:1.5!important
}
`;
  css = css.trimEnd() + "\n" + block;
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: appended P49 block");
}
