/* P52 - one phone workspace at a time. The note list is a desktop sidebar.
   On a phone it stayed above the editor, so its "Calendar Planner" head and
   its planner cards painted over the calendar week and the todo hub. Each
   workspace view now owns the screen, and calendar, todos, media hub and
   settings share one 12px frame with room for the tab bar. Idempotent. */
const fs = require("fs");
const CSS = "assets/paperuss-docs.css";
let css = fs.readFileSync(CSS, "latin1");

const marker = "P52 - ONE PHONE WORKSPACE AT A TIME";
if (css.includes(marker)) {
  console.log("css: P52 already applied");
  process.exit(0);
}

const block = `/* ========================================================
   P52 - ONE PHONE WORKSPACE AT A TIME
   The note list is a desktop sidebar. On a phone it stayed above the editor,
   so its own head ("Calendar Planner", "Todos & Projects") and its planner
   cards painted over the calendar week and the todo hub. A workspace view now
   owns the screen alone. Calendar, todos, media hub and settings share one
   frame, and each body leaves room for the phone tab bar.
   ======================================================== */
@media (max-width:640px){
  /* 1. The list column stays out of the way while a workspace shows. */
  body:has(#calendarView.show) #noteList.note-list,
  body:has(#tasksView.show) #noteList.note-list,
  body:has(#mediaHubView.show) #noteList.note-list,
  body:has(#settingsView.show) #noteList.note-list{
    display:none!important
  }

  /* 2. Calendar: one scrolling page, a compact head and whole day names. */
  body #calendarView.calendar-view.show{
    padding:8px 8px calc(80px + env(safe-area-inset-bottom,0px))!important;
    overflow-y:auto!important;
    overflow-x:hidden!important
  }
  body #calendarView #calWorkspace{
    height:auto!important;
    min-height:0!important;
    padding:0!important;
    gap:8px!important;
    overflow:visible!important
  }
  body #calendarView .cal-topbar{
    display:flex!important;
    flex-direction:column!important;
    align-items:stretch!important;
    gap:6px!important;
    margin-bottom:8px!important
  }
  body #calendarView .cal-date-nav{
    gap:6px!important;
    justify-content:space-between!important
  }
  body #calendarView .cal-current-date-title{
    font-size:13.5px!important;
    letter-spacing:-.01em!important;
    white-space:nowrap!important;
    overflow:hidden!important;
    text-overflow:ellipsis!important
  }
  body #calendarView .cal-nav-arrow,
  body #calendarView .btn.cal-today-pill,
  body #calendarView .cal-view-segmented,
  body #calendarView .cal-seg-btn,
  body #calendarView .cal-create-event-btn{
    min-height:34px!important;
    height:34px!important
  }
  body #calendarView .cal-create-event-btn{justify-content:center!important}
  body #calendarView #calCanvasContainer{
    height:auto!important;
    min-height:0!important;
    overflow:visible!important
  }
  body #calendarView .cal-weekly-view{
    height:auto!important;
    min-height:0!important;
    overflow:visible!important
  }
  /* A 43px day column cannot hold "Wednesday" at 7.5px. */
  body #calendarView .cal-day-header-card{overflow:hidden!important}
  body #calendarView .cdh-name{
    max-width:100%!important;
    font-size:6.5px!important;
    letter-spacing:0!important;
    overflow:hidden!important;
    white-space:nowrap!important
  }

  /* 3. Todos: head, filters and create buttons stack; the page scrolls. */
  body #tasksView.tasks-view.show{
    overflow-y:auto!important;
    overflow-x:hidden!important
  }
  body #tasksView .tasks-header{
    padding:10px 12px 8px!important;
    gap:8px!important;
    align-items:stretch!important;
    flex-wrap:wrap!important
  }
  body #tasksView .tasks-header-left{
    gap:8px!important;
    min-width:0!important
  }
  body #tasksView .tasks-header h2{
    font-size:17px!important;
    min-width:0!important;
    overflow:hidden!important;
    white-space:nowrap!important;
    text-overflow:ellipsis!important
  }
  body #tasksView #tasksTabs{
    overflow-x:auto!important;
    flex-wrap:nowrap!important;
    scrollbar-width:none
  }
  body #tasksView #tasksTabs::-webkit-scrollbar{display:none}
  body #tasksView .task-create-bar{
    padding:8px 12px!important;
    gap:8px!important
  }
  body #tasksView .tasks-body{
    padding:0 12px!important;
    overflow:visible!important
  }

  /* 4. Media Hub and Settings join the same frame. */
  body #mediaHubView.media-hub-view.show{overflow-y:auto!important}
  body #mediaHubView .mh-header{
    padding:12px 14px!important;
    gap:8px!important;
    flex-wrap:wrap!important
  }
  body #mediaHubView .mh-header h2{font-size:17px!important}
  body #mediaHubView .mh-tabs{
    overflow-x:auto!important;
    flex-wrap:nowrap!important;
    padding:0 12px 8px!important;
    scrollbar-width:none
  }
  body #mediaHubView .mh-tabs::-webkit-scrollbar{display:none}
  body #mediaHubView .mh-tab{
    flex:0 0 auto!important;
    white-space:nowrap!important;
    min-height:36px!important
  }
  body #mediaHubView .mh-body{
    padding:12px!important;
    padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))!important
  }
  body #settingsView.settings-view.show{
    padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))!important
  }
  body #settingsView .settings-header{
    padding:12px 14px!important;
    gap:8px!important
  }
  body #settingsView .settings-body{
    padding:12px 14px 0!important
  }
}
`;

css = css.replace(/\s*$/, "") + "\n\n" + block;
fs.writeFileSync(CSS, css, "latin1");
console.log("css: P52 applied");
