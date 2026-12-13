/* P39 patch: phone header fit, toast centring, header hide on scroll,
   mini player placement, calendar fit, tasks padding, dashboard arrow. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const JS = "assets/bundle-10.js";

/* ---------------------------------------------------------------- CSS --- */
const cssBlock = `
/* ========================================================
   P39 - PHONE POLISH: HEADER FIT, TOAST, HIDE ON SCROLL, MINI PLAYER
   The phone app bar pushed the bell and the avatar past the right edge.
   A toast kept the desktop centring transform under mobile left/right
   insets, so it sat off the screen. The header now slides away when the
   page scrolls down and returns when it scrolls up, and the mini player
   sits centred under the header and rides up with it.
   ======================================================== */
@media (max-width:640px){
  :root{--phone-header-h:calc(54px + max(0px, var(--paperuss-sat, 0px)))}

  /* 1. App bar: search shrinks, actions stay whole and on screen. */
  #appHeader .search-wrap{flex:1 1 0%!important;min-width:0!important;max-width:440px!important;overflow:hidden!important}
  #appHeader .search-wrap #searchInput{min-width:0!important}
  #appHeader .header-actions{flex:0 0 auto!important;min-width:0!important;gap:2px!important;margin-left:4px!important}
  #appHeader .header-primary-cluster,
  #appHeader .header-utility-cluster{gap:2px!important;flex:0 0 auto!important}
  #appHeader .header-actions-divider{display:none!important}
  #appHeader .header-actions .btn-icon,
  #appHeader .header-actions .header-tool-btn,
  #appHeader .header-history-btn{
    width:32px!important;min-width:32px!important;height:32px!important;padding:0!important
  }
  #appHeader .ap-dashboard-home-btn{
    width:32px!important;min-width:32px!important;height:32px!important;padding:0!important;
    justify-content:center!important;font-size:0!important;gap:0!important
  }
  #appHeader .ap-dashboard-home-btn > span:last-child{display:none!important}
  #appHeader .profile-avatar-btn{width:30px!important;min-width:30px!important;height:30px!important}

  /* 2. Toasts: a full-width snackbar inside the screen, not a shifted one. */
  #toast-container{left:12px!important;right:12px!important;transform:none!important;align-items:stretch!important}
  #toast-container .toast{width:100%!important;max-width:100%!important;box-sizing:border-box!important}

  /* 3. The app bar leaves on scroll down and comes back on scroll up. */
  #appHeader{transition:margin-top .2s cubic-bezier(.16,1,.3,1),opacity .16s ease!important}
  body.phone-header-hidden #appHeader{margin-top:calc(-1 * var(--phone-header-h))!important;opacity:0!important;pointer-events:none!important}
  body.phone-header-hidden #noteList.note-list{top:0!important}
  body.phone-header-hidden #editor{top:0!important}

  /* 4. Mini player: centred under the bar, up at the top edge when it hides. */
  .paperuss-mini-player{
    left:50%!important;right:auto!important;top:calc(var(--phone-header-h) + 8px)!important;
    transform:translateX(-50%)!important;max-width:calc(100vw - 24px)!important;z-index:230!important;
    transition:top .2s cubic-bezier(.16,1,.3,1),opacity .18s ease!important
  }
  body.phone-header-hidden .paperuss-mini-player{top:8px!important}

  /* 5. Calendar: the week fits the screen instead of running off it. */
  .calendar-view.show{padding:12px 12px calc(74px + env(safe-area-inset-bottom,0px))!important;overflow-x:hidden!important}
  .cal-weekly-view{width:100%!important;min-width:0!important;overflow-x:hidden!important}
  .cal-week-header-row{grid-template-columns:34px repeat(7,minmax(0,1fr))!important;gap:2px!important;padding:6px 0 8px!important}
  .cal-hour-track-row{grid-template-columns:34px repeat(7,minmax(0,1fr))!important;gap:2px!important;min-height:70px!important}
  .cal-hour-indicator{font-size:9px!important;padding-right:2px!important;padding-top:3px!important}
  .cal-day-header-card{padding:5px 2px!important;border-radius:9px!important;gap:1px!important}
  .cdh-name{font-size:7.5px!important;letter-spacing:0!important}
  .cdh-num{font-size:14px!important}
  .tz-label{font-size:7.5px!important;letter-spacing:0!important}
  .cal-grid-slot{min-height:64px!important;padding:1px!important;gap:3px!important}
  .cal-event-card{padding:3px 3px!important;border-radius:6px!important}
  .cal-event-card .cec-title{font-size:9px!important;line-height:1.15!important;overflow:hidden!important;text-overflow:ellipsis!important}
  .cal-event-card .cec-time{display:none!important}
  .cal-event-card .cal-event-avatars,
  .cal-event-card .cec-avatars{display:none!important}

  /* 6. Tasks and Projects clear the tab bar at the bottom. */
  .tasks-view.show{padding-bottom:0!important}
  .tasks-view .tasks-body{padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))!important}
  .tasks-view .tasks-header{padding:12px 14px!important;gap:10px!important}
}
`;

let css = fs.readFileSync(CSS, "latin1");
if (css.includes("P39 - PHONE POLISH")) {
  console.log("css: already patched");
} else {
  fs.writeFileSync(CSS, css + cssBlock, "latin1");
  console.log("css: appended P39 block");
}

/* ----------------------------------------------------------------- JS --- */
let js = fs.readFileSync(JS, "latin1");
let changed = 0;

/* a. The round arrow on the workspace home opens the open document. */
const oldAction = '<button class="ap-dash-continue" data-dash-action="close">';
const newAction = '<button class="ap-dash-continue" data-dash-action="workspace">';
if (js.includes(oldAction)) {
  js = js.split(oldAction).join(newAction);
  changed++;
  console.log("js: dashboard continue -> workspace");
} else {
  console.log("js: continue button markup not found/was patched");
}

/* b. Handle it: close the home, then show the document on a phone. */
const oldRoute = 'if(a==="close")close();else if(a==="library")route("library");';
const newRoute =
  'if(a==="close")close();' +
  'else if(a==="workspace"){close();' +
  'if(window.innerWidth<=640){' +
  'var _wid=(typeof state2!=="undefined"&&state2&&state2.currentId)?state2.currentId:"";' +
  'if(_wid&&typeof window.selectNote==="function"){window.selectNote(_wid);' +
  'if(typeof showMobileEditor==="function")showMobileEditor();}' +
  '}' +
  '}' +
  'else if(a==="library")route("library");';
if (js.includes(oldRoute)) {
  js = js.split(oldRoute).join(newRoute);
  changed++;
  console.log("js: dashboard workspace action wired");
} else {
  console.log("js: route handler not found/was patched");
}

/* c. Header hide on scroll (phone only). */
const phoneHeaderScroll = `
/* P39 - The phone app bar follows the scroll: down hides it, up brings it
   back, and any tap restores it. One capture listener sees every scroller. */
(function initPaperussPhoneHeaderScroll() {
  if (window.__paperussPhoneHeaderScroll) return;
  window.__paperussPhoneHeaderScroll = true;
  var lastTop = 0, frame = 0;
  function isPhone() { try { return window.matchMedia("(max-width:640px)").matches; } catch (_) { return false; } }
  function setHidden(hidden) {
    if (!isPhone()) hidden = false;
    if (document.body.classList.contains("phone-header-hidden") === hidden) return;
    document.body.classList.toggle("phone-header-hidden", hidden);
  }
  function readTop(target) {
    if (!target || target === document || target === window || target === document.documentElement || target === document.body) {
      return window.scrollY || document.documentElement.scrollTop || 0;
    }
    if (target.nodeType === 1 && typeof target.scrollTop === "number") return target.scrollTop;
    return null;
  }
  function onScroll(event) {
    var top = readTop(event && event.target);
    if (top === null) return;
    if (document.body.classList.contains("ap-dashboard-open")) { setHidden(false); return; }
    if (frame) return;
    frame = requestAnimationFrame(function () {
      frame = 0;
      var delta = top - lastTop;
      if (top <= 16) setHidden(false);
      else if (delta > 8) setHidden(true);
      else if (delta < -8) setHidden(false);
      lastTop = top;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  document.addEventListener("click", function () { lastTop = 0; setHidden(false); }, true);
  window.addEventListener("resize", function () { setHidden(false); }, { passive: true });
})();
`;
if (js.includes("__paperussPhoneHeaderScroll")) {
  console.log("js: header scroll already present");
} else {
  js = js + phoneHeaderScroll;
  changed++;
  console.log("js: appended header scroll block");
}

if (changed) fs.writeFileSync(JS, js, "latin1");
console.log("done, changes:", changed);
