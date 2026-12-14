/* P51b - the send button stays purple even when the theme accent changes.
   The theme accent is not always purple (the calm home is teal), so the send
   button uses the ButterflAI purple directly. */
const fs = require("fs");
const CSS = "assets/paperuss-docs.css";
let css = fs.readFileSync(CSS, "latin1");
const before = css;
css = css.replace(
  "#paperussAiDrawer .paperuss-ai-composer-card .paperuss-ai-send{\n  width:28px!important;",
  "#paperussAiDrawer .paperuss-ai-composer-card .paperuss-ai-send{\n  width:28px!important;\n  min-width:28px!important;\n  max-width:28px!important;"
);
css = css.replace(
  "  background:var(--bf-accent,#7c5ce6)!important;\n  color:#ffffff!important;\n  box-shadow:0 2px 6px rgba(var(--bf-accent-rgb),.3)!important",
  "  background:#7c5ce6!important;\n  color:#ffffff!important;\n  box-shadow:0 2px 6px rgba(var(--bf-accent-rgb),.3)!important"
);
css = css.replace(
  "#paperussAiDrawer .paperuss-ai-composer-card .paperuss-ai-send:hover{\n  background:var(--bf-accent-emphasis,#6d4cd4)!important",
  "#paperussAiDrawer .paperuss-ai-composer-card .paperuss-ai-send:hover{\n  background:#6d4cd4!important"
);
if (css === before) {
  console.log("css: nothing to change");
} else {
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: send button pinned to purple");
}
