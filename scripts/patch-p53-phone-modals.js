/* P53 - phone frame for every workspace dialog.
   Every dialog is centered in a fixed overlay. A dialog that is taller than a
   phone screen lost its top and its buttons. The overlay now scrolls, each
   dialog takes the phone width, tall dialogs scroll inside, wide column pairs
   stack, and the action row wraps with 44px touch targets. Idempotent, latin1. */
const fs = require("fs");
const CSS = "assets/paperuss-docs.css";
let css = fs.readFileSync(CSS, "latin1");

const marker = "P53 - PHONE FRAME FOR EVERY DIALOG";
if (css.includes(marker)) {
  console.log("css: P53 already applied");
  process.exit(0);
}

const block = `/* ========================================================
   ${marker}
   Dialogs are centered in a fixed overlay. On a phone a dialog taller than
   the screen lost its header and its buttons, because the overlay could not
   scroll. The overlay now scrolls, a dialog fills the phone width, the long
   dialogs scroll inside their own frame, two-column bodies stack, and the
   action row wraps with 44px touch targets.
   ======================================================== */
@media (max-width:640px){
  /* 1. The overlay scrolls and clears the notch and the home bar. */
  .modal-overlay{
    align-items:flex-start!important;
    justify-content:center!important;
    overflow-x:hidden!important;
    overflow-y:auto!important;
    -webkit-overflow-scrolling:touch!important;
    padding:calc(8px + env(safe-area-inset-top,0px)) 8px calc(8px + env(safe-area-inset-bottom,0px))!important
  }

  /* 2. A dialog takes the phone width. Full-screen sheets keep their own size. */
  .modal-overlay>.modal:not(.paperuss-sites-modal):not(.crop-modal){
    box-sizing:border-box!important;
    width:100%!important;
    min-width:0!important;
    max-width:100%!important;
    margin:0 auto!important;
    max-height:none!important;
    border-radius:16px!important
  }

  /* 3. Dialogs that already own a scroll body keep their footer on screen. */
  .modal-overlay>.modal.note-settings-modal,
  .modal-overlay>.modal.paperuss-ai-settings-dialog,
  .modal-overlay>.modal.pj-detail-redesign{
    display:flex!important;
    flex-direction:column!important;
    max-height:calc(100dvh - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;
    overflow:hidden!important
  }
  .modal.note-settings-modal .note-settings-body,
  .modal.paperuss-ai-settings-dialog .paperuss-ai-settings-body,
  .modal.pj-detail-redesign .v47-body{
    min-height:0!important;
    overflow-y:auto!important;
    -webkit-overflow-scrolling:touch
  }

  /* 4. Other long dialogs scroll as one frame, so nothing is out of reach. */
  .modal-overlay>.modal.recovery-modal,
  .modal-overlay>.modal.note-sync-modal,
  .modal-overlay>.modal.note-composer-modal,
  .modal-overlay>.modal.note-overview-modal,
  .modal-overlay>.modal.v47-task-modal,
  .modal-overlay>.modal.pj-project-dialog,
  .modal-overlay>.modal.pj-step-picker,
  .modal-overlay>.modal.v454-recycled-veins-modal,
  .modal-overlay>.modal.paperuss-confirm-dialog{
    max-height:calc(100dvh - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;
    overflow-y:auto!important;
    overflow-x:hidden!important;
    -webkit-overflow-scrolling:touch
  }

  /* 5. A column pair inside a dialog becomes one column. */
  .modal .pj-dialog-columns,
  .modal .v445-eem-body-columns,
  .modal .note-composer-grid,
  .modal .paperuss-ai-settings-grid,
  .modal .recovery-top,
  .modal .note-sync-row{
    grid-template-columns:1fr!important
  }
  .modal .note-sync-row{gap:8px!important}
  .modal .note-sync-row .btn{justify-self:start!important}

  /* 6. The action row wraps, and each button is a full touch target. */
  .modal-overlay .modal-actions{
    flex-wrap:wrap!important;
    gap:8px!important
  }
  .modal-overlay .modal-actions>.btn{
    flex:1 1 auto!important;
    min-height:44px!important;
    justify-content:center!important
  }
  .modal-overlay .modal-actions>span[style*="flex:1"]{display:none!important}

  /* 7. A text field at 16px stops iOS from zooming the page on focus. */
  .modal-overlay .modal input:not([type="checkbox"]):not([type="radio"]):not([type="color"]):not([type="range"]),
  .modal-overlay .modal select,
  .modal-overlay .modal textarea{
    min-height:42px!important;
    max-width:100%!important;
    font-size:16px!important
  }
  .modal-overlay .modal textarea{min-height:96px!important}

  /* 8. The embed dialog is inline styled, so it needs its own frame. */
  #embedModalOverlay>.modal{
    max-height:calc(100dvh - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;
    overflow:hidden!important
  }
  #embedModalOverlay>.modal>div:nth-child(2){
    min-height:0!important;
    overflow-y:auto!important;
    -webkit-overflow-scrolling:touch
  }
  #embedModalOverlay div[style*="grid-template-columns:repeat(3"]{
    grid-template-columns:1fr 1fr!important
  }
  #embedModalOverlay .paperuss-embed-service-pill{
    min-height:44px!important;
    font-size:12px!important
  }

  /* 9. The veins event dialog keeps its head and foot when the body scrolls. */
  .modal.v454-recycled-veins-modal .v454-veins-modal-header{
    position:sticky!important;
    top:0!important;
    z-index:2!important;
    background:var(--card,#fff)!important
  }
  .modal-overlay>.modal.v454-recycled-veins-modal>.v454-veins-modal-footer{
    flex-wrap:wrap!important;
    gap:8px!important
  }

  /* 10. Short dialogs keep their text readable on one column. */
  .modal-overlay .modal h3{font-size:16.5px!important;line-height:1.25!important}
  .modal-overlay .modal>p{font-size:13px!important;line-height:1.5!important}
}

@media (max-width:380px){
  .modal-overlay .modal-actions{
    flex-direction:column-reverse!important
  }
  .modal-overlay .modal-actions>.btn{
    flex:1 1 100%!important;
    width:100%!important
  }
}
`;

css = css.replace(/\s*$/, "") + "\n\n" + block;
fs.writeFileSync(CSS, css, "latin1");
console.log("css: P53 applied");
