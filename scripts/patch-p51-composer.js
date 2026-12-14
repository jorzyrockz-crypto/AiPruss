/* P51 - the composer gets the home card material.
   Same radius, hairline and soft shadow as the welcome card, all from the P48
   tokens. The purple round send button stays as it is. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const MARK = "P51 - THE COMPOSER WEARS THE HOME CARD MATERIAL";

if (fs.readFileSync(CSS, "latin1").includes(MARK)) {
  console.log("css: already patched");
  process.exit(0);
}

const block = `
/* ========================================================
   ${MARK}
   The composer was a white box with a 1.5px border and a flat shadow. It now
   uses the P48 card tokens: the 16px radius, the hairline and the soft shadow
   of the welcome card. The send button stays a purple 28px circle.
   ======================================================== */
#paperussAiDrawer .paperuss-ai-composer-card{
  padding:12px 12px 10px!important;
  border:1px solid var(--bf-card-line,color-mix(in srgb,var(--border,#e2e8f0) 70%,transparent))!important;
  border-radius:var(--bf-card-radius,16px)!important;
  background:color-mix(in srgb,#ffffff 62%,transparent)!important;
  box-shadow:var(--bf-card-shadow,0 1px 2px rgba(15,23,42,.04))!important;
  transition:border-color .15s ease,box-shadow .15s ease!important
}
#paperussAiDrawer .paperuss-ai-composer-card:focus-within{
  border-color:color-mix(in srgb,var(--bf-accent,#7c5ce6) 55%,var(--bf-card-line,transparent))!important;
  box-shadow:var(--bf-card-shadow,0 1px 2px rgba(15,23,42,.04)),0 0 0 3px color-mix(in srgb,var(--bf-accent,#7c5ce6) 14%,transparent)!important
}
html[data-theme="dark"] #paperussAiDrawer .paperuss-ai-composer-card,
body.dark #paperussAiDrawer .paperuss-ai-composer-card,
.dark-theme #paperussAiDrawer .paperuss-ai-composer-card{
  background:color-mix(in srgb,#ffffff 6%,transparent)!important
}
/* The send button keeps its purple circle. */
#paperussAiDrawer .paperuss-ai-composer-card .paperuss-ai-send{
  width:28px!important;
  height:28px!important;
  border-radius:50%!important;
  background:var(--bf-accent,#7c5ce6)!important;
  color:#ffffff!important;
  box-shadow:0 2px 6px rgba(var(--bf-accent-rgb),.3)!important
}
#paperussAiDrawer .paperuss-ai-composer-card .paperuss-ai-send:hover{
  background:var(--bf-accent-emphasis,#6d4cd4)!important
}
`;
fs.appendFileSync(CSS, block, "latin1");
console.log("css: appended P51 block");
