/* P94 - the light workshop surfaces.

   The other editing toolbars join the light workshop toolbar: the Canopy
   ribbon, the Foliage toolbar, the image toolbar and batch bar, the table
   toolbar and its menus, the floating page setup (print) bar and its popovers,
   and the shape/text box and page furniture toolbars. They share one ghost
   control language: a sheet-white surface, borderless pills, soft ink hovers,
   an accent tint for active and open controls, quiet 1 x 16 hairlines and a
   soft shadow on floating bars. Colours come from the P88 editor tokens and
   the P93 toolbar tokens, so every theme carries over.

   Idempotent, latin1. Rewrites one marked CSS block. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(cssFile, "latin1");

const block = `/* P94 - LIGHT WORKSHOP SURFACES
   The other editing toolbars join the light workshop toolbar: Canopy ribbon,
   Foliage toolbar, image toolbar and batch bar, table toolbar and menus,
   floating page setup (print) bar and popovers, object and page furniture
   toolbars. One white surface, ghost pills, soft ink hovers, accent tint for
   active and open controls, quiet hairlines, soft floating shadow. */
html[data-theme] body #canopyWebRibbon,
html[data-theme] body #canopyBlogBar,
html[data-theme] body #foliageToolbar,
html[data-theme] body #imgToolbar,
html[data-theme] body #foliageImageToolbar,
html[data-theme] body #imgBatchBar,
html[data-theme] body #tblTools,
html[data-theme] body .tbl-submenu,
html[data-theme] body .tbl-color-dropdown,
html[data-theme] body #paperussPrintSetupBar,
html[data-theme] body .paperuss-print-setup-pop,
html[data-theme] body #paperussObjectToolbar,
html[data-theme] body .pf-toolbar {
  --tb-plate-hover: color-mix(in srgb, var(--fg, #0f172a) 8%, transparent);
  --tb-accent-soft: color-mix(in srgb, var(--accent, #517153) 12%, transparent);
  --tb-line: color-mix(in srgb, var(--fg, #0f172a) 9%, transparent);
  --tb-line-soft: color-mix(in srgb, var(--fg, #0f172a) 7%, transparent);
  --tb-ring: color-mix(in srgb, var(--accent, #517153) 20%, transparent);
  --tb-edge: color-mix(in srgb, var(--accent, #517153) 55%, transparent);
  --tb-font: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif);
  --tb-transition: background-color .16s cubic-bezier(.22, 1, .36, 1), color .16s cubic-bezier(.22, 1, .36, 1), box-shadow .16s cubic-bezier(.22, 1, .36, 1);
  --tb-dock-shadow: 0 1px 2px rgba(0, 0, 0, .05), 0 10px 24px -8px rgba(0, 0, 0, .12);
}

/* Shared dock surface for the floating toolbars. */
html[data-theme] body #imgToolbar.img-toolbar,
html[data-theme] body #foliageImageToolbar.img-toolbar,
html[data-theme] body #tblTools.tbl-tools,
html[data-theme] body #paperussPrintSetupBar.paperuss-print-setup,
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar,
html[data-theme] body .pf-toolbar {
  gap: 2px !important;
  border: 1px solid var(--tb-line) !important;
  border-radius: 14px !important;
  background: var(--surface, #ffffff) !important;
  box-shadow: var(--tb-dock-shadow) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  font-family: var(--tb-font) !important;
  outline: none !important;
}

/* Shared surface for the toolbar menus and the page setup popovers. */
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-panel,
html[data-theme] body .tbl-submenu,
html[data-theme] body .paperuss-print-setup-pop {
  padding: 5px !important;
  gap: 1px !important;
  border: 1px solid var(--tb-line) !important;
  border-radius: 12px !important;
  box-shadow: var(--tb-dock-shadow) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  font-family: var(--tb-font) !important;
}

/* Shared ghost control base: one borderless pill in every toolbar. */
html[data-theme] body #canopyWebRibbon .cw-segment button,
html[data-theme] body #canopyWebRibbon .cw-tool,
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-btn,
html[data-theme] body #canopyBlogBar .cb-seg-btn,
html[data-theme] body #canopyBlogBar .cb-action-btn,
html[data-theme] body #foliageToolbar .foliage-tool,
html[data-theme] body .img-toolbar button,
html[data-theme] body #imgBatchBar button,
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn,
html[data-theme] body .pf-toolbar button {
  border: 1px solid transparent !important;
  border-radius: 10px !important;
  background: transparent !important;
  color: var(--fg-secondary, #475569) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  box-shadow: none !important;
  transition: var(--tb-transition) !important;
}

  /* Canopy ribbon: a quiet sheet-white strip with the same ghost controls. */
html[data-theme] body #canopyWebRibbon {
  padding: 0 !important;
  gap: 0 !important;
  background: var(--ed-sheet, var(--paper-bg, var(--surface, #ffffff))) !important;
  border-bottom: 1px solid var(--tb-line-soft) !important;
  box-shadow: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  font-family: var(--tb-font) !important;
}
html[data-theme] body #canopyWebRibbon .cw-ribbon-primary-row {
  min-height: 48px !important;
  padding: 6px 16px !important;
  gap: 2px !important;
  border-bottom: 0 !important;
}
html[data-theme] body #canopyWebRibbon .cw-ribbon-second-row {
  min-height: 38px !important;
  padding: 4px 16px !important;
  gap: 6px !important;
  background: transparent !important;
  border-top: 1px solid var(--tb-line-soft) !important;
}
html[data-theme] body #canopyWebRibbon .cw-brand {
  gap: 5px !important;
  padding: 0 6px 0 2px !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0 !important;
  color: var(--accent, #517153) !important;
}
html[data-theme] body #canopyWebRibbon .cw-brand-icon {
  width: 22px !important;
  height: 22px !important;
  border-radius: 6px !important;
  background: var(--tb-accent-soft) !important;
  color: var(--accent, #517153) !important;
}
html[data-theme] body #canopyWebRibbon .cw-segment {
  padding: 0 !important;
  gap: 2px !important;
  border: 1px solid transparent !important;
  border-radius: 10px !important;
  background: transparent !important;
  box-shadow: none !important;
}
html[data-theme] body #canopyWebRibbon .cw-segment button,
html[data-theme] body #canopyWebRibbon .cw-tool,
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-btn {
  height: 34px !important;
  padding: 0 9px !important;
  gap: 5px !important;
  line-height: 1 !important;
}
html[data-theme] body #canopyWebRibbon .cw-segment button:hover:not(.active),
html[data-theme] body #canopyWebRibbon .cw-tool:hover:not(.active),
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-btn:hover {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #canopyWebRibbon .cw-segment button.active,
html[data-theme] body #canopyWebRibbon .cw-tool.active,
html[data-theme] body #canopyWebRibbon .cw-tool[aria-expanded="true"],
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-wrap.open .cw-ribbon-dropdown-btn,
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-btn[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
  box-shadow: none !important;
}
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-panel {
  background: var(--ed-sheet, var(--surface, #ffffff)) !important;
}
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-item {
  height: 34px !important;
  padding: 0 10px !important;
  border-radius: 8px !important;
  color: var(--fg, #0f172a) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  transition: var(--tb-transition) !important;
}
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-item:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-divider {
  background: var(--tb-line-soft) !important;
}
html[data-theme] body #canopyWebRibbon .cw-shelf-tabs {
  padding: 0 !important;
  gap: 2px !important;
  border: 1px solid transparent !important;
  border-radius: 10px !important;
  background: transparent !important;
  box-shadow: none !important;
}
html[data-theme] body #canopyWebRibbon .cw-shelf-tab {
  height: 28px !important;
  padding: 0 9px !important;
  border-radius: 8px !important;
  background: transparent !important;
  color: var(--fg-secondary, #475569) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  box-shadow: none !important;
  transition: var(--tb-transition) !important;
}
html[data-theme] body #canopyWebRibbon .cw-shelf-tab:hover:not(.active) {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #canopyWebRibbon .cw-shelf-tab.active {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
  box-shadow: none !important;
}
html[data-theme] body #canopyWebRibbon .cw-shelf-label {
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
  color: var(--fg-muted, #64748b) !important;
}
html[data-theme] body #canopyWebRibbon .cw-shelf-pill {
  height: 28px !important;
  padding: 0 9px !important;
  border: 1px solid transparent !important;
  border-radius: 8px !important;
  background: transparent !important;
  color: var(--fg-secondary, #475569) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  transform: none !important;
  box-shadow: none !important;
  transition: var(--tb-transition) !important;
}
html[data-theme] body #canopyWebRibbon .cw-shelf-pill:hover:not(.active) {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
  color: var(--fg, #0f172a) !important;
  transform: none !important;
}
html[data-theme] body #canopyWebRibbon .cw-shelf-pill.active {
  background: var(--tb-accent-soft) !important;
  border-color: transparent !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
  box-shadow: none !important;
  transform: none !important;
}
html[data-theme] body #canopyWebRibbon .cw-toggle-deck-btn {
  height: 28px !important;
  padding: 0 9px !important;
  border: 1px solid transparent !important;
  border-radius: 8px !important;
  background: transparent !important;
  color: var(--fg-secondary, #475569) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
}
html[data-theme] body #canopyWebRibbon .cw-toggle-deck-btn:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #canopyWebRibbon #cwPublishBlogBtn {
  height: 34px !important;
  padding: 0 12px !important;
  border: 1px solid transparent !important;
  border-radius: 10px !important;
  background: var(--accent, #517153) !important;
  color: var(--accent-fg, #ffffff) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  box-shadow: none !important;
}
html[data-theme] body #canopyWebRibbon #cwPublishBlogBtn:hover {
  background: var(--accent-emphasis, var(--accent, #517153)) !important;
  color: var(--accent-fg, #ffffff) !important;
}

  /* Canopy Live Blog bar: the visible Canopy ribbon in the current Blog view. */
html[data-theme] body #canopyBlogBar {
  padding: 6px 16px !important;
  gap: 8px !important;
  min-height: 48px !important;
  border-bottom: 1px solid var(--tb-line-soft) !important;
  background: var(--ed-sheet, var(--paper-bg, var(--surface, #ffffff))) !important;
  color: var(--fg, #0f172a) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
}
html[data-theme] body #canopyBlogBar .cb-brand {
  gap: 6px !important;
  color: var(--fg, #0f172a) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
}
html[data-theme] body #canopyBlogBar .cb-brand svg {
  color: var(--accent, #517153) !important;
}
html[data-theme] body #canopyBlogBar .cb-seg {
  padding: 2px !important;
  gap: 2px !important;
  border: 1px solid transparent !important;
  border-radius: 12px !important;
  background: transparent !important;
}
html[data-theme] body #canopyBlogBar .cb-seg-btn {
  height: 30px !important;
  padding: 0 10px !important;
  gap: 5px !important;
  border-radius: 9px !important;
}
html[data-theme] body #canopyBlogBar .cb-seg-btn:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #canopyBlogBar .cb-seg-btn.active {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
  box-shadow: none !important;
}
html[data-theme] body #canopyBlogBar .cb-action-btn {
  height: 34px !important;
  padding: 0 11px !important;
  gap: 5px !important;
}
html[data-theme] body #canopyBlogBar .cb-action-btn:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #canopyBlogBar .cb-action-btn.is-primary {
  background: var(--accent, #517153) !important;
  border-color: transparent !important;
  color: var(--accent-fg, #ffffff) !important;
}
html[data-theme] body #canopyBlogBar .cb-action-btn.is-primary:hover {
  background: var(--accent-emphasis, var(--accent, #517153)) !important;
  color: var(--accent-fg, #ffffff) !important;
}
html[data-theme] body #canopyBlogBar .cb-action-btn.is-published {
  background: var(--tb-accent-soft) !important;
  border-color: transparent !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
}

  /* Foliage toolbar: the same sheet-white strip and ghost tool pills. */
html[data-theme] body #foliageToolbar {
  min-height: 48px !important;
  padding: 6px 16px !important;
  gap: 2px !important;
  background: var(--ed-sheet, var(--paper-bg, var(--surface, #ffffff))) !important;
  border-bottom: 1px solid var(--tb-line-soft) !important;
  box-shadow: none !important;
  font-family: var(--tb-font) !important;
}
html[data-theme] body #foliageToolbar::before {
  height: 34px !important;
  padding: 0 6px 0 2px !important;
  border-radius: 0 !important;
  background: transparent !important;
  color: var(--accent, #517153) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
}
html[data-theme] body #foliageToolbar .foliage-tool {
  height: 34px !important;
  padding: 0 9px !important;
  gap: 5px !important;
  line-height: 1 !important;
}
html[data-theme] body #foliageToolbar .foliage-tool:hover:not(.primary):not(.active) {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #foliageToolbar .foliage-tool.active,
html[data-theme] body #foliageToolbar .foliage-tool.foliage-tool-active,
html[data-theme] body #foliageToolbar .foliage-tool.foliage-layers-active,
html[data-theme] body #foliageToolbar .foliage-tool[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
  box-shadow: none !important;
}
html[data-theme] body #foliageToolbar .foliage-tool.primary {
  background: var(--accent, #517153) !important;
  border-color: transparent !important;
  color: var(--accent-fg, #ffffff) !important;
}
html[data-theme] body #foliageToolbar .foliage-tool.primary:hover {
  background: var(--accent-emphasis, var(--accent, #517153)) !important;
  color: #ffffff !important;
}
html[data-theme] body #foliageToolbar .foliage-slide-count {
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  color: var(--fg-muted, #64748b) !important;
}

  /* Floating image toolbar: a soft rounded white dock above the picture. */
html[data-theme] body #imgToolbar.img-toolbar,
html[data-theme] body #foliageImageToolbar.img-toolbar {
  padding: 4px 10px !important;
}
html[data-theme] body .img-toolbar button {
  height: 34px !important;
  min-width: 34px !important;
  padding: 0 8px !important;
  gap: 5px !important;
  line-height: 1 !important;
}
html[data-theme] body .img-toolbar .itb-pill-btn {
  padding: 0 9px !important;
}
html[data-theme] body .img-toolbar .itb-size-btn {
  min-width: 38px !important;
  padding: 0 7px !important;
}
html[data-theme] body .img-toolbar button:hover {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body .img-toolbar button.active,
html[data-theme] body .img-toolbar button[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
  box-shadow: none !important;
}
html[data-theme] body .img-toolbar .itb-group.itb-segmented {
  padding: 0 !important;
  gap: 2px !important;
  border: 1px solid transparent !important;
  border-radius: 10px !important;
  background: transparent !important;
}

  /* Image batch bar: the dock stays at the top edge, now light and quiet. */
html[data-theme] body #imgBatchBar.img-batch-bar {
  width: max-content !important;
  max-width: calc(100vw - 16px) !important;
  overflow-x: auto !important;
  overflow-y: hidden !important;
  scrollbar-width: none;
  gap: 2px !important;
  padding: 6px 12px !important;
  border: 1px solid var(--tb-line) !important;
  border-radius: 0 0 14px 14px !important;
  background: var(--surface, #ffffff) !important;
  box-shadow: var(--tb-dock-shadow) !important;
  font-family: var(--tb-font) !important;
}
html[data-theme] body #imgBatchBar::-webkit-scrollbar {
  display: none;
}
html[data-theme] body #imgBatchBar .ibb-count {
  flex: 0 0 auto !important;
  white-space: nowrap !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  color: var(--fg, #0f172a) !important;
  border-right: 1px solid var(--tb-line-soft) !important;
}
html[data-theme] body #imgBatchBar button {
  flex: 0 0 auto !important;
  white-space: nowrap !important;
  height: 34px !important;
  padding: 0 9px !important;
}
html[data-theme] body #imgBatchBar button:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #imgBatchBar button.active {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
}
html[data-theme] body #imgBatchBar .ibb-sep {
  flex: 0 0 auto !important;
}

  /* Table toolbar and its menus: the same dock and ghost icon pills. */
html[data-theme] body #tblTools.tbl-tools {
  padding: 4px 6px !important;
}
html[data-theme] body #tblTools.tbl-tools button {
  width: 34px !important;
  height: 34px !important;
  border: 1px solid transparent !important;
  border-radius: 10px !important;
  background: transparent !important;
  color: var(--fg-secondary, #475569) !important;
  box-shadow: none !important;
  transition: var(--tb-transition) !important;
}
html[data-theme] body #tblTools.tbl-tools button:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #tblTools.tbl-tools button.active,
html[data-theme] body #tblTools.tbl-tools button[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
}
html[data-theme] body .tbl-submenu {
  background: var(--surface, #ffffff) !important;
}
html[data-theme] body .tbl-submenu button {
  padding: 8px 10px !important;
  border-radius: 8px !important;
  color: var(--fg, #0f172a) !important;
  font-family: var(--tb-font) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  transition: var(--tb-transition) !important;
}
html[data-theme] body .tbl-submenu button:hover {
  background: var(--tb-plate-hover) !important;
}
html[data-theme] body .tbl-submenu .tbl-sep {
  background: var(--tb-line-soft) !important;
  margin: 4px 2px !important;
}
html[data-theme] body .tbl-color-dropdown {
  padding: 8px !important;
  border: 1px solid var(--tb-line) !important;
  border-radius: 12px !important;
  background: var(--surface, #ffffff) !important;
  box-shadow: var(--tb-dock-shadow) !important;
}
html[data-theme] body .tbl-color-dropdown .tbl-color-swatch {
  border-color: var(--tb-line) !important;
}

  /* Floating page setup bar: the print ribbon's live toolbar, in the same light. */
html[data-theme] body #paperussPrintSetupBar.paperuss-print-setup {
  height: 46px !important;
  padding: 0 8px 0 4px !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #paperussPrintSetupBar.paperuss-print-setup[style*="left: 50%"] {
  margin-left: 0 !important;
  transform: translateX(-50%) !important;
}
html[data-theme] body #paperussPrintSetupBar.paperuss-print-setup.is-dragging {
  box-shadow: 0 18px 40px rgba(0, 0, 0, .22), 0 2px 6px rgba(0, 0, 0, .08) !important;
}
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-grip {
  width: 20px !important;
  height: 34px !important;
  border-radius: 8px !important;
  color: var(--fg-muted, #64748b) !important;
}
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-grip:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn {
  height: 34px !important;
  padding: 0 9px !important;
  gap: 5px !important;
}
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn:hover {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn.is-open,
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn.pf-enabled,
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  border-color: transparent !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
}
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn.is-primary {
  margin-left: 4px !important;
  padding: 0 12px !important;
  background: var(--accent, #517153) !important;
  color: var(--accent-fg, #ffffff) !important;
}
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn.is-primary:hover {
  background: var(--accent-emphasis, var(--accent, #517153)) !important;
  color: #ffffff !important;
}
html[data-theme] body .paperuss-print-setup-pop {
  background: var(--surface, #ffffff) !important;
}
html[data-theme] body .paperuss-print-setup-pop .ribbon-opt {
  padding: 7px 10px !important;
  border-radius: 8px !important;
  font-family: var(--tb-font) !important;
  color: var(--fg, #0f172a) !important;
  transition: var(--tb-transition) !important;
}
html[data-theme] body .paperuss-print-setup-pop .ribbon-opt strong {
  font-size: 13px !important;
  font-weight: 500 !important;
}
html[data-theme] body .paperuss-print-setup-pop .ribbon-opt small {
  font-size: 13px !important;
  color: var(--fg-muted, #64748b) !important;
}
html[data-theme] body .paperuss-print-setup-pop .ribbon-opt:hover {
  background: var(--tb-plate-hover) !important;
}
html[data-theme] body .paperuss-print-setup-pop .ribbon-opt.active {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
}

  /* Shape and text box toolbar, and the page furniture toolbar. */
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar,
html[data-theme] body .pf-toolbar {
  padding: 4px 6px !important;
}
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar button,
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar .paperuss-object-color {
  width: 34px !important;
  height: 34px !important;
  border: 0 !important;
  border-radius: 10px !important;
  background: transparent !important;
  color: var(--fg-secondary, #475569) !important;
  transition: var(--tb-transition) !important;
}
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar button:hover,
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar .paperuss-object-color:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar button.active,
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar button[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
}
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar button:focus-visible,
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar .paperuss-object-color:focus-within {
  outline: none !important;
  box-shadow: 0 0 0 3px var(--tb-ring) !important;
}
html[data-theme] body .pf-toolbar button {
  height: 34px !important;
  min-width: 34px !important;
  padding: 0 9px !important;
  gap: 5px !important;
}
html[data-theme] body .pf-toolbar button:hover {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body .pf-toolbar button.active,
html[data-theme] body .pf-toolbar button[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
}

/* Shared focus ring, hairline separator and danger hover. */
html[data-theme] body #canopyWebRibbon .cw-segment button:focus-visible,
html[data-theme] body #canopyWebRibbon .cw-tool:focus-visible,
html[data-theme] body #canopyWebRibbon .cw-ribbon-dropdown-btn:focus-visible,
html[data-theme] body #canopyWebRibbon .cw-shelf-tab:focus-visible,
html[data-theme] body #canopyWebRibbon .cw-shelf-pill:focus-visible,
html[data-theme] body #canopyBlogBar .cb-seg-btn:focus-visible,
html[data-theme] body #canopyBlogBar .cb-action-btn:focus-visible,
html[data-theme] body #foliageToolbar .foliage-tool:focus-visible,
html[data-theme] body .img-toolbar button:focus-visible,
html[data-theme] body #imgBatchBar button:focus-visible,
html[data-theme] body #tblTools.tbl-tools button:focus-visible,
html[data-theme] body #paperussPrintSetupBar .paperuss-print-setup-btn:focus-visible,
html[data-theme] body .pf-toolbar button:focus-visible {
  outline: none !important;
  border-color: var(--tb-edge) !important;
  box-shadow: 0 0 0 3px var(--tb-ring) !important;
}
html[data-theme] body #canopyWebRibbon .cw-sep,
html[data-theme] body #foliageToolbar .foliage-toolbar-sep,
html[data-theme] body .img-toolbar .itb-sep,
html[data-theme] body #imgBatchBar .ibb-sep,
html[data-theme] body #tblTools.tbl-tools .tbl-sep,
html[data-theme] body #paperussObjectToolbar.paperuss-object-toolbar .paperuss-object-sep,
html[data-theme] body .pf-toolbar .pf-tb-sep {
  width: 1px !important;
  height: 16px !important;
  margin: 0 5px !important;
  background: var(--tb-line-soft) !important;
}
html[data-theme] body .img-toolbar button.danger:hover,
html[data-theme] body #imgBatchBar button.danger:hover,
html[data-theme] body #tblTools.tbl-tools button.danger:hover,
html[data-theme] body .tbl-submenu button.danger:hover,
html[data-theme] body .pf-toolbar .danger:hover {
  background: color-mix(in srgb, var(--danger, #ef4444) 12%, transparent) !important;
  color: var(--danger, #ef4444) !important;
}

/* Dark themes use bright accents; dark ink keeps primary actions readable. */
html[data-theme="dark"] body #canopyBlogBar .cb-action-btn.is-primary:not(.is-published),
html[data-theme="dark"] body #canopyBlogBar .cb-action-btn.is-primary:not(.is-published):hover,
html[data-theme="dark"] body #canopyWebRibbon #cwPublishBlogBtn,
html[data-theme="dark"] body #canopyWebRibbon #cwPublishBlogBtn:hover,
html[data-theme="dark"] body #foliageToolbar .foliage-tool.primary,
html[data-theme="dark"] body #foliageToolbar .foliage-tool.primary:hover,
html[data-theme="dark"] body #paperussPrintSetupBar .paperuss-print-setup-btn.is-primary,
html[data-theme="dark"] body #paperussPrintSetupBar .paperuss-print-setup-btn.is-primary:hover {
  color: #08130d !important;
}

  /* Tablet: hide secondary Foliage labels so the strip fits without sideways scroll. */
@media (max-width: 1120px) {
  html[data-theme] body .editor.foliage-mode .foliage-toolbar :is([data-foliage-cap="transition"], [data-foliage-advanced="design"], [data-foliage-view="toggle"], [data-foliage-cap="size"], [data-foliage-action="duplicate-slide"], [data-foliage-merge-shapes="trigger"], [data-foliage-precision="arrange"]) .foliage-tool-label {
    display: none !important;
  }
}

  /* Portrait tablet: wrap the image toolbar so its last controls stay visible. */
@media (min-width: 641px) and (max-width: 960px) {
  html[data-theme] body #imgToolbar.img-toolbar {
    flex-wrap: wrap !important;
    overflow-x: visible !important;
    overflow-y: visible !important;
    row-gap: 2px !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  html[data-theme] body :is(#canopyWebRibbon, #canopyWebRibbon *, #canopyBlogBar, #canopyBlogBar *, #foliageToolbar, #foliageToolbar *, .img-toolbar, .img-toolbar *, #imgBatchBar, #imgBatchBar *, #tblTools, #tblTools *, .tbl-submenu, .tbl-submenu *, #paperussPrintSetupBar, #paperussPrintSetupBar *, .paperuss-print-setup-pop, .paperuss-print-setup-pop *, #paperussObjectToolbar, #paperussObjectToolbar *, .pf-toolbar, .pf-toolbar *) {
    transition: none !important;
    animation: none !important;
  }
}
/* END P94 */`;

const marker = "/* END P94 */";
const start = css.indexOf("/* P94 - LIGHT WORKSHOP SURFACES");
const end = css.lastIndexOf(marker);
if (start >= 0 && end > start) {
  css = css.slice(0, start) + block + css.slice(end + marker.length);
} else {
  css = css.replace(/\s*$/, "\n\n") + block + "\n";
}
fs.writeFileSync(cssFile, css, "latin1");
console.log("P94 CSS block written");
