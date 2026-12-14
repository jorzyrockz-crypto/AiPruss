/* P49d - a compact welcome card.
   The card's lower edge sat under the composer on a 390x844 phone. Tighter
   padding and gaps bring the whole intro above the composer. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
let css = fs.readFileSync(CSS, "latin1");
let changed = 0;

const pairs = [
  [
    `#paperussAiDrawer .paperuss-ai-empty{
  padding:16px 8px!important;
  gap:10px!important
}`,
    `#paperussAiDrawer .paperuss-ai-empty{
  padding:8px 8px!important;
  gap:8px!important
}`,
  ],
  [
    `  gap:6px!important;
  padding:18px 16px!important;
  text-align:center!important;`,
    `  gap:4px!important;
  padding:14px 16px!important;
  text-align:center!important;`,
  ],
  [
    `  content:"A CALM PLACE TO THINK";
  display:block;
  margin-bottom:2px;`,
    `  content:"A CALM PLACE TO THINK";
  display:block;
  margin-bottom:0;`,
  ],
  [
    `  height:64px!important;
  margin-bottom:6px!important;`,
    `  height:64px!important;
  margin-bottom:2px!important;`,
  ],
];

for (const [oldText, newText] of pairs) {
  if (css.includes(oldText)) {
    css = css.replace(oldText, newText);
    changed++;
  }
}

if (changed) {
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: P49 compacted, edits:", changed);
} else {
  console.log("css: P49 already compact");
}
