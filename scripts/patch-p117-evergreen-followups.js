/* P117 - Evergreen follow-up audit.

   Extends the P116 Evergreen Study pass to the remaining screens:
   - the phone editor hides the note list behind the clear flow surface;
   - helper and metadata text stays at 13px on Settings, Calendar, Tasks,
     Media Hub, ButterflAI, the note list and edge hints;
   - the Calendar Create Event button uses the shared accent instead of the
     legacy yellow fill;
   - coarse pointers get 40px controls in the phone/tablet editor chrome and
     the two remaining Home links;
   - the Quiet hours and Companion name inputs get explicit labels.

   Idempotent, latin1. Rewrites only its own CSS block and adds missing
   aria-label attributes in bundle-10.js. */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const cssFile = path.join(root, "assets", "paperuss-docs.css");
const jsFile = path.join(root, "assets", "bundle-10.js");

const START = "/* P117 - EVERGREEN FOLLOW-UP AUDIT";
const END = "/* END P117 */";

function cssBlock() {
  return `${START}
   Remaining screens join the Evergreen Study rules: no list bleed in the
   phone editor, 13px labels, a moss Create Event button, and 40px coarse
   pointer controls in the editor chrome. */
@media (max-width: 640px) {
  html[data-theme] body.phone-flow-view #noteList,
  html[data-theme] body.phone-flow-view .note-list {
    display: none !important;
  }
}

/* Edge hints, note pager and the phone document status. */
html[data-theme] body .edge-swipe-indicator,
html[data-theme] body .edge-swipe-indicator span,
html[data-theme] body .note-paging-hud,
html[data-theme] body .note-paging-hud span,
html[data-theme] body .phone-doc-status {
  font-size: 13px !important;
  line-height: 1.35 !important;
}
html[data-theme] body .phone-doc-status {
  overflow: visible !important;
  text-overflow: clip !important;
  white-space: nowrap !important;
}

/* Note list and phone drawer labels. */
html[data-theme] body .mobile-sidebar-brand span,
html[data-theme] body .sidebar .nav-section > h3 > span,
html[data-theme] body .sidebar .sort-pill-btn,
html[data-theme] body .sidebar .clean-note-branch,
html[data-theme] body .sidebar .clean-note-meta,
html[data-theme] body .sidebar .clean-note-meta span,
html[data-theme] body .sidebar .clean-leaf-pill,
html[data-theme] body .sidebar-footer {
  font-size: 13px !important;
  line-height: 1.4 !important;
}

/* Settings helper text, storage cards, snapshots and persona cards. */
html[data-theme] body #settingsView small,
html[data-theme] body #settingsView .settings-label small,
html[data-theme] body #settingsView .settings-row small,
html[data-theme] body #settingsView .settings-section small,
html[data-theme] body #settingsView .ai-options-persona-desc,
html[data-theme] body #settingsView .settings-footer,
html[data-theme] body #settingsView .storage-health-note,
html[data-theme] body #settingsView .storage-health-badge,
html[data-theme] body #settingsView .storage-health-card small,
html[data-theme] body #settingsView .perf-health-card small,
html[data-theme] body #settingsView .settings-switch-row > span,
html[data-theme] body #settingsView .paperuss-ai-settings-pill,
html[data-theme] body #settingsView .veins-settings-exp,
html[data-theme] body #settingsView .v60-snapshots-container > div > strong,
html[data-theme] body #settingsView #v60SnapshotsCount,
html[data-theme] body #settingsView #v60SnapshotsList,
html[data-theme] body #settingsView #v60SnapshotsList * {
  font-size: 13px !important;
  line-height: 1.45 !important;
}

/* Calendar: 13px labels and the shared accent CTA. */
html[data-theme] body #calendarView .btn.cal-today-pill,
html[data-theme] body #calendarView .cal-seg-btn,
html[data-theme] body #calendarView .cal-create-event-btn {
  font-size: 13px !important;
}
html[data-theme] body #calendarView .cal-create-event-btn {
  background: var(--accent, #517153) !important;
  border-color: transparent !important;
  color: #fff !important;
  box-shadow: none !important;
}
html[data-theme] body #calendarView .cal-create-event-btn:hover {
  background: var(--accent-emphasis, #385340) !important;
  border-color: transparent !important;
  color: #fff !important;
}
@media (min-width: 641px) {
  html[data-theme] body #calendarView .cal-week-header-row .cal-tz-box .tz-label,
  html[data-theme] body #calendarView .cdh-name,
  html[data-theme] body #calendarView .cdh-name .cdh-full,
  html[data-theme] body #calendarView .cdh-name .cdh-abbr,
  html[data-theme] body #calendarView .cal-hour-indicator {
    font-size: 13px !important;
    line-height: 1.25 !important;
    letter-spacing: 0 !important;
  }
}

/* Tasks, projects and Media Hub labels. */
html[data-theme] body #tasksView .mh-stat-pill,
html[data-theme] body #mediaHubView .mh-stat-pill,
html[data-theme] body #tasksView .mh-tab,
html[data-theme] body #tasksView .mh-tab span,
html[data-theme] body #mediaHubView .mh-tab,
html[data-theme] body #mediaHubView .mh-tab span,
html[data-theme] body #tasksView .v46-view-pill-btn,
html[data-theme] body #tasksView .v46-view-pill-btn span,
html[data-theme] body #tasksView .empty-state-qol,
html[data-theme] body #tasksView .empty-state-qol span,
html[data-theme] body #tasksView .pj-empty,
html[data-theme] body #tasksView .pj-empty small {
  font-size: 13px !important;
  line-height: 1.45 !important;
}

/* ButterflAI drawer labels and helper copy. */
html[data-theme] body #paperussAiDrawer .paperuss-ai-context-badge,
html[data-theme] body #paperussAiDrawer .paperuss-ai-empty p,
html[data-theme] body #paperussAiDrawer .paperuss-ai-starter-chip,
html[data-theme] body #paperussAiDrawer .paperuss-ai-model-pill,
html[data-theme] body #paperussAiDrawer .paperuss-ai-model-pill .model-name {
  font-size: 13px !important;
  line-height: 1.4 !important;
}

/* Coarse pointers: 40px controls in Home and the editor chrome. */
@media (hover: none), (pointer: coarse) {
  html[data-theme] body #apWorkspaceDashboard .ap-dash-brand,
  html[data-theme] body #apWorkspaceDashboard [data-dash-action="library"] {
    min-height: 40px !important;
  }
  html[data-theme] body #appHeader .btn,
  html[data-theme] body #appHeader .profile-avatar-btn,
  html[data-theme] body #appHeader #menuToggle,
  html[data-theme] body #appHeader #phoneUndoBtn,
  html[data-theme] body #appHeader #phoneRedoBtn,
  html[data-theme] body #appHeader #editorMoreBtn,
  html[data-theme] body #mobileActionsBtn,
  html[data-theme] body #noteTitle,
  html[data-theme] body .phone-drawer-theme,
  html[data-theme] body .clean-note-more,
  html[data-theme] body #formatBar .tool-btn,
  html[data-theme] body #formatBar #szBtn,
  html[data-theme] body #formatBar #fontSizeInput,
  html[data-theme] body #editorFooter .footer-all-notes-pill,
  html[data-theme] body #editorFooter .footer-ai-meter-pill,
  html[data-theme] body #editorFooter .doc-stats-pill {
    min-width: 40px !important;
    min-height: 40px !important;
  }
}
${END}`;
}

function ensureCssBlock() {
  let text = fs.readFileSync(cssFile, "latin1");
  const block = cssBlock();
  const at = text.indexOf(START);
  if (at >= 0) {
    const endAt = text.indexOf(END, at);
    if (endAt < 0) throw new Error("P117 start marker found without P117 end marker");
    text = text.slice(0, at) + block + text.slice(endAt + END.length);
    fs.writeFileSync(cssFile, text, "latin1");
    return "P117 CSS rewritten";
  }
  const newline = text.endsWith("\n") ? "" : "\n";
  text += newline + "\n" + block + "\n";
  fs.writeFileSync(cssFile, text, "latin1");
  return "P117 CSS appended";
}

function ensureJsLabels() {
  let text = fs.readFileSync(jsFile, "latin1");
  const patches = [
    {
      from: '<input type="text" id="setCompanionName" class="settings-control" maxlength="24" placeholder="Your name" style="min-width:130px;">',
      to: '<input type="text" id="setCompanionName" class="settings-control" maxlength="24" placeholder="Your name" aria-label="Companion name" style="min-width:130px;">',
    },
    {
      from: '<input type="time" class="settings-control" id="setNotifQuietStart" value="22:00">',
      to: '<input type="time" class="settings-control" id="setNotifQuietStart" value="22:00" aria-label="Quiet hours start">',
    },
    {
      from: '<input type="time" class="settings-control" id="setNotifQuietEnd" value="07:00">',
      to: '<input type="time" class="settings-control" id="setNotifQuietEnd" value="07:00" aria-label="Quiet hours end">',
    },
  ];
  let changed = 0;
  for (const patch of patches) {
    if (text.includes(patch.to)) continue;
    if (!text.includes(patch.from)) {
      throw new Error(`P117 could not find label target: ${patch.from.slice(0, 60)}`);
    }
    text = text.replace(patch.from, patch.to);
    changed++;
  }
  if (changed) fs.writeFileSync(jsFile, text, "latin1");
  return `P117 JS labels ${changed ? `updated (${changed})` : "already present"}`;
}

if (require.main === module) {
  console.log(ensureCssBlock());
  console.log(ensureJsLabels());
}

module.exports = { cssBlock, ensureCssBlock, ensureJsLabels };
