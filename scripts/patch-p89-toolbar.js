/* P89 - the editor toolbar reads as the typesetter's strip of the editorial desk.

   The three type fields (style, font, size) sit as one quiet plate cluster on
   the left: the style name is set in Georgia, the size reads in tabular
   numerals with a hairline "pt". Tool toggles stay ghost buttons with an accent
   tint when on, separators are hairlines, and the "+ Media" menu is a plated
   control like the type fields. Open menus and keyboard focus use the accent
   ring. On the phone bar the style glyph "Aa" turns serif.

   All colours come from the P88 editor tokens (--ed-*, --fg, --accent), so
   every theme carries over. Idempotent, latin1. Appends one block at the end
   of paperuss-docs.css. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(file, "latin1");
const MARK = "/* P89 - TOOLBAR TYPESETTER STRIP";

const prev = css.indexOf(MARK);
if (prev >= 0) css = css.slice(0, prev).replace(/\s*$/, "\n");

const block = `

/* P89 - TOOLBAR TYPESETTER STRIP
   The format bar is the typesetter's strip above the sheet. Type fields
   (style, font, size) read as quiet plates; tool toggles stay ghost buttons;
   active tools, open menus and focus use the accent. Colours come from the P88
   editor tokens (--ed-paper, --ed-line, --ed-soft, --fg, --accent). */
html[data-theme] body #editor #formatBar {
  --tb-plate: color-mix(in srgb, var(--fg, #17231b) 4%, transparent);
  --tb-plate-hover: color-mix(in srgb, var(--fg, #17231b) 8%, transparent);
  --tb-line: color-mix(in srgb, var(--fg, #17231b) 10%, transparent);
  --tb-ring: color-mix(in srgb, var(--accent, #2d6a4f) 18%, transparent);
  --tb-edge: color-mix(in srgb, var(--accent, #2d6a4f) 48%, transparent);
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
}

@media (min-width: 761px) {
  /* The strip: one quiet row, 48 px tall, on the desk paper. */
  html[data-theme] body #editor #formatBar,
  html[data-theme] body #editor .editor-toolbar {
    min-height: 48px !important;
    height: auto !important;
    padding: 7px 14px !important;
    gap: 2px !important;
    align-items: center !important;
    background: var(--ed-paper, var(--canvas)) !important;
    border-bottom: 1px solid var(--ed-line) !important;
    box-shadow: none !important;
  }

  /* Tool toggles: ghost buttons on 32 px, accent tint when on. */
  html[data-theme] body #editor #formatBar .tool-btn {
    height: 32px !important;
    min-width: 32px !important;
    padding: 0 7px !important;
    border: 1px solid transparent !important;
    border-radius: 8px !important;
    background: transparent !important;
    color: var(--fg-secondary) !important;
    font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    line-height: 1 !important;
    letter-spacing: 0 !important;
    box-shadow: none !important;
    transition: background-color .16s cubic-bezier(.22, 1, .36, 1), border-color .16s cubic-bezier(.22, 1, .36, 1), color .16s cubic-bezier(.22, 1, .36, 1), box-shadow .16s cubic-bezier(.22, 1, .36, 1) !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn:hover {
    background: var(--tb-plate-hover) !important;
    border-color: transparent !important;
    color: var(--fg) !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn.active,
  html[data-theme] body #editor #formatBar .tool-btn[aria-expanded="true"] {
    background: var(--ed-soft, color-mix(in srgb, var(--accent) 10%, transparent)) !important;
    border-color: transparent !important;
    color: var(--accent) !important;
    font-weight: 500 !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn:focus-visible {
    outline: none !important;
    border-color: var(--tb-edge) !important;
    box-shadow: 0 0 0 3px var(--tb-ring) !important;
    color: var(--fg) !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn.active:focus-visible,
  html[data-theme] body #editor #formatBar .tool-btn[aria-expanded="true"]:focus-visible {
    color: var(--accent) !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn svg:not([class*="chevron"]) {
    width: 16px !important;
    height: 16px !important;
    stroke-width: 1.75 !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn svg[class*="chevron"] {
    width: 13px !important;
    height: 13px !important;
    opacity: .65 !important;
  }

  /* Character glyphs: one weight, one size, serif italic. */
  html[data-theme] body #editor #formatBar .tool-btn b {
    font-weight: 700 !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn u {
    text-decoration-thickness: 1.5px !important;
    text-underline-offset: 2px !important;
  }
  html[data-theme] body #editor #formatBar [data-cmd="strikeThrough"] s {
    text-decoration-thickness: 1.5px !important;
  }
  html[data-theme] body #editor #formatBar [data-cmd="italic"] > i {
    font-family: var(--ed-head, Georgia, "Times New Roman", serif) !important;
    font-size: 15px !important;
    font-style: italic !important;
    font-weight: 500 !important;
    line-height: 1 !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn > span[style*="font-size:12px"] {
    font-size: 13px !important;
    font-weight: 600 !important;
    letter-spacing: -.01em !important;
  }

  /* Type fields: style and font sit on one soft plate. */
  html[data-theme] body #editor #formatBar #paraStyleBtn,
  html[data-theme] body #editor #formatBar #fontStyleBtn {
    height: 32px !important;
    min-width: 0 !important;
    max-width: none !important;
    padding: 0 8px !important;
    gap: 6px !important;
    justify-content: flex-start !important;
    border: 1px solid var(--tb-line) !important;
    border-radius: 8px !important;
    background: var(--tb-plate) !important;
    color: var(--fg) !important;
    font-size: 13px !important;
    font-weight: 500 !important;
  }
  html[data-theme] body #editor #formatBar #paraStyleBtn:hover,
  html[data-theme] body #editor #formatBar #fontStyleBtn:hover {
    background: var(--tb-plate-hover) !important;
    border-color: var(--ed-line) !important;
    color: var(--fg) !important;
  }
  html[data-theme] body #editor #formatBar #paraStyleBtn:focus-visible,
  html[data-theme] body #editor #formatBar #fontStyleBtn:focus-visible {
    outline: none !important;
    border-color: var(--tb-edge) !important;
    box-shadow: 0 0 0 3px var(--tb-ring) !important;
  }
  html[data-theme] body #editor #formatBar #paraStyleBtn.active,
  html[data-theme] body #editor #formatBar #fontStyleBtn.active,
  html[data-theme] body #editor #formatBar #paraStyleBtn[aria-expanded="true"],
  html[data-theme] body #editor #formatBar #fontStyleBtn[aria-expanded="true"] {
    background: var(--ed-soft, color-mix(in srgb, var(--accent) 10%, transparent)) !important;
    border-color: color-mix(in srgb, var(--accent) 38%, transparent) !important;
    color: var(--accent) !important;
  }
  html[data-theme] body #editor #formatBar #paraStyleLabel {
    font-family: var(--ed-head, Georgia, "Times New Roman", serif) !important;
    font-size: 13px !important;
    font-weight: 400 !important;
    letter-spacing: -.005em !important;
    color: inherit !important;
  }
  html[data-theme] body #editor #formatBar #fontStyleLabel {
    font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    color: inherit !important;
  }
  html[data-theme] body #editor #formatBar #paraStyleBtn svg[class*="chevron"],
  html[data-theme] body #editor #formatBar #fontStyleBtn svg[class*="chevron"] {
    width: 12px !important;
    height: 12px !important;
    opacity: .65 !important;
  }

  /* Size field: one plate, tabular numerals, hairline "pt". */
  html[data-theme] body #editor #formatBar .font-size-compact {
    height: 32px !important;
    padding: 0 2px !important;
    border: 1px solid var(--tb-line) !important;
    border-radius: 8px !important;
    background: var(--tb-plate) !important;
    box-shadow: none !important;
    transition: background-color .16s cubic-bezier(.22, 1, .36, 1), border-color .16s cubic-bezier(.22, 1, .36, 1), box-shadow .16s cubic-bezier(.22, 1, .36, 1) !important;
  }
  html[data-theme] body #editor #formatBar .font-size-compact:hover {
    background: var(--tb-plate-hover) !important;
    border-color: var(--ed-line) !important;
  }
  html[data-theme] body #editor #formatBar .font-size-compact:focus-within {
    background: transparent !important;
    border-color: var(--tb-edge) !important;
    box-shadow: 0 0 0 3px var(--tb-ring) !important;
  }
  html[data-theme] body #editor #formatBar .font-size-input {
    width: 34px !important;
    height: 28px !important;
    font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    font-variant-numeric: tabular-nums !important;
    letter-spacing: .01em !important;
    color: var(--fg) !important;
    text-align: center !important;
    background: transparent !important;
    border: 0 !important;
    outline: none !important;
    box-shadow: none !important;
    -webkit-appearance: none !important;
    appearance: textfield !important;
    -moz-appearance: textfield !important;
  }
  html[data-theme] body #editor #formatBar .font-size-input::-webkit-outer-spin-button,
  html[data-theme] body #editor #formatBar .font-size-input::-webkit-inner-spin-button {
    -webkit-appearance: none !important;
    margin: 0 !important;
  }
  html[data-theme] body #editor #formatBar .font-size-unit {
    font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    letter-spacing: .01em !important;
    color: var(--fg-muted) !important;
  }
  html[data-theme] body #editor #formatBar #szBtn {
    width: 16px !important;
    min-width: 16px !important;
    height: 26px !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 6px !important;
    background: transparent !important;
    color: var(--fg-muted) !important;
    box-shadow: none !important;
  }
  html[data-theme] body #editor #formatBar #szBtn:hover {
    background: var(--tb-plate-hover) !important;
    color: var(--fg) !important;
  }

  /* Colour and effects: two serif "A" plates, no rainbow badge. */
  html[data-theme] body #editor #formatBar #textColorBtn,
  html[data-theme] body #editor #formatBar #textEffectsBtn {
    width: 32px !important;
    min-width: 32px !important;
    padding: 0 !important;
    gap: 2px !important;
  }
  html[data-theme] body #editor #formatBar #textColorBtn > span:first-child,
  html[data-theme] body #editor #formatBar #textEffectsBtn .text-effects-preview-badge {
    font-family: var(--ed-head, Georgia, "Times New Roman", serif) !important;
    font-size: 15px !important;
    font-weight: 700 !important;
    line-height: 1 !important;
    letter-spacing: 0 !important;
    color: inherit !important;
    background: none !important;
    -webkit-background-clip: border-box !important;
    background-clip: border-box !important;
    -webkit-text-fill-color: currentColor !important;
  }
  html[data-theme] body #editor #formatBar #textEffectsBtn .text-effects-preview-badge {
    font-size: 14px !important;
  }
  html[data-theme] body #editor #formatBar #textColorBtn #textColorIndicator {
    width: 15px !important;
    height: 3px !important;
    border-radius: 2px !important;
  }
  html[data-theme] body #editor #formatBar #textEffectsBtn > svg,
  html[data-theme] body #editor #formatBar #textEffectsBtn > i[data-lucide] {
    width: 11px !important;
    height: 11px !important;
    margin-left: -2px !important;
    color: var(--accent) !important;
    opacity: .85 !important;
  }

  /* "+ Media": the one plated action, same plate as the type fields. */
  html[data-theme] body #editor #formatBar #insertMenuBtn {
    height: 32px !important;
    padding: 0 9px !important;
    gap: 5px !important;
    border: 1px solid var(--tb-line) !important;
    border-radius: 8px !important;
    background: var(--tb-plate) !important;
    color: var(--fg) !important;
    font-weight: 600 !important;
  }
  html[data-theme] body #editor #formatBar #insertMenuBtn:hover {
    background: var(--tb-plate-hover) !important;
    border-color: var(--ed-line) !important;
    color: var(--fg) !important;
  }
  html[data-theme] body #editor #formatBar #insertMenuBtn.active,
  html[data-theme] body #editor #formatBar #insertMenuBtn[aria-expanded="true"] {
    background: var(--ed-soft, color-mix(in srgb, var(--accent) 10%, transparent)) !important;
    border-color: color-mix(in srgb, var(--accent) 38%, transparent) !important;
    color: var(--accent) !important;
  }
  html[data-theme] body #editor #formatBar #insertMenuBtn span {
    font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    letter-spacing: .005em !important;
    color: inherit !important;
  }
  html[data-theme] body #editor #formatBar #insertMenuBtn svg[class*="chevron"] {
    width: 12px !important;
    height: 12px !important;
    opacity: .7 !important;
  }

  /* Separators: one hairline, 20 px tall. */
  html[data-theme] body #editor #formatBar .tool-sep {
    width: 1px !important;
    height: 20px !important;
    margin: 0 5px !important;
    background: var(--ed-line-soft) !important;
    border-radius: 1px !important;
  }

  /* Overflow menu button: quiet ellipsis, accent tint when the bar is open. */
  html[data-theme] body #editor #formatBar #formatOverflowBtn {
    margin-left: 2px !important;
    padding: 0 6px !important;
    font-size: 16px !important;
    font-weight: 600 !important;
    letter-spacing: .5px !important;
    line-height: 1 !important;
    color: var(--fg-muted) !important;
  }
  html[data-theme] body #editor #formatBar #formatOverflowBtn:hover {
    color: var(--fg) !important;
  }
  html[data-theme] body #editor #formatBar.show-all-tools #formatOverflowBtn,
  html[data-theme] body #editor #formatBar #formatOverflowBtn.active {
    background: var(--ed-soft, color-mix(in srgb, var(--accent) 10%, transparent)) !important;
    color: var(--accent) !important;
  }
}

/* Phone bar: the style glyph "Aa" turns serif to match the desk. */
@media (max-width: 640px) {
  html[data-theme] body #editor.editor .editor-toolbar #paraStyleBtn::before {
    font-family: var(--ed-head, Georgia, "Times New Roman", serif) !important;
    font-size: 17px !important;
    font-weight: 700 !important;
    letter-spacing: -.02em !important;
  }
}
`;

css = css.replace(/\s*$/, "\n") + block;
fs.writeFileSync(file, css, "latin1");
console.log("P89 applied: toolbar typesetter strip");
