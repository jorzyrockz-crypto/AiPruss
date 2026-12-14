/* P49b - the welcome card must hug its content.
   The card stretched to the full height of the message list, so its border ran
   past the composer. It also needed a wash that reads on the dark sheet. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
let css = fs.readFileSync(CSS, "latin1");

let changed = 0;

const oldPad = `  max-width:min(100%,320px)!important;
  padding:18px 16px!important;
  gap:6px!important;`;
const newPad = `  max-width:min(100%,320px)!important;
  flex:0 0 auto!important;
  height:auto!important;
  padding:18px 16px!important;
  gap:6px!important;`;
if (css.includes(oldPad)) {
  css = css.replace(oldPad, newPad);
  changed++;
}

const oldBg = `  background:color-mix(in srgb,#ffffff 4%,transparent)!important;
  box-shadow:var(--bf-card-shadow,0 1px 2px rgba(15,23,42,.04))!important
}`;
const newBg = `  background:color-mix(in srgb,#ffffff 62%,transparent)!important;
  box-shadow:var(--bf-card-shadow,0 1px 2px rgba(15,23,42,.04))!important
}
html[data-theme="dark"] #paperussAiDrawer .paperuss-ai-empty,
body.dark #paperussAiDrawer .paperuss-ai-empty,
.dark-theme #paperussAiDrawer .paperuss-ai-empty{
  background:color-mix(in srgb,#ffffff 4%,transparent)!important
}`;
if (css.includes(oldBg)) {
  css = css.replace(oldBg, newBg);
  changed++;
}

if (changed) {
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: P49 fixed, edits:", changed);
} else {
  console.log("css: P49 already fixed");
}
