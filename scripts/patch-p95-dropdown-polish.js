/* P95 - toolbar dropdown polish.

   One light, readable panel for every editor toolbar dropdown, in every
   theme and on every viewport. Portaled panels sit on body, so they define
   their own tokens from --fg and --accent. The font size button gets an
   explicit open tint. On phones every panel docks as one bottom sheet.

   Idempotent, latin1. Rewrites one marked CSS block. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(cssFile, "latin1");

const PANELS = [
  "#paraStyleDropdown",
  "#fontStyleDropdown",
  "#szDropdown",
  "#hlDropdown",
  "#textEffectsDropdown",
  "#alignDropdown",
  "#lineSpacingDropdown",
  "#insertDropdown",
  "#listsDropdown",
  "#tableGridPicker",
  ".itb-dropdown-panel",
];
const PHONE_PANELS = [...PANELS, "#textColorDropdown"];

const sel = (items) => items.map((s) => `html[data-theme] body ${s}`).join(",\n");

const ROWS = [
  "#paraStyleDropdown .ps-opt",
  "#lineSpacingDropdown .ls-opt",
  "#szDropdown .sz-opt",
  "#insertDropdown .insert-opt",
  "#alignDropdown .align-opt",
  "#listsDropdown .tool-btn",
  "#insertDropdown .toolbar-insert-item",
  "#insertDropdown .tbl-picker .tool-btn",
  ".itb-dropdown-panel .itb-drop-opt",
];
const ROWS_ACTIVE = [
  "#paraStyleDropdown .ps-opt",
  "#lineSpacingDropdown .ls-opt",
  "#szDropdown .sz-opt",
  "#alignDropdown .align-opt",
  "#listsDropdown .tool-btn",
  ".itb-dropdown-panel .itb-drop-opt",
];
const ROWS_FOCUS = [
  "#paraStyleDropdown .ps-opt",
  "#lineSpacingDropdown .ls-opt",
  "#szDropdown .sz-opt",
  "#insertDropdown .insert-opt",
  "#alignDropdown .align-opt",
  "#listsDropdown .tool-btn",
  ".itb-dropdown-panel .itb-drop-opt",
];
const ROWS_BOX = [
  "#paraStyleDropdown .ps-opt",
  "#lineSpacingDropdown .ls-opt",
  "#szDropdown .sz-opt",
  "#insertDropdown .insert-opt",
  ".itb-dropdown-panel .itb-drop-opt",
];

const ACCENT_INK = "var(--tb-accent-ink, var(--accent, #517153))";

const block = `/* P95 - TOOLBAR DROPDOWN POLISH
   One light, readable panel for every editor toolbar dropdown, in every
   theme and on every viewport. Panels define their own tokens from --fg and
   --accent because they are portaled to body. The font size button gets an
   explicit open tint. On phones every panel docks as one bottom sheet. */
${sel(PANELS)} {
  --tb-line: color-mix(in srgb, var(--fg, #0f172a) 9%, transparent);
  --tb-line-soft: color-mix(in srgb, var(--fg, #0f172a) 7%, transparent);
  --tb-plate-hover: color-mix(in srgb, var(--fg, #0f172a) 8%, transparent);
  --tb-accent-soft: color-mix(in srgb, var(--accent, #517153) 12%, transparent);
  --tb-ring: color-mix(in srgb, var(--accent, #517153) 20%, transparent);
  background: var(--surface, #ffffff) !important;
  color: var(--fg, #0f172a) !important;
  border: 1px solid var(--tb-line) !important;
  border-radius: 12px !important;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .05), 0 10px 24px -8px rgba(0, 0, 0, .12) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
}
html[data-theme] body #tableGridPicker {
  padding: 12px !important;
}
html[data-theme] body .itb-dropdown-panel {
  padding: 6px !important;
  gap: 1px !important;
}

  /* Menu rows: one ghost row in every menu. */
${sel(ROWS)} {
  border-radius: 8px !important;
  border: 0 !important;
  color: var(--fg, #0f172a) !important;
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  transition: background-color .16s cubic-bezier(.22, 1, .36, 1), color .16s cubic-bezier(.22, 1, .36, 1) !important;
}
${sel(ROWS_BOX)} {
  min-height: 36px !important;
  padding: 8px 10px !important;
}
${sel(ROWS.map((s) => `${s}:hover`))} {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
${sel(ROWS_ACTIVE.map((s) => `${s}.active`))} {
  background: var(--tb-accent-soft) !important;
  color: ${ACCENT_INK} !important;
}
${sel(ROWS_FOCUS.map((s) => `${s}:focus-visible`))} {
  outline: none !important;
  box-shadow: 0 0 0 3px var(--tb-ring) !important;
}

  /* Quiet sublines, section labels and dividers. */
${sel(["#paraStyleDropdown .ps-sub", "#lineSpacingDropdown .ls-hint", ".itb-dropdown-panel .itb-drop-hint"])} {
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 400 !important;
  color: var(--fg-muted, #64748b) !important;
}
${sel([
  "#lineSpacingDropdown .ls-header",
  "#fontStyleDropdown .font-picker-section-label",
  "#textEffectsDropdown .effects-picker-head",
  "#textEffectsDropdown .itb-dropdown-header",
  ".itb-dropdown-panel .itb-dropdown-header",
  "#listsDropdown .toolbar-menu-label",
  "#insertDropdown .insert-section-label",
])} {
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
  color: var(--fg-muted, #64748b) !important;
}
html[data-theme] body #listsDropdown .toolbar-menu-shortcut {
  font-size: 13px !important;
  color: var(--fg-muted, #64748b) !important;
}
html[data-theme] body #listsDropdown .toolbar-menu-divider {
  background: var(--tb-line-soft) !important;
}

  /* Active-row sublines, labels and keys use secondary ink. */
${sel([
  "#paraStyleDropdown .ps-opt.active .ps-sub",
  "#lineSpacingDropdown .ls-opt.active .ls-hint",
  "#listsDropdown .tool-btn.active .toolbar-menu-shortcut",
  "#fontStyleDropdown .font-family-option.active .font-family-option-meta",
])} {
  color: var(--fg-secondary, #475569) !important;
}
${sel([
  "#textColorDropdown .color-picker-label",
  "#textColorDropdown #textColorContrastHint:not(.warn)",
  ".hl-dropdown .hl-swatch.hl-none",
  ".itb-dropdown-panel .itb-drop-kbd",
])} {
  color: var(--fg-secondary, #475569) !important;
}

  /* Font picker, text effects and table grid details. */
html[data-theme] body #fontStyleDropdown .font-picker-actions {
  background: var(--surface, #ffffff) !important;
  border-top: 1px solid var(--tb-line-soft) !important;
}
html[data-theme] body #textEffectsDropdown .effects-picker-head {
  border-bottom-color: var(--tb-line-soft) !important;
}
html[data-theme] body #textEffectsDropdown .text-effect-card {
  border-radius: 8px !important;
  color: var(--fg, #0f172a) !important;
  transition: background-color .16s cubic-bezier(.22, 1, .36, 1), color .16s cubic-bezier(.22, 1, .36, 1) !important;
}
html[data-theme] body #textEffectsDropdown .text-effect-card:hover {
  background: var(--tb-plate-hover) !important;
}
html[data-theme] body #textEffectsDropdown .text-effect-card.active {
  background: var(--tb-accent-soft) !important;
  color: ${ACCENT_INK} !important;
  box-shadow: none !important;
}
${sel([
  "#paraStyleDropdown .ps-opt.active .ps-title",
  "#fontStyleDropdown .font-family-option.active",
])} {
  color: ${ACCENT_INK} !important;
}
html[data-theme] body #textEffectsDropdown .effects-track-btn.active,
html[data-theme] body #textEffectsDropdown .effects-case-btn.active {
  background: var(--tb-accent-soft) !important;
  border-color: transparent !important;
  color: ${ACCENT_INK} !important;
}
html[data-theme] body #tableGridPicker .tgp-label {
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  color: var(--fg-muted, #64748b) !important;
}
html[data-theme] body #tableGridPicker .tgp-cell {
  border-color: var(--tb-line) !important;
  background: color-mix(in srgb, var(--fg, #0f172a) 4%, transparent) !important;
}
html[data-theme] body #tableGridPicker .tgp-cell.hl {
  background: var(--accent, #517153) !important;
  border-color: var(--accent, #517153) !important;
}

  /* Font size trigger: the open tint must beat the three-id P89 #szBtn rule. */
html[data-theme] body #editor #formatBar #szBtn[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  color: ${ACCENT_INK} !important;
}

  /* Phone: every toolbar dropdown docks as one light bottom sheet. */
@media (max-width: 640px) {
  ${sel(PHONE_PANELS)} {
    position: fixed !important;
    left: 8px !important;
    right: 8px !important;
    top: auto !important;
    bottom: calc(8px + env(safe-area-inset-bottom, 0px)) !important;
    width: auto !important;
    min-width: 0 !important;
    max-width: none !important;
    max-height: min(70dvh, 620px) !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
    border-radius: 18px !important;
    padding: 12px 14px calc(14px + env(safe-area-inset-bottom, 0px)) !important;
    box-shadow: 0 -10px 34px rgba(0, 0, 0, .16) !important;
    z-index: 600 !important;
  }
  html[data-theme] body #tableGridPicker .tgp-grid {
    grid-template-columns: repeat(6, 30px) !important;
    gap: 5px !important;
    justify-content: center !important;
  }
  html[data-theme] body #tableGridPicker .tgp-cell {
    width: 30px !important;
    height: 30px !important;
  }
  html[data-theme] body #tableGridPicker .tgp-label {
    text-align: center !important;
  }
  html[data-theme] body #insertDropdown {
    flex-wrap: nowrap !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  ${sel(PHONE_PANELS)},
  ${PHONE_PANELS.map((s) => `html[data-theme] body ${s} *`).join(",\n  ")} {
    transition: none !important;
    animation: none !important;
  }
}
/* END P95 */`;

const start = css.indexOf("/* P95 - TOOLBAR DROPDOWN POLISH");
if (start >= 0) {
  const endMarker = css.indexOf("/* END P95 */", start);
  const nextBlock = css.indexOf("\n/* ", start + 10);
  const end = endMarker >= 0 && (nextBlock < 0 || endMarker <= nextBlock + 1)
    ? endMarker + "/* END P95 */".length
    : nextBlock >= 0 ? nextBlock : css.length;
  css = css.slice(0, start) + block + css.slice(end);
} else {
  css = css.replace(/\s*$/, "\n\n") + block + "\n";
}
fs.writeFileSync(cssFile, css, "latin1");
console.log("P95 CSS block written");
