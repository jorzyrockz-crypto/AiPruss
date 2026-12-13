/* P42b - let the phone head grow to its two rows.
   A later rule pins .paperuss-ai-head to height 52px, so the grid spilled over
   the messages. This sets the height free and keeps the same box as P40. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
let css = fs.readFileSync(CSS, "latin1");

const oldRule = `  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-head{
    display:grid!important;`;

const newRule = `  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-head,
  body.paperuss-ai-open #paperussAiDrawer.open:not(.expanded) .paperuss-ai-head{
    display:grid!important;
    height:auto!important;
    max-height:none!important;`;

if (css.includes("height:auto!important;\n    max-height:none!important;\n    grid-template-columns")) {
  console.log("css: already patched");
} else if (!css.includes(oldRule)) {
  console.log("css: P42 head rule not found");
} else {
  fs.writeFileSync(CSS, css.replace(oldRule, newRule), "latin1");
  console.log("css: P42 head may grow");
}
