/* P49c - the card holds the intro alone.
   The empty state also contains the nine starter rows, so a border on it ran
   past the composer. The intro (mascot, title, sentence) now lives in its own
   wrapper, and the card is drawn on that wrapper only. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const JS = "assets/bundle-13.js";
const MARK = "P49 - THE WELCOME BLOCK BECOMES A HOME CARD";

let css = fs.readFileSync(CSS, "latin1");
const start = css.indexOf(MARK);
if (start < 0) {
  console.log("css: P49 block missing");
  process.exit(1);
}
const head = css.slice(0, css.lastIndexOf("/* ========================================================", start));
const tail = `

/* ========================================================
   ${MARK}
   The home greets you with an eyebrow, a short line and a calm card. The
   ButterflAI welcome intro now does the same: one card, a caps eyebrow, a soft
   circle behind the mascot, and a single quiet sentence. The intro sits in its
   own wrapper, so the starter rows below stay outside the card. Shapes come
   from the P48 tokens.
   ======================================================== */
#paperussAiDrawer .paperuss-ai-empty{
  padding:16px 8px!important;
  gap:10px!important
}
#paperussAiDrawer .paperuss-ai-welcome{
  align-self:stretch!important;
  display:flex!important;
  flex-direction:column!important;
  align-items:center!important;
  gap:6px!important;
  padding:18px 16px!important;
  text-align:center!important;
  border:1px solid var(--bf-card-line,color-mix(in srgb,var(--border,#e2e8f0) 70%,transparent))!important;
  border-radius:var(--bf-card-radius,16px)!important;
  background:color-mix(in srgb,#ffffff 62%,transparent)!important;
  box-shadow:var(--bf-card-shadow,0 1px 2px rgba(15,23,42,.04))!important
}
html[data-theme="dark"] #paperussAiDrawer .paperuss-ai-welcome,
body.dark #paperussAiDrawer .paperuss-ai-welcome,
.dark-theme #paperussAiDrawer .paperuss-ai-welcome{
  background:color-mix(in srgb,#ffffff 4%,transparent)!important
}
/* The caps eyebrow, above the mascot, as on the home. */
#paperussAiDrawer .paperuss-ai-welcome::before{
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
#paperussAiDrawer .paperuss-ai-welcome .paperuss-ai-empty-mascot{
  width:64px!important;
  height:64px!important;
  margin-bottom:6px!important;
  border-radius:50%!important;
  background:radial-gradient(circle at 50% 38%,color-mix(in srgb,#7c5ce6 22%,transparent),color-mix(in srgb,#7c5ce6 8%,transparent) 68%,transparent 72%)!important;
  box-shadow:inset 0 0 0 1px color-mix(in srgb,#7c5ce6 16%,transparent)!important
}
#paperussAiDrawer .paperuss-ai-welcome .paperuss-ai-empty-mascot svg{
  width:30px!important;
  height:30px!important
}
#paperussAiDrawer .paperuss-ai-welcome strong{
  font-size:15px!important;
  letter-spacing:-.01em;
  line-height:1.25!important
}
#paperussAiDrawer .paperuss-ai-welcome p{
  max-width:30ch;
  font-size:11.5px!important;
  line-height:1.5!important
}
`;
css = head + tail;
fs.writeFileSync(CSS, css, "latin1");
console.log("css: P49 rebuilt on the intro wrapper");

let js = fs.readFileSync(JS, "latin1");
if (js.includes('class="paperuss-ai-welcome"')) {
  console.log("js: already wrapped");
} else {
  const open = '<div class="paperuss-ai-empty">';
  const at = js.indexOf(open);
  const listAt = at > 0 ? js.indexOf('<div class="paperuss-ai-starter-list">', at) : -1;
  if (at < 0 || listAt < 0) {
    console.log("js: welcome markup not found");
    process.exit(1);
  }
  const intro = js.slice(at + open.length, listAt);
  js = js.slice(0, at) +
    open + '\r\r\n        <div class="paperuss-ai-welcome">' + intro + "</div>\r\r\n        " +
    js.slice(listAt);
  fs.writeFileSync(JS, js, "latin1");
  console.log("js: wrapped the welcome intro");
}
