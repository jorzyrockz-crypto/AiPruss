/* P53b - dialog footers use the same touch targets as .modal-actions.
   Project and Task dialogs put their buttons in .v47-foot, so they kept 32px
   buttons after P53. Idempotent, latin1. */
const fs = require("fs");
const CSS = "assets/paperuss-docs.css";
let css = fs.readFileSync(CSS, "latin1");

const marker = "P53b - DIALOG FOOTERS";
if (css.includes(marker)) {
  console.log("css: P53b already applied");
  process.exit(0);
}

const block = `/* ========================================================
   ${marker}
   Task, Task-Lite, Project and Project-Detail dialogs keep their buttons in
   .v47-foot instead of .modal-actions, so they kept 32px buttons on a phone.
   They now wrap and reach the 44px touch target.
   ======================================================== */
@media (max-width:640px){
  .modal-overlay .v47-foot,
  .modal-overlay .v454-veins-modal-footer{
    flex-wrap:wrap!important;
    gap:8px!important
  }
  .modal-overlay .v47-foot .btn,
  .modal-overlay .v454-veins-modal-footer .btn{
    flex:1 1 auto!important;
    min-height:44px!important;
    justify-content:center!important
  }
  .modal-overlay .v47-foot-left,
  .modal-overlay .v47-foot-right{
    flex-wrap:wrap!important;
    min-width:0!important
  }
  .modal-overlay .v47-foot-right{margin-left:0!important}
  .modal-overlay .v47-close{
    width:38px!important;
    height:38px!important
  }
}
`;

css = css.replace(/\s*$/, "") + "\n\n" + block;
fs.writeFileSync(CSS, css, "latin1");
console.log("css: P53b applied");
