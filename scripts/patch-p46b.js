/* P46b - the phone menu must win over the wide-screen unfold, and the title
   wrap must stay a row so the chip sits beside the name. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
let css = fs.readFileSync(CSS, "latin1");

const edits = [
  [
    "    display:flex!important;\n    align-items:center!important;\n    gap:8px!important;\n    min-width:0!important\n  }\n  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-brand{",
    "    display:flex!important;\n    flex-direction:row!important;\n    flex-wrap:nowrap!important;\n    align-items:center!important;\n    gap:8px!important;\n    min-width:0!important\n  }\n  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-brand{",
  ],
  [
    "  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-menu{\n    display:none;",
    "  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-menu{\n    display:none!important;",
  ],
  [
    "  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-wrap.open .paperuss-ai-more-menu{\n    display:flex\n  }",
    "  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-wrap.open .paperuss-ai-more-menu{\n    display:flex!important\n  }",
  ],
];

let changed = 0;
for (const [from, to] of edits) {
  if (css.includes(from)) {
    css = css.replace(from, to);
    changed += 1;
  } else {
    console.log("css: missing:", from.slice(0, 60).replace(/\n/g, " | "));
  }
}

if (changed) {
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: P46 fixed, edits:", changed);
} else {
  console.log("css: nothing changed");
}
