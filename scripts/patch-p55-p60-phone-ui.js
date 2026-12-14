/*
 * P55-P60 - Phone UI refinements.
 * P55  The Home music pill sat behind the phone tab bar.
 * P56  Calendar day names were 6.5px and the controls were 34px high.
 * P57  Todos and Media Hub controls were under the 44px touch target.
 * P58  Small labels fell to 9-10px on a phone.
 * P59  Two tall dialogs had no phone rule.
 * P60  Toasts stacked wider than the screen.
 * Idempotent, latin1, append only.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
const MARKER = 'P55 - THE HOME MUSIC PILL CLEARS THE PHONE TAB BAR';

let css = fs.readFileSync(file, 'latin1');
if (css.includes(MARKER)) {
  console.log('P55-P60 already present, nothing to do.');
  process.exit(0);
}

const block = `
/* ========================================================
   ${MARKER}
   The Home music pill and the phone tab bar both sit at the bottom, so the
   bar covered the lower half of the pill. The pill now sits above the bar,
   the home gets room for both, and toasts clear the pill.
   ======================================================== */
@media (max-width:640px){
  body.ap-dashboard-open #apWorkspaceDashboard .ap-dash-music-card,
  body:has(#apWorkspaceDashboard.is-open) #apWorkspaceDashboard .ap-dash-music-card{
    bottom:calc(76px + env(safe-area-inset-bottom,0px))!important;
    width:calc(100% - 18px)!important;
    max-width:560px!important;
    z-index:99980!important
  }
  body.ap-dashboard-open #apWorkspaceDashboard .ap-dash-main,
  body:has(#apWorkspaceDashboard.is-open) #apWorkspaceDashboard .ap-dash-main{
    padding-bottom:calc(164px + env(safe-area-inset-bottom,0px))!important
  }
  body.ap-dashboard-open #toast-container,
  body:has(#apWorkspaceDashboard.is-open) #toast-container{
    bottom:calc(148px + env(safe-area-inset-bottom,0px))!important;
    top:auto!important
  }
}

/* ========================================================
   P56 - THE CALENDAR WEEK IS READABLE ON A PHONE
   Seven day columns in 390px left 41px each, so "WEDNESDAY" had to shrink to
   6.5px. A phone now shows a three-letter day name at 10.5px, gets a narrow
   time gutter, and keeps 40px or larger controls.
   ======================================================== */
@media (max-width:640px){
  body #calendarView .cal-week-header-row,
  body #calendarView .cal-hour-track-row{
    grid-template-columns:26px repeat(7,minmax(0,1fr))!important;
    gap:3px!important
  }
  body #calendarView .cdh-name{
    max-width:100%!important;
    font-size:10.5px!important;
    letter-spacing:.02em!important;
    line-height:1.15!important
  }
  body #calendarView .cdh-name .cdh-abbr{display:inline!important}
  body #calendarView .cdh-name .cdh-full{display:none!important}
  body #calendarView .cdh-num{font-size:15px!important}
  body #calendarView .cal-day-header-card{
    padding:6px 2px!important;
    gap:2px!important;
    min-height:52px!important;
    justify-content:center!important
  }
  body #calendarView .tz-label{font-size:9.5px!important;letter-spacing:0!important}

  /* 2. Every control reaches a thumb. */
  body #calendarView .cal-nav-arrow{
    width:44px!important;
    min-width:44px!important;
    height:44px!important;
    min-height:44px!important
  }
  body #calendarView .btn.cal-today-pill{
    height:40px!important;
    min-height:40px!important;
    padding:0 14px!important;
    font-size:12.5px!important
  }
  body #calendarView .cal-view-segmented{
    height:40px!important;
    min-height:40px!important
  }
  body #calendarView .cal-seg-btn{
    height:38px!important;
    min-height:38px!important;
    padding:0 11px!important;
    font-size:12px!important
  }
  body #calendarView .cal-create-event-btn{
    height:44px!important;
    min-height:44px!important;
    font-size:12.5px!important
  }
}

/* ========================================================
   P57 - TODOS AND MEDIA HUB GET THUMB-SIZED CONTROLS
   The filter tabs were 32px high, the two create buttons 34px, and the
   Media Hub tabs 36px. All now reach the 44px touch target.
   ======================================================== */
@media (max-width:640px){
  body #tasksView #tasksTabs .mh-tab{
    min-height:44px!important;
    height:44px!important;
    padding:0 13px!important;
    font-size:12px!important
  }
  body #tasksView .task-create-bar{
    gap:9px!important
  }
  body #tasksView .task-create-bar .btn{
    min-height:44px!important;
    height:44px!important;
    font-size:13px!important;
    justify-content:center!important
  }
  body #tasksView .task-fab{
    min-height:48px!important;
    height:48px!important;
    font-size:13px!important
  }
  body #mediaHubView .mh-tabs{
    max-width:100%!important;
    box-sizing:border-box!important;
    gap:7px!important
  }
  body #mediaHubView .mh-tab{
    min-height:44px!important;
    height:44px!important;
    padding:0 15px!important;
    font-size:12.5px!important
  }
  body.paperuss-ai-open #paperussAiDrawer [data-ai-close],
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-btn{
    width:40px!important;
    min-width:40px!important;
    height:40px!important
  }
}

/* ========================================================
   P58 - A READABLE TEXT FLOOR ON A PHONE
   Status pills, tab labels and the calendar time gutter fell to 9-10px.
   They now stop at 11px, and a calendar event title stops at 10.5px.
   ======================================================== */
@media (max-width:640px){
  body #tasksView .mh-stat-pill,
  body #mediaHubView .mh-stat-pill,
  body #tasksView #tasksTabs .mh-tab span,
  body #mediaHubView .mh-tab span{font-size:11px!important}
  body #calendarView .cal-hour-indicator{font-size:10px!important}
  body #calendarView .cal-event-card .cec-title{font-size:10.5px!important;line-height:1.2!important}
  .ap-dash-music-copy p,
  .ap-dash-music-copy small{font-size:11px!important}
}

/* ========================================================
   P59 - THE TWO TALL DIALOGS ON A PHONE
   Universal Leaves Architect capped at 88vh, and Zen Controls capped at
   440px, both with no phone rule. Each is now a sheet inside the screen,
   with a scrolling body and one form column.
   ======================================================== */
@media (max-width:640px){
  .modal-overlay>.modal.paperuss-leaves-architect-modal{
    width:calc(100vw - 16px)!important;
    max-width:calc(100vw - 16px)!important;
    max-height:calc(100dvh - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;
    border-radius:18px!important;
    overflow:hidden!important
  }
  .modal.paperuss-leaves-architect-modal .leaves-arch-header{
    flex:0 0 auto!important;
    max-height:none!important;
    overflow:visible!important;
    padding:13px 14px!important;
    gap:10px!important
  }
  .modal.paperuss-leaves-architect-modal .leaves-arch-title{font-size:15px!important;line-height:1.25!important}
  .modal.paperuss-leaves-architect-modal .leaves-arch-subtitle{font-size:11.5px!important;line-height:1.35!important}
  .modal.paperuss-leaves-architect-modal .leaves-arch-close{
    width:38px!important;
    height:38px!important;
    flex:0 0 38px!important
  }
  .modal.paperuss-leaves-architect-modal .leaves-arch-body{
    flex:1 1 auto!important;
    min-height:0!important;
    overflow-x:hidden!important;
    overflow-y:auto!important;
    -webkit-overflow-scrolling:touch;
    padding:12px 14px!important;
    gap:13px!important
  }
  .modal.paperuss-leaves-architect-modal .leaves-arch-field-group,
  .modal.paperuss-leaves-architect-modal .leaves-arch-field-group>div,
  .modal.paperuss-leaves-architect-modal .leaves-arch-input{min-width:0!important}
  .modal.paperuss-leaves-architect-modal .leaves-arch-radio-grid{
    grid-template-columns:minmax(0,1fr)!important;
    gap:8px!important
  }
  .modal.paperuss-leaves-architect-modal input,
  .modal.paperuss-leaves-architect-modal select,
  .modal.paperuss-leaves-architect-modal textarea{
    width:100%!important;
    min-width:0!important;
    box-sizing:border-box!important;
    font-size:16px!important;
    min-height:44px!important
  }
  .modal.paperuss-leaves-architect-modal .leaves-arch-footer{
    flex:0 0 auto!important;
    flex-wrap:wrap!important;
    gap:8px!important;
    padding:11px 14px calc(11px + env(safe-area-inset-bottom,0px))!important
  }
  .modal.paperuss-leaves-architect-modal .leaves-arch-footer-actions{
    flex:1 1 100%!important;
    flex-wrap:wrap!important;
    gap:8px!important
  }
  .modal.paperuss-leaves-architect-modal .leaves-arch-btn-primary,
  .modal.paperuss-leaves-architect-modal .leaves-arch-btn-secondary{
    flex:1 1 auto!important;
    min-height:44px!important;
    justify-content:center!important
  }

  /* Zen Controls: a sheet instead of a 440px card. */
  #paperussZenControlsOverlay .paperuss-page-setup-modal{
    width:calc(100vw - 20px)!important;
    max-width:calc(100vw - 20px)!important;
    max-height:calc(100dvh - 20px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;
    margin:auto!important;
    box-sizing:border-box!important;
    overflow-x:hidden!important;
    overflow-y:auto!important;
    -webkit-overflow-scrolling:touch
  }
  #paperussZenControlsOverlay .paperuss-page-setup-modal .btn{min-height:44px!important}
  #paperussZenControlsOverlay .paperuss-page-setup-modal .zen-controls-card{min-width:0!important}
}

/* ========================================================
   P60 - TOASTS FIT A PHONE
   A toast kept a 240px minimum width and the container centred every one,
   so a stack was wider than the screen and covered the content. The stack
   now fills the width, and it never grows taller than half the screen.
   ======================================================== */
@media (max-width:640px){
  #toast-container{
    left:10px!important;
    right:10px!important;
    width:auto!important;
    max-width:none!important;
    gap:6px!important;
    align-items:stretch!important;
    max-height:50dvh!important;
    overflow:hidden!important
  }
  .toast{
    min-width:0!important;
    width:auto!important;
    max-width:100%!important;
    padding:10px 12px!important;
    font-size:12.5px!important;
    line-height:1.35!important;
    border-radius:12px!important
  }
  .toast .toast-action{margin-left:auto!important;flex:0 0 auto!important}
}
`;

fs.writeFileSync(file, css.replace(/\s*$/, '\n') + block, 'latin1');
console.log('P55-P60 appended.');
