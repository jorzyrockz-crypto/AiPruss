/* P116 - Evergreen Study audit fixes.

   Applies the open audit mismatches without changing layout structure:
   flat editor toolbar in both themes, no sidebar shadow, DESIGN paper sheet
   radius and shadow, no extra Home play shadow, Moss action icons, 9px
   Continue button, Lucide icons in the Home music pill, 13px labels and
   34-44px controls.

   Idempotent, latin1. Rewrites only its own CSS block and the Home music
   pill markup/state sync in bundle-10.js. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");

const START = "/* P116 - EVERGREEN STUDY AUDIT FIXES";
const END = "/* END P116 */";

const block = `${START}
   Flat editor chrome and Home follow the Evergreen Study rules: flat paper
   toolbar in both themes, no sidebar shadow, paper sheet ring and shadow,
   one lifted Home pill, 13px labels and 34-44px controls. */
html[data-theme] body .sidebar,
html[data-theme] body #sidebar,
html[data-theme] body .note-list,
html[data-theme] body #noteList {
  box-shadow: none !important;
}

/* Editor toolbar: one full-width flat paper row under a 1px hairline. */
html[data-theme] body #editor #formatBar,
html[data-theme] body #editor .editor-toolbar {
  width: 100% !important;
  max-width: none !important;
  margin: 0 !important;
  border: 0 !important;
  border-bottom: 1px solid var(--ed-line, var(--border, #e2e8f0)) !important;
  border-radius: 0 !important;
  background: var(--ed-paper, var(--canvas, #f8fafc)) !important;
  color: var(--ed-fg, var(--fg, #0f172a)) !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
html[data-theme="dark"] body #editor #formatBar,
html[data-theme="dark"] body #editor .editor-toolbar {
  background: var(--ed-paper, var(--canvas, #101813)) !important;
  color: var(--fg, #f0f4f1) !important;
}
html[data-theme] body #editor #formatBar .tool-btn,
html[data-theme] body #editor #formatBar #paraStyleBtn,
html[data-theme] body #editor #formatBar #fontStyleBtn,
html[data-theme] body #editor #formatBar #insertMenuBtn {
  border-radius: 9px !important;
}
html[data-theme] body #editor #formatBar .tool-btn,
html[data-theme] body #editor #formatBar #paraStyleBtn,
html[data-theme] body #editor #formatBar #fontStyleBtn,
html[data-theme] body #editor #formatBar #insertMenuBtn,
html[data-theme] body #editor #formatBar #formatOverflowBtn,
html[data-theme] body #editor #formatBar #szBtn {
  color: var(--fg-secondary, #475569) !important;
}
html[data-theme] body #editor #formatBar .tool-btn:hover,
html[data-theme] body #editor #formatBar #paraStyleBtn:hover,
html[data-theme] body #editor #formatBar #fontStyleBtn:hover,
html[data-theme] body #editor #formatBar #insertMenuBtn:hover,
html[data-theme] body #editor #formatBar #formatOverflowBtn:hover {
  color: var(--fg, #0f172a) !important;
}
html[data-theme="dark"] body #editor #formatBar .tool-btn,
html[data-theme="dark"] body #editor #formatBar #paraStyleBtn,
html[data-theme="dark"] body #editor #formatBar #fontStyleBtn,
html[data-theme="dark"] body #editor #formatBar #insertMenuBtn,
html[data-theme="dark"] body #editor #formatBar #formatOverflowBtn,
html[data-theme="dark"] body #editor #formatBar #szBtn {
  color: color-mix(in srgb, var(--fg, #f0f4f1) 76%, transparent) !important;
}
html[data-theme="dark"] body #editor #formatBar .tool-btn:hover,
html[data-theme="dark"] body #editor #formatBar #paraStyleBtn:hover,
html[data-theme="dark"] body #editor #formatBar #fontStyleBtn:hover,
html[data-theme="dark"] body #editor #formatBar #insertMenuBtn:hover,
html[data-theme="dark"] body #editor #formatBar #formatOverflowBtn:hover {
  color: var(--fg, #f0f4f1) !important;
}
@media (min-width: 761px) and (hover: hover) and (pointer: fine) {
  html[data-theme] body #editor #formatBar {
    min-height: 46px !important;
    height: auto !important;
    padding: 6px 10px !important;
    gap: 1px !important;
    flex-wrap: nowrap !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
    scrollbar-width: none !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn {
    min-width: 30px !important;
    padding: 0 5px !important;
  }
  html[data-theme] body #editor #formatBar #paraStyleBtn,
  html[data-theme] body #editor #formatBar #fontStyleBtn {
    padding: 0 6px !important;
  }
  html[data-theme] body #editor #formatBar #insertMenuBtn {
    padding: 0 7px !important;
  }
  html[data-theme] body #editor #formatBar .tool-sep {
    margin: 0 3px !important;
  }
  html[data-theme] body #editor #formatBar::-webkit-scrollbar {
    display: none !important;
  }
}

/* Paper sheet: 6px radius, 1px ring and the documented stack shadow. */
html[data-theme] body #editor #pagesContainer .print-page-card,
html[data-theme] body .editor.layout-print #pagesContainer .print-page-card,
html[data-theme] body #editor .print-page-card {
  border-radius: 6px !important;
  box-shadow: 0 1px 3px rgba(35, 47, 36, 0.05), 0 12px 32px rgba(35, 47, 36, 0.09), 0 0 0 1px var(--border, #e2e8f0) !important;
}
html[data-theme="dark"] body #editor #pagesContainer .print-page-card,
html[data-theme="dark"] body .editor.layout-print #pagesContainer .print-page-card {
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45), 0 16px 40px rgba(0, 0, 0, 0.60), 0 0 0 1px var(--border, #23352b) !important;
}

/* Home: 9px Continue button, Moss action icons, one elevation on the pill. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-continue {
  border-radius: 9px !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard :is(.ap-dash-action-icon, .ap-dash-note-icon, .ap-dash-music-art) {
  color: var(--accent, #517153) !important;
}
html[data-theme="dark"] body #apWorkspaceDashboard.ap-dashboard :is(.ap-dash-action-icon, .ap-dash-note-icon, .ap-dash-music-art) {
  color: color-mix(in srgb, var(--accent, #517153) 60%, var(--fg, #f0f4f1)) !important;
}

/* Home music pill: line icons, 34px round controls and a 42px ink play circle. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-card {
  grid-template-columns: 36px minmax(0, 1fr) auto 34px 34px !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-note {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  line-height: 1 !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-note svg {
  width: 18px !important;
  height: 18px !important;
  stroke-width: 1.8 !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-player-controls button {
  width: 34px !important;
  height: 34px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 50% !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-player-controls .ap-dash-play {
  width: 42px !important;
  height: 42px !important;
  box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-player-controls button svg {
  width: 16px !important;
  height: 16px !important;
  stroke-width: 2 !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-player-controls .ap-dash-play svg {
  width: 15px !important;
  height: 15px !important;
  fill: currentColor !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-open {
  width: 34px !important;
  height: 34px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 50% !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-hide {
  width: 34px !important;
  height: 34px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 50% !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard :is(.ap-dash-music-open, .ap-dash-music-hide) svg {
  width: 15px !important;
  height: 15px !important;
  stroke-width: 2 !important;
}

/* Header notification badge: 13px label. */
html[data-theme] body #appHeader.header .header-utility-cluster span.notif-badge {
  min-width: 20px !important;
  height: 20px !important;
  padding: 0 5px !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 1 !important;
  top: 2px !important;
  right: 2px !important;
}

/* Sidebar rail toggle: 34px on desktop. */
html[data-theme] body .sidebar-rail-toggle {
  width: 34px !important;
  height: 34px !important;
  min-width: 34px !important;
  padding: 0 !important;
  border-radius: 8px !important;
}

/* Editor footer: 34px controls inside a 46px flat bar. */
html[data-theme] body #editorFooter {
  height: auto !important;
  min-height: 46px !important;
  padding-top: 4px !important;
  padding-bottom: 4px !important;
}
html[data-theme] body #editorFooter :is(.btn, button, .save-status, .footer-sync-pill, .doc-stats-pill, .footer-branch-pill, .footer-leaf-pill, .footer-tag-pill) {
  height: 34px !important;
  min-height: 34px !important;
  min-width: 34px !important;
}
html[data-theme] body #editorFooter .layout-toggle-btn {
  height: 34px !important;
  min-height: 34px !important;
}
html[data-theme] body #editorFooter .layout-mode-segmented {
  height: 38px !important;
}
html[data-theme] body #editorFooter :is(.print-controls-group .scale-picker, .print-controls-group .scale-btn, .print-controls-group .page-count-badge) {
  height: 34px !important;
}
html[data-theme] body #editorFooter .print-controls-group .quick-print-btn,
html[data-theme] body #editorFooter .btn-icon,
html[data-theme] body #editorFooter #openPrintRibbonModalBtn {
  width: 34px !important;
  min-width: 34px !important;
  height: 34px !important;
  padding: 0 !important;
}

/* Phones and coarse pointers: 13px tab labels and 40-44px targets. */
@media (max-width: 640px), (hover: none), (pointer: coarse) {
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-card {
    grid-template-columns: 36px minmax(0, 1fr) auto 40px 40px !important;
    gap: 4px !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-player-controls button {
    width: 40px !important;
    height: 40px !important;
    min-width: 40px !important;
    min-height: 40px !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-player-controls .ap-dash-play {
    width: 44px !important;
    height: 44px !important;
    min-width: 44px !important;
    min-height: 44px !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-open,
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-hide {
    width: 40px !important;
    height: 40px !important;
    min-width: 40px !important;
    min-height: 40px !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-patch-open {
    min-height: 40px !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-patch:not(.is-compact) .ap-dash-patch-open {
    display: inline-flex !important;
    align-items: center !important;
    gap: 6px !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-dots {
    gap: 0 !important;
    margin-top: 2px !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-dot {
    position: relative !important;
    width: 40px !important;
    height: 40px !important;
    min-width: 40px !important;
    min-height: 40px !important;
    padding: 0 !important;
    border: 0 !important;
    background: transparent !important;
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-dot::after {
    content: "" !important;
    display: block !important;
    width: 8px !important;
    height: 8px !important;
    box-sizing: border-box !important;
    border-radius: 999px !important;
    border: 1px solid var(--dash-line) !important;
    background: color-mix(in srgb, var(--dash-ink) 22%, transparent) !important;
    transition: width .25s, background .25s !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-dot.is-active {
    background: transparent !important;
    border-color: transparent !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-dot.is-active::after {
    width: 20px !important;
    background: var(--dash-accent) !important;
    border-color: var(--dash-accent) !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-round {
    width: 40px !important;
    height: 40px !important;
    min-width: 40px !important;
    min-height: 40px !important;
  }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-mini {
    width: 44px !important;
    height: 44px !important;
    min-width: 44px !important;
    min-height: 44px !important;
  }
  html[data-theme] body #editorFooter {
    min-height: 52px !important;
  }
  html[data-theme] body #editorFooter :is(.btn, button, .save-status, .footer-sync-pill, .doc-stats-pill, .footer-branch-pill, .footer-leaf-pill, .footer-tag-pill) {
    height: 40px !important;
    min-height: 40px !important;
    min-width: 40px !important;
  }
  html[data-theme] body #editorFooter .layout-toggle-btn {
    height: 40px !important;
    min-height: 40px !important;
  }
  html[data-theme] body #editorFooter .layout-mode-segmented {
    height: 44px !important;
  }
  html[data-theme] body #editorFooter :is(.print-controls-group .scale-picker, .print-controls-group .scale-btn, .print-controls-group .page-count-badge) {
    height: 40px !important;
  }
  html[data-theme] body #editorFooter .print-controls-group .quick-print-btn,
  html[data-theme] body #editorFooter .btn-icon,
  html[data-theme] body #editorFooter #openPrintRibbonModalBtn {
    width: 40px !important;
    min-width: 40px !important;
    height: 40px !important;
  }
  html[data-theme] body .sidebar-rail-toggle {
    width: 40px !important;
    height: 40px !important;
    min-width: 40px !important;
  }
}
@media (max-width: 640px) {
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-card,
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-card:hover {
    transform: none !important;
  }
  html[data-theme] body .phone-tab {
    font-size: 13px !important;
    font-weight: 600 !important;
  }
  body.ap-dashboard-open #toast-container,
  body:has(#apWorkspaceDashboard.is-open) #toast-container {
    bottom: calc(160px + env(safe-area-inset-bottom, 0px)) !important;
  }
}
@media (max-width: 430px) {
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-player-controls button:first-child {
    display: none !important;
  }
}
${END}`;

const css = fs.readFileSync(cssFile, "latin1");
let nextCss;
if (css.includes(START)) {
  const at = css.indexOf(START);
  const end = css.indexOf(END, at + START.length);
  if (end < 0) throw new Error("P116 start marker found without end marker");
  nextCss = css.slice(0, at) + block + css.slice(end + END.length);
  if (nextCss === css) {
    console.log("P116 CSS already current: 0 edit(s)");
  } else {
    fs.writeFileSync(cssFile, nextCss, "latin1");
    console.log("P116 CSS rewritten.");
  }
} else {
  nextCss = css.replace(/\s*$/, "\n\n") + block + "\n";
  fs.writeFileSync(cssFile, nextCss, "latin1");
  console.log("P116 CSS appended.");
}

/* Home music pill markup: replace Unicode glyphs with Lucide line icons. */
const js = fs.readFileSync(jsFile, "latin1");
let nextJs = js;
let jsEdits = 0;

function swap(oldText, newText, label) {
  if (nextJs.includes(newText)) return;
  const count = nextJs.split(oldText).length - 1;
  if (count !== 1) throw new Error(`P116 ${label}: expected 1 match, found ${count}`);
  nextJs = nextJs.replace(oldText, newText);
  jsEdits++;
}

swap(
  '<span class="ap-dash-music-note">\\u266b</span>',
  '<span class="ap-dash-music-note"><i data-lucide="music" aria-hidden="true"></i></span>',
  "music art icon"
);
swap(
  '<button type="button" data-dash-music="prev" aria-label="Previous track" title="Previous track">\\u23ee</button>',
  '<button type="button" data-dash-music="prev" aria-label="Previous track" title="Previous track"><i data-lucide="skip-back" aria-hidden="true"></i></button>',
  "previous icon"
);
swap(
  '<button type="button" class="ap-dash-play" data-dash-music="play" aria-label="${musicPlaying?"Pause":"Play"}" title="${musicPlaying?"Pause":"Play"}">${musicPlaying?"\\u275a\\u275a":"\\u25b6"}</button>',
  '<button type="button" class="ap-dash-play" data-dash-music="play" data-music-icon="${musicPlaying?"pause":"play"}" aria-label="${musicPlaying?"Pause":"Play"}" title="${musicPlaying?"Pause":"Play"}"><i data-lucide="${musicPlaying?"pause":"play"}" aria-hidden="true"></i></button>',
  "play icon"
);
swap(
  '<button type="button" data-dash-music="next" aria-label="Next track" title="Next track">\\u23ed</button>',
  '<button type="button" data-dash-music="next" aria-label="Next track" title="Next track"><i data-lucide="skip-forward" aria-hidden="true"></i></button>',
  "next icon"
);
swap(
  '<button type="button" class="ap-dash-music-open" data-dash-music="open" aria-label="Explore sounds" title="Explore sounds">\\u2197</button>',
  '<button type="button" class="ap-dash-music-open" data-dash-music="open" aria-label="Explore sounds" title="Explore sounds"><i data-lucide="arrow-up-right" aria-hidden="true"></i></button>',
  "open icon"
);
swap(
  '<button type="button" class="ap-dash-music-hide" data-dash-music="hide" aria-label="Hide the music bar" title="Hide the music bar">\\u00d7</button>',
  '<button type="button" class="ap-dash-music-hide" data-dash-music="hide" aria-label="Hide the music bar" title="Hide the music bar"><i data-lucide="x" aria-hidden="true"></i></button>',
  "hide icon"
);
swap(
  'if(play){play.textContent=p?.isPlaying?"\\u275a\\u275a":"\\u25b6";play.setAttribute("aria-label",p?.isPlaying?"Pause":"Play");play.title=p?.isPlaying?"Pause":"Play"}',
  'if(play){const ps=p?.isPlaying?"pause":"play";if(play.dataset.musicIcon!==ps){play.innerHTML=\'<i data-lucide="\'+ps+\'" aria-hidden="true"></i>\';play.dataset.musicIcon=ps;if(typeof refreshIcons==="function")refreshIcons()}play.setAttribute("aria-label",p?.isPlaying?"Pause":"Play");play.title=p?.isPlaying?"Pause":"Play"}',
  "play state sync"
);

if (nextJs === js) {
  console.log("P116 JS already current: 0 edit(s)");
} else {
  fs.writeFileSync(jsFile, nextJs, "latin1");
  console.log(`P116 JS updated: ${jsEdits} edit(s).`);
}
