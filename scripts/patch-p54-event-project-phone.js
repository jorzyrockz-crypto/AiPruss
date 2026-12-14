/*
 * P54 - Phone sheet layout for the Calendar event dialog and the Project dialog.
 * Both keep a wide two-column form. At 640px the grid track still grew to the
 * widest field, so the right column was cut off the screen. This block makes
 * each dialog one sheet: fixed head, scrolling body, fixed foot, one column.
 * Idempotent, latin1, append only.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
const MARKER = 'P54 - EVENT AND PROJECT DIALOGS AS PHONE SHEETS';

let css = fs.readFileSync(file, 'latin1');
if (css.includes(MARKER)) {
  console.log('P54 already present, nothing to do.');
  process.exit(0);
}

const block = `
/* ========================================================
   ${MARKER}
   New Project and Create Calendar Event carry a two-column form.
   On a phone the grid track still sized to the widest field, so the
   right column and the long rows ran off the screen. Each dialog is now
   one sheet: a fixed head, a scrolling body, a fixed foot, one column,
   and rows that stack or wrap instead of clipping.
   ======================================================== */
@media (max-width:640px){
  /* The :not() keeps the same weight as the P53 width rule, which sets
     max-height:none. Without it this cap loses and the sheet runs off screen. */
  .modal-overlay>.modal.v445-event-editor-modal:not(.is-dragging),
  .modal-overlay>.modal.pj-project-dialog:not(.is-dragging){
    box-sizing:border-box!important;
    display:flex!important;
    flex-direction:column!important;
    gap:0!important;
    padding:0!important;
    overflow:hidden!important;
    max-height:calc(100dvh - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;
    border-radius:18px!important
  }

  /* 1. The head keeps its size and stays on screen. */
  .modal.v445-event-editor-modal .v445-eem-header,
  .modal.pj-project-dialog .pj-dialog-header{
    flex:0 0 auto!important;
    margin:0!important;
    padding:15px 15px 11px!important;
    border-bottom:1px solid var(--border-muted,rgba(15,23,42,.08))!important;
    background:var(--card,var(--overlay))!important
  }
  .modal.v445-event-editor-modal .v445-eem-heading h3,
  .modal.pj-project-dialog .pj-dialog-heading h3{font-size:16.5px!important;line-height:1.25!important}
  .modal.v445-event-editor-modal .v445-eem-heading p,
  .modal.pj-project-dialog .pj-dialog-heading p{font-size:11.5px!important;line-height:1.35!important}
  .modal.v445-event-editor-modal .v454-event-card-close,
  .modal.pj-project-dialog .v454-event-card-close{
    flex:0 0 36px!important;
    width:36px!important;
    height:36px!important;
    margin:0!important
  }
  .modal.v445-event-editor-modal .v454-event-card-close svg,
  .modal.pj-project-dialog .v454-event-card-close svg{width:18px!important;height:18px!important}

  /* 2. The body is the only scrolling part. */
  .modal.v445-event-editor-modal>.v445-eem-body-columns,
  .modal.pj-project-dialog>.pj-dialog-columns{
    flex:1 1 auto!important;
    min-height:0!important;
    max-height:none!important;
    overflow-x:hidden!important;
    overflow-y:auto!important;
    -webkit-overflow-scrolling:touch;
    grid-template-columns:minmax(0,1fr)!important;
    gap:14px!important;
    padding:14px 15px 4px!important
  }
  .modal.v445-event-editor-modal .v445-eem-col,
  .modal.pj-project-dialog .pj-dialog-col,
  .modal.v445-event-editor-modal .v445-eem-field,
  .modal.pj-project-dialog .v47-field,
  .modal.v445-event-editor-modal .v445-eem-attachment-box,
  .modal.pj-project-dialog .pj-briefing-box{min-width:0!important}
  .modal.pj-project-dialog .v47-grid{
    grid-template-columns:minmax(0,1fr)!important;
    gap:12px!important
  }

  /* 3. Two-field rows stack. Long button rows become one button per line. */
  .modal.v445-event-editor-modal .v445-eem-grid-2{
    grid-template-columns:minmax(0,1fr)!important;
    gap:10px!important
  }
  .modal.v445-event-editor-modal .v445-eem-input-icon-wrap{min-width:0!important}
  .modal.v445-event-editor-modal .v445-eem-input-icon-wrap input,
  .modal.v445-event-editor-modal .v445-eem-input-icon-wrap select{
    width:100%!important;
    min-width:0!important;
    height:44px!important;
    font-size:16px!important
  }
  .modal.v445-event-editor-modal .v445-eem-category-pills{
    grid-template-columns:1fr 1fr!important;
    gap:7px!important
  }
  .modal.v445-event-editor-modal .v445-eem-cat-pill{
    height:42px!important;
    font-size:12px!important
  }
  .modal.v445-event-editor-modal .v445-eem-att-empty-row{flex-wrap:wrap!important}
  .modal.v445-event-editor-modal .v445-eem-choose-leaf-btn,
  .modal.v445-event-editor-modal .v445-eem-create-note-btn{
    flex:1 1 100%!important;
    width:100%!important;
    height:44px!important;
    font-size:12.5px!important
  }
  .modal.pj-project-dialog .pj-team-add-row{flex-wrap:wrap!important}
  .modal.pj-project-dialog .pj-member-select{
    flex:1 1 100%!important;
    min-width:0!important;
    height:44px!important;
    font-size:16px!important
  }
  .modal.pj-project-dialog .pj-add-custom-btn{
    flex:1 1 auto!important;
    height:44px!important
  }
  .modal.pj-project-dialog .pj-icon-picker{
    width:100%!important;
    max-width:100%!important;
    box-sizing:border-box!important
  }
  .modal.pj-project-dialog .pj-icon-trigger,
  .modal.pj-project-dialog .pj-theme-preview,
  .modal.pj-project-dialog .pj-briefing-header,
  .modal.pj-project-dialog .pj-team-header{min-width:0!important}
  .modal.pj-project-dialog .pj-name-hero,
  .modal.pj-project-dialog .v47-field textarea,
  .modal.pj-project-dialog .v47-field select{
    width:100%!important;
    min-width:0!important;
    box-sizing:border-box!important
  }
  .modal.pj-project-dialog .pj-name-hero{
    height:46px!important;
    font-size:16px!important
  }

  /* 4. The foot stays on screen with full touch targets. */
  .modal.v445-event-editor-modal .v445-eem-footer,
  .modal.pj-project-dialog .v47-foot{
    flex:0 0 auto!important;
    flex-wrap:wrap!important;
    gap:8px!important;
    margin:0!important;
    padding:11px 15px calc(11px + env(safe-area-inset-bottom,0px))!important;
    border-top:1px solid var(--border-muted,rgba(15,23,42,.08))!important;
    background:var(--card,var(--overlay))!important
  }
  .modal.v445-event-editor-modal .v445-eem-footer .btn,
  .modal.pj-project-dialog .v47-foot .btn{
    flex:1 1 auto!important;
    min-height:46px!important;
    justify-content:center!important;
    font-size:13px!important
  }

  /* 5. The ButterflAI ball sits over the fields. A dialog hides it. */
  body.paperuss-modal-open .butterflai-flight-body{
    visibility:hidden!important;
    pointer-events:none!important
  }
}
`;

fs.writeFileSync(file, css.replace(/\s*$/, '\n') + block, 'latin1');
console.log('P54 appended.');
