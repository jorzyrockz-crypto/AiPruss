/* P42 - a clean ButterflAI header on a phone.
   The old head put a 100px title block beside five 40px buttons, so the note
   name was cut off and the row looked crowded. Now the brand sits on its own
   line with the close button, and the note chip shares a second line with the
   four quiet actions. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";

const cssBlock = `
/* ========================================================
   P42 - A CLEAN BUTTERFLAI HEADER ON A PHONE
   The title block was 100px wide beside five 40px buttons. The note name was
   cut off and the row looked crowded. Now the brand has its own line with the
   close button, and the note chip shares a second line with four quiet
   actions. The chip keeps the full note name and ends with an ellipsis only
   when the name is very long.
   ======================================================== */
@media (max-width:640px){
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-head{
    display:grid!important;
    grid-template-columns:auto minmax(0,1fr) repeat(4,40px);
    grid-template-rows:auto auto;
    align-items:center!important;
    column-gap:4px!important;row-gap:4px!important;
    padding:14px 12px 8px!important
  }
  /* The wrappers step aside, so the grid places each piece itself. */
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-brand,
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-title-wrap,
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-head-actions{
    display:contents!important
  }
  body.paperuss-ai-open #paperussAiDrawer .butterflai-header-avatar{
    grid-area:1/1;justify-self:start
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-head strong{
    grid-area:1/2;min-width:0;font-size:15px!important;line-height:1.25!important;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis
  }
  body.paperuss-ai-open #paperussAiDrawer [data-ai-close]{
    grid-area:1/6;justify-self:end;width:36px!important;min-width:36px!important;height:36px!important
  }
  /* The active note is a chip, not a line that runs under the buttons. */
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-context-badge{
    grid-area:2/1/3/3;justify-self:stretch;
    display:inline-flex!important;align-items:center;gap:5px;
    min-width:0;height:28px;padding:0 10px!important;
    border:1px solid color-mix(in srgb,var(--border) 70%,transparent)!important;
    border-radius:99px!important;
    background:color-mix(in srgb,var(--surface,#fff) 70%,var(--subtle,#f4f4f7))!important;
    color:var(--fg-secondary,var(--muted))!important;
    font-size:11.5px!important;line-height:1!important;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-context-badge > i,
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-context-badge > svg{
    flex:0 0 auto;width:12px!important;height:12px!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-context-badge #paperussAiContextName{
    min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap
  }
  body.paperuss-ai-open #paperussAiDrawer [data-ai-history]{grid-area:2/3}
  body.paperuss-ai-open #paperussAiDrawer [data-ai-open-memory]{grid-area:2/4}
  body.paperuss-ai-open #paperussAiDrawer [data-ai-expand]{grid-area:2/5}
  body.paperuss-ai-open #paperussAiDrawer [data-ai-settings]{grid-area:2/6}
}
`;

let css = fs.readFileSync(CSS, "latin1");
if (css.includes("P46 - ONE ROW HEAD AND A MORE MENU")) {
  console.log("css: P46 replaced P42, nothing to do");
} else if (css.includes("P42 - A CLEAN BUTTERFLAI HEADER ON A PHONE")) {
  console.log("css: already patched");
} else {
  fs.writeFileSync(CSS, css + cssBlock, "latin1");
  console.log("css: appended P42 block");
}
