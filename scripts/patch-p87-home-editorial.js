/* P87 - the Home reads like an editorial desk, not a card wall.
   The markup drops the ALL CAPS eyebrow labels and the patch badge, shortens
   the welcome line, and the appended CSS turns the home into one paper sheet:
   a serif greeting set large on the page, a connected quick-action strip,
   counts on one line, flat sections divided by hairlines, and 15 / 13 px
   body text everywhere. Colours come from the workspace theme tokens, so every
   theme keeps its own paper and ink. P83/P86 assets stay unchanged. Idempotent. */
const fs = require("fs");
const CSS = "assets/paperuss-docs.css";
const JS = "assets/bundle-10.js";

let css = fs.readFileSync(CSS, "latin1");
let js = fs.readFileSync(JS, "latin1");
let changed = false;

/* ---- 1. Markup: remove the decorative eyebrows, badge and long tagline ---- */
if (!js.includes("P87 - Home editorial")) {
  const cuts = [
    '<div class="ap-dash-eyebrow">A CALM PLACE TO BEGIN</div>',
    '<span class="ap-dash-eyebrow">A SHORT USER GUIDE</span>',
    '<span class="ap-dash-eyebrow">PICK UP WHERE YOU LEFT OFF</span>',
    '<span class="ap-dash-eyebrow">MAKE TODAY YOURS</span>',
    '<span class="ap-dash-eyebrow">KEEP MOMENTUM</span>',
    '<span class="ap-dash-eyebrow">A SOUNDTRACK FOR YOUR WORK</span>',
    '<span class="ap-dash-eyebrow">APP MAINTENANCE</span>',
    '<span class="ap-dash-patch-badge">New in this update</span>',
  ];
  for (const cut of cuts) {
    if (!js.includes(cut)) {
      console.error("js: missing eyebrow span: " + cut);
      process.exit(1);
    }
    js = js.split(cut).join("");
  }
  const tagline = "<small>NOTES \xc2\xb7 PAPERS \xc2\xb7 PAGES</small>";
  if (!js.includes(tagline)) {
    console.error("js: brand tagline not found");
    process.exit(1);
  }
  js = js.split(tagline).join("<small>Notes, papers, pages</small>");
  const longLine = "A pen, a page, and a calm place to think. Your notes and papers stay on your own device.";
  if (!js.includes(longLine)) {
    console.error("js: welcome line not found");
    process.exit(1);
  }
  js = js.split(longLine).join("Your notes and papers stay on this device.");
  /* A marker that survives minification-free edits and proves the pass ran. */
  const apiMarker = "window._paperussWorkspaceDashboard=api;";
  if (!js.includes(apiMarker)) {
    console.error("js: dashboard api marker not found");
    process.exit(1);
  }
  js = js.replace(
    apiMarker,
    "/* P87 - Home editorial: eyebrows and badge removed, copy set in sentence case. */\n    " + apiMarker
  );
  changed = true;
}

/* ---- 2. CSS: one paper sheet, editorial type, flat hairline sections ---- */
const marker = "/* P87 - HOME EDITORIAL DESK";
if (!css.includes(marker)) {
  const block = `

/* P87 - HOME EDITORIAL DESK
   One paper sheet. A large serif greeting sits directly on the page, the four
   quick actions are one connected strip, counts read on one line, and every
   section is a flat block divided by a hairline. Colours are the workspace
   theme tokens (--canvas, --fg, --surface, --accent), so every theme carries
   over. Body text has three sizes only: 15 px, 13 px and the serif heading. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard {
  --dash-paper: var(--canvas, #f3f1ea) !important;
  --dash-ink: var(--fg, #17231b) !important;
  --dash-head: var(--fg, #17231b) !important;
  --dash-accent: var(--accent, #2d6a4f) !important;
  --dash-muted: var(--fg-secondary, #475569) !important;
  --dash-card: var(--surface, #fffdf8) !important;
  --dash-line: color-mix(in srgb, var(--fg, #17231b) 16%, transparent) !important;
  --dash-soft: color-mix(in srgb, var(--accent, #2d6a4f) 9%, transparent) !important;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif !important;
  font-size: 15px !important;
  -webkit-font-smoothing: antialiased;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-shell { background: var(--dash-paper) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-shell:before { display: none !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard button { transition: background-color .18s cubic-bezier(.22,1,.36,1), border-color .18s cubic-bezier(.22,1,.36,1), color .18s cubic-bezier(.22,1,.36,1), opacity .18s cubic-bezier(.22,1,.36,1) !important; }

/* Top bar: solid paper, one hairline, a strong serif wordmark. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-top {
  position: sticky !important; top: 0 !important; z-index: 20 !important;
  height: 64px !important; min-height: 64px !important;
  padding: 0 clamp(16px, 4vw, 40px) !important;
  background: var(--dash-paper) !important;
  border-bottom: 1px solid var(--dash-line) !important;
  backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
  animation: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-brand { gap: 10px !important; border-radius: 8px !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-brandmark {
  width: 30px !important; height: 30px !important; border-radius: 8px !important;
  box-shadow: none !important; background-image: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-brand strong {
  font-family: Georgia, "Iowan Old Style", "Times New Roman", serif !important;
  font-size: 21px !important; font-weight: 400 !important; letter-spacing: -.02em !important;
  line-height: 1 !important; color: var(--dash-head) !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-brand small {
  margin-top: 3px !important; font-size: 13px !important; font-weight: 500 !important;
  letter-spacing: 0 !important; text-transform: none !important; color: var(--dash-muted) !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-top-right { gap: 16px !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-date { font-size: 13px !important; color: var(--dash-muted) !important; font-variant-numeric: tabular-nums; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-continue {
  background: var(--dash-ink) !important; color: var(--dash-paper) !important;
  border: 1px solid var(--dash-ink) !important; border-radius: 10px !important;
  padding: 9px 15px !important; min-height: 40px !important;
  font-size: 13px !important; font-weight: 600 !important; letter-spacing: .01em !important;
  box-shadow: none !important; transform: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-continue:hover { opacity: .86 !important; transform: none !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-continue span { margin-left: 4px !important; }

/* Page column. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-main {
  width: min(1040px, calc(100% - 48px)) !important;
  margin: 0 auto !important;
  padding: clamp(28px, 4.5vw, 56px) 0 150px !important;
}

/* Greeting set directly on the paper, no banner card, no ornament. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-welcome {
  display: block !important; position: relative !important;
  min-height: 0 !important; margin: 0 !important;
  padding: 0 0 clamp(20px, 2.6vw, 30px) !important;
  border: 0 !important; border-bottom: 1px solid var(--dash-line) !important;
  border-radius: 0 !important; overflow: visible !important;
  background: transparent !important; background-image: none !important;
  color: var(--dash-ink) !important; box-shadow: none !important;
  animation: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-welcome-art { display: none !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-welcome h1 {
  margin: 0 0 14px !important;
  font-family: Georgia, "Iowan Old Style", "Times New Roman", serif !important;
  font-size: clamp(44px, 6.6vw, 80px) !important; font-weight: 400 !important;
  line-height: .96 !important; letter-spacing: -.035em !important;
  color: var(--dash-head) !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-welcome p {
  margin: 0 !important; max-width: 46ch !important;
  font-size: 15px !important; line-height: 1.55 !important; color: var(--dash-muted) !important;
}

/* Quick actions: one connected strip, four equal columns, hairline dividers. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick {
  display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  gap: 0 !important; margin: 24px 0 0 !important;
  background: var(--dash-card) !important; border: 1px solid var(--dash-line) !important;
  border-radius: 14px !important; overflow: hidden !important; box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button {
  display: flex !important; align-items: center !important; gap: 12px !important;
  min-height: 78px !important; margin: 0 !important; padding: 14px 16px !important;
  background: transparent !important; border: 0 !important; border-left: 1px solid var(--dash-line) !important;
  border-radius: 0 !important; box-shadow: none !important; text-align: left !important;
  color: var(--dash-ink) !important; transform: none !important; animation: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button:first-child { border-left: 0 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button:hover { background: color-mix(in srgb, var(--dash-ink) 5%, transparent) !important; box-shadow: none !important; transform: none !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button:active { background: color-mix(in srgb, var(--dash-ink) 9%, transparent) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button > span:last-child { display: block !important; min-width: 0 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-action-icon {
  width: 34px !important; height: 34px !important; flex: none !important;
  border-radius: 9px !important; background: var(--dash-soft) !important; background-image: none !important;
  color: var(--dash-accent) !important; font-size: 16px !important; font-weight: 500 !important;
  box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick strong { display: block !important; font-size: 15px !important; font-weight: 600 !important; line-height: 1.3 !important; color: var(--dash-head) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick small { display: block !important; margin-top: 2px !important; font-size: 13px !important; font-weight: 400 !important; line-height: 1.35 !important; color: var(--dash-muted) !important; white-space: normal !important; }

/* Counts: one typographic line under the strip. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-stats {
  display: flex !important; flex-wrap: wrap !important; align-items: baseline !important;
  gap: 6px 28px !important; margin: 18px 0 0 !important; padding: 0 !important;
  border: 0 !important; background: transparent !important; box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-stats article {
  display: inline-flex !important; align-items: baseline !important; gap: 7px !important;
  margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important;
  background: transparent !important; box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-stats article::after { content: none !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-stats article strong {
  font: 400 22px/1 Georgia, "Iowan Old Style", "Times New Roman", serif !important;
  font-variant-numeric: tabular-nums !important; color: var(--dash-head) !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-stats article small { margin: 0 !important; font-size: 13px !important; font-weight: 400 !important; color: var(--dash-muted) !important; }

/* Sections: flat blocks divided by hairlines, no card boxes. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-grid {
  display: grid !important; grid-template-columns: minmax(0, 1.2fr) minmax(0, .85fr) !important;
  gap: 0 clamp(28px, 4vw, 52px) !important; margin-top: clamp(26px, 3.4vw, 40px) !important;
  align-items: start !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-side-stack { display: grid !important; grid-template-columns: 1fr !important; gap: 0 !important; margin: 0 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-card {
  margin: 0 !important; padding: 20px 0 16px !important;
  background: transparent !important; border: 0 !important; border-top: 1px solid var(--dash-line) !important;
  border-radius: 0 !important; box-shadow: none !important; color: var(--dash-ink) !important;
  animation: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-recent-card,
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-side-stack > .ap-dash-card:first-child { border-top: 0 !important; padding-top: 0 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-grid > .ap-dash-update-card,
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-grid > .ap-dash-guide { grid-column: 1 / -1 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-card-head { align-items: baseline !important; gap: 12px !important; margin: 0 0 8px !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-card-head h2 {
  margin: 0 !important;
  font-family: Georgia, "Iowan Old Style", "Times New Roman", serif !important;
  font-size: clamp(21px, 2vw, 25px) !important; font-weight: 400 !important;
  line-height: 1.12 !important; letter-spacing: -.02em !important; color: var(--dash-head) !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-card-head > button:not(.ap-dash-round) {
  padding: 8px 0 !important; min-height: 36px !important;
  border: 0 !important; background: transparent !important; border-radius: 0 !important;
  color: var(--dash-accent) !important; font-size: 13px !important; font-weight: 600 !important; letter-spacing: .01em !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-card-head > button:not(.ap-dash-round):hover { opacity: .75 !important; background: transparent !important; transform: none !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-round {
  width: 34px !important; height: 34px !important; min-height: 34px !important; border-radius: 9px !important;
  border: 1px solid var(--dash-line) !important; background: var(--dash-card) !important;
  color: var(--dash-ink) !important; font-size: 15px !important; box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-round:hover { background: var(--dash-soft) !important; border-color: var(--dash-accent) !important; transform: none !important; }

/* Rows: recent notes, agenda, projects. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-recent {
  gap: 12px !important; padding: 12px 0 !important;
  border: 0 !important; border-top: 1px solid var(--dash-line) !important; border-radius: 0 !important;
  background: transparent !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-recent:first-child { border-top: 0 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-recent:hover { background: color-mix(in srgb, var(--dash-ink) 4%, transparent) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-note-icon {
  width: 32px !important; height: 38px !important; border-radius: 6px !important;
  background: var(--dash-soft) !important; border: 0 !important; color: var(--dash-accent) !important;
  font-size: 15px !important; box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-recent strong { font-size: 15px !important; font-weight: 600 !important; color: var(--dash-head) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-recent small { margin-top: 3px !important; font-size: 13px !important; color: var(--dash-muted) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-mini {
  width: 34px !important; height: 34px !important; border: 0 !important; border-radius: 8px !important;
  background: transparent !important; color: var(--dash-muted) !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-mini:hover { background: var(--dash-soft) !important; color: var(--dash-head) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-mini.danger:hover { background: color-mix(in srgb, #b42318 12%, transparent) !important; color: #b42318 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-card-footer {
  justify-content: space-between !important; margin: 4px 0 0 !important; padding: 14px 0 !important;
  min-height: 44px !important; border: 0 !important; border-top: 1px solid var(--dash-line) !important;
  border-radius: 0 !important; background: transparent !important;
  color: var(--dash-accent) !important; font-size: 13px !important; font-weight: 600 !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-card-footer:hover { background: transparent !important; opacity: .75 !important; transform: none !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-agenda-row,
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-project {
  gap: 12px !important; padding: 12px 0 !important;
  border: 0 !important; border-top: 1px solid var(--dash-line) !important; border-radius: 0 !important;
  background: transparent !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-agenda-row:first-child,
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-project:first-child { border-top: 0 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-agenda-row strong,
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-project strong { font-size: 15px !important; font-weight: 600 !important; color: var(--dash-head) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-agenda-row small,
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-project small { font-size: 13px !important; color: var(--dash-muted) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-time { font-size: 13px !important; color: var(--dash-muted) !important; font-variant-numeric: tabular-nums !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-project b { font-size: 13px !important; font-weight: 600 !important; color: var(--dash-head) !important; font-variant-numeric: tabular-nums; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-empty { padding: 16px 0 !important; font-size: 13px !important; line-height: 1.5 !important; color: var(--dash-muted) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-empty-art { color: var(--dash-muted) !important; opacity: .65 !important; }

/* Maintenance, release notes and the guide. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-update-card { gap: 12px 16px !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-update-icon {
  width: 38px !important; height: 38px !important; border-radius: 10px !important;
  background: var(--dash-soft) !important; color: var(--dash-accent) !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-update-card h2 { margin: 0 !important; font-family: Georgia, "Iowan Old Style", "Times New Roman", serif !important; font-size: clamp(21px, 2vw, 25px) !important; font-weight: 400 !important; line-height: 1.12 !important; letter-spacing: -.02em !important; color: var(--dash-head) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-update-copy p { font-size: 13px !important; line-height: 1.5 !important; color: var(--dash-muted) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-check-update {
  border: 1px solid var(--dash-line) !important; background: var(--dash-card) !important;
  color: var(--dash-head) !important; border-radius: 9px !important;
  padding: 9px 13px !important; min-height: 40px !important;
  font-size: 13px !important; font-weight: 600 !important; box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-apply-update {
  border: 1px solid var(--dash-ink) !important; background: var(--dash-ink) !important;
  color: var(--dash-paper) !important; border-radius: 9px !important;
  padding: 9px 13px !important; min-height: 40px !important;
  font-size: 13px !important; font-weight: 600 !important; box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-patch {
  margin-top: 12px !important; padding: 14px 16px !important;
  border: 1px solid var(--dash-line) !important; border-radius: 12px !important;
  background: var(--dash-soft) !important; box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-patch strong { font-family: inherit !important; font-size: 15px !important; font-weight: 600 !important; color: var(--dash-head) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-patch small,
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-patch li { font-size: 13px !important; line-height: 1.55 !important; color: var(--dash-muted) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-patch-open { font-size: 13px !important; font-weight: 600 !important; color: var(--dash-accent) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-item {
  padding: 4px 14px !important; border: 0 !important; border-left: 1px solid var(--dash-line) !important;
  border-radius: 0 !important; background: transparent !important; box-shadow: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-item:first-child { border-left: 0 !important; padding-left: 0 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-item:last-child { padding-right: 0 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-icon {
  width: 34px !important; height: 34px !important; border: 0 !important; border-radius: 9px !important;
  background: var(--dash-soft) !important; color: var(--dash-accent) !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-item strong { font-size: 15px !important; font-weight: 600 !important; line-height: 1.3 !important; color: var(--dash-head) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-item p { font-size: 13px !important; line-height: 1.5 !important; color: var(--dash-muted) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-dot { border: 1px solid var(--dash-line) !important; background: transparent !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-dot.is-active { background: var(--dash-accent) !important; border-color: var(--dash-accent) !important; }

/* The music pill: flat paper, hairline, ink play button. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-card {
  background: var(--dash-card) !important; border: 1px solid var(--dash-line) !important;
  border-radius: 12px !important; box-shadow: 0 8px 24px color-mix(in srgb, var(--dash-ink) 12%, transparent) !important;
  backdrop-filter: none !important; -webkit-backdrop-filter: none !important;
}
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-card:after { display: none !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-card:hover { transform: translateX(-50%) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-art { background: var(--dash-soft) !important; border: 0 !important; color: var(--dash-accent) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-orbit { display: none !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-copy h2 { font: 600 13px/1.3 Inter, ui-sans-serif, system-ui, sans-serif !important; color: var(--dash-head) !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-player-controls button { color: var(--dash-ink) !important; background: transparent !important; border: 0 !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-player-controls .ap-dash-play { background: var(--dash-ink) !important; color: var(--dash-paper) !important; border-radius: 50% !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-open { color: var(--dash-ink) !important; border: 1px solid var(--dash-line) !important; background: transparent !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-music-hide { color: var(--dash-muted) !important; }

/* Footer: one quiet line. */
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-footer {
  display: flex !important; flex-wrap: wrap !important; justify-content: space-between !important; gap: 6px 24px !important;
  margin-top: 28px !important; padding-top: 18px !important;
  border-top: 1px solid var(--dash-line) !important;
  font-size: 13px !important; color: var(--dash-muted) !important;
}

html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-patch .ap-dash-patch-open { margin-top: 4px !important; padding: 6px 0 !important; border: 0 !important; border-radius: 0 !important; background: transparent !important; }
html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-patch.is-compact .ap-dash-patch-open strong { font: 600 15px/1.3 Inter, ui-sans-serif, system-ui, sans-serif !important; color: var(--dash-head) !important; }

@media (max-width: 640px) {
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-top { height: 60px !important; min-height: 60px !important; padding: 0 18px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-brandmark { width: 28px !important; height: 28px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-brand strong { font-size: 20px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-brand small { font-size: 13px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-continue { min-height: 40px !important; padding: 9px 12px !important; border-radius: 9px !important; font-size: 13px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-main { width: calc(100% - 36px) !important; padding: 22px 0 170px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-welcome { padding-bottom: 18px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-welcome h1 { margin-bottom: 12px !important; font-size: clamp(38px, 11.5vw, 54px) !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; margin-top: 20px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button { min-height: 72px !important; gap: 10px !important; padding: 12px 13px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button:nth-child(1),
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button:nth-child(3) { border-left: 0 !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button:nth-child(2),
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button:nth-child(4) { border-left: 1px solid var(--dash-line) !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button:nth-child(3),
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-quick > button:nth-child(4) { border-top: 1px solid var(--dash-line) !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-action-icon { width: 32px !important; height: 32px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-stats { gap: 4px 20px !important; margin-top: 16px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-stats article strong { font-size: 20px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-grid { display: block !important; margin-top: 26px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-side-stack { display: block !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-card { padding: 18px 0 14px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-recent-card { padding-top: 0 !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-card-head h2 { font-size: 22px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-update-card h2 { font-size: 22px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-recent { padding: 12px 0 !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-mini { width: 40px !important; height: 40px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-agenda-row,
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-project { padding: 13px 0 !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-item { border-left: 0 !important; border-top: 1px solid var(--dash-line) !important; padding: 12px 0 !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-item:first-child { border-top: 0 !important; padding-top: 0 !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-item:last-child { padding-right: 0 !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-guide-page { gap: 12px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-footer { justify-content: flex-start !important; margin-top: 22px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-note-card { min-height: 44px !important; }
}

@media (hover: none), (pointer: coarse) {
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-mini { width: 44px !important; height: 44px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-round { width: 40px !important; height: 40px !important; min-height: 40px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-continue,
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-check-update,
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-apply-update { min-height: 44px !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-recent-actions { opacity: 1 !important; }
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard .ap-dash-project-actions { opacity: 1 !important; }
}

@media (prefers-reduced-motion: reduce) {
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard,
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard *,
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard *::before,
  html[data-theme] body #apWorkspaceDashboard.ap-dashboard *::after {
    animation: none !important;
    transition: none !important;
    scroll-behavior: auto !important;
  }
}
`;
  css = css + block;
  changed = true;
}

if (changed) {
  fs.writeFileSync(CSS, css, "latin1");
  fs.writeFileSync(JS, js, "latin1");
  console.log("P87 applied: Home editorial desk");
} else {
  console.log("P87 already applied");
}
