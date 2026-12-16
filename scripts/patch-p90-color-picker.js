/* P90 - the font colour menu reads as a plate of the editorial desk.

   Fixes the broken swatch grid: the palette swatches were pinned to 28 px tall
   by the legacy 24 px rule while their width followed the column, so they
   stretched into uneven bars and the "Automatic" tile towered over them. The
   ten theme colours now fill a clean 5 x 2 grid of 40 px squares, and
   "Automatic" is a small slashed serif "A" in the header row. The menu is
   portaled to <body>, so it carries its own copies of the P88 editor tokens
   (--ed-paper, --ed-line, --ed-line-soft, --ed-soft). Idempotent, latin1.

   1. Rewrites the #textColorDropdown HTML inside assets/bundle-10.js (keeps
      the file's mixed line endings; only the dropdown block changes).
   2. Rewrites the P90 block at the end of assets/paperuss-docs.css. */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const jsFile = path.join(root, "assets", "bundle-10.js");
const cssFile = path.join(root, "assets", "paperuss-docs.css");

/* 1. HTML: header row holds the label + Automatic tile; grid holds 10 colours. */
let js = fs.readFileSync(jsFile, "latin1");
const OLD_HEAD =
  '            <div class="color-picker-label">Theme Colors</div>\r\r\n' +
  '            <div class="color-picker-grid">\r\r\n' +
  '              <button class="text-color-swatch text-color-none" data-text-color="remove" title="Automatic / Default" aria-label="Default text color">A</button>\r\r\n';
const NEW_HEAD =
  '            <div class="color-picker-head">\r\r\n' +
  '              <div class="color-picker-label">Theme colors</div>\r\r\n' +
  '              <button class="text-color-swatch text-color-none" data-text-color="remove" title="Automatic / Default" aria-label="Default text color">A</button>\r\r\n' +
  '            </div>\r\r\n' +
  '            <div class="color-picker-grid">\r\r\n';

if (js.includes("color-picker-head")) {
  console.log("P90 HTML already present in bundle-10.js");
} else {
  if (!js.includes(OLD_HEAD)) throw new Error("P90: textColorDropdown HTML anchor not found");
  js = js.replace(OLD_HEAD, NEW_HEAD);
  const OLD_RECENT = '<div class="color-picker-label">Recent Colors</div>';
  if (!js.includes(OLD_RECENT)) throw new Error("P90: Recent Colors anchor not found");
  js = js.replace(OLD_RECENT, '<div class="color-picker-label">Recent colors</div>');
  fs.writeFileSync(jsFile, js, "latin1");
  console.log("P90 HTML applied to bundle-10.js");
}

/* 2. CSS: one appended block, rewritten from its marker on each run. */
let css = fs.readFileSync(cssFile, "latin1");
const MARK = "/* P90 - COLOR PICKER EDITORIAL PANEL";
const prev = css.indexOf(MARK);
if (prev >= 0) css = css.slice(0, prev).replace(/\s*$/, "\n");

const block = `

/* P90 - COLOR PICKER EDITORIAL PANEL
   The font colour menu is a quiet plate on the desk. Ten theme colours sit
   in a 5 x 2 grid of 40 px squares; "Automatic" is a small slashed serif "A"
   in the header row. Colours come from the P88 editor tokens (--ed-paper,
   --ed-line, --ed-line-soft, --ed-soft, --fg, --fg-muted, --accent). */
html[data-theme] body #textColorDropdown {
  --ed-paper: var(--canvas, #f4f3ed);
  --ed-line: color-mix(in srgb, var(--fg, #17231b) 15%, transparent);
  --ed-line-soft: color-mix(in srgb, var(--fg, #17231b) 8%, transparent);
  --ed-soft: color-mix(in srgb, var(--accent, #2d6a4f) 10%, transparent);
  width: 256px !important;
  margin-top: 4px !important;
  padding: 12px !important;
  gap: 8px !important;
  border: 1px solid var(--ed-line) !important;
  border-radius: 12px !important;
  background: var(--ed-paper) !important;
  box-shadow: 0 14px 34px color-mix(in srgb, #000 22%, transparent) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  color: var(--fg) !important;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif !important;
}

/* Header: sentence-case label and the Automatic tile. */
html[data-theme] body #textColorDropdown .color-picker-head {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  gap: 8px !important;
  padding: 0 0 4px !important;
}
html[data-theme] body #textColorDropdown .color-picker-label {
  padding: 0 !important;
  font-size: 12px !important;
  font-weight: 600 !important;
  letter-spacing: .01em !important;
  text-transform: none !important;
  color: var(--fg-muted) !important;
}
html[data-theme] body #textColorDropdown .color-picker-head .text-color-none {
  width: 30px !important;
  height: 24px !important;
  padding: 0 0 3px !important;
  border: 1px solid var(--ed-line) !important;
  background: transparent !important;
  font-family: Georgia, "Iowan Old Style", "Times New Roman", serif !important;
  font-size: 13px !important;
  font-weight: 700 !important;
  line-height: 1 !important;
}
html[data-theme] body #textColorDropdown .color-picker-head .text-color-none::after {
  left: 6px !important;
  right: 6px !important;
  height: 1.5px !important;
}

/* Palette: ten theme colours, 5 x 2 squares. Recent colours start at the left. */
html[data-theme] body #textColorDropdown .color-picker-grid {
  width: 100% !important;
  grid-template-columns: repeat(5, 40px) !important;
  justify-content: space-between !important;
  gap: 8px 0 !important;
}
html[data-theme] body #textColorDropdown #textColorRecent {
  justify-content: flex-start !important;
  gap: 8px 7.5px !important;
}
html[data-theme] body #textColorDropdown .color-picker-grid .text-color-swatch {
  width: 40px !important;
  height: 40px !important;
  min-height: 0 !important;
  padding: 0 !important;
  border-color: color-mix(in srgb, var(--fg) 30%, transparent) !important;
  border-radius: 8px !important;
  box-shadow: none !important;
}

/* Recent colours: one hairline above the same square grid. */
html[data-theme] body #textColorDropdown #textColorRecentWrap {
  margin-top: 2px !important;
  padding-top: 10px !important;
  border-top: 1px solid var(--ed-line-soft) !important;
}
html[data-theme] body #textColorDropdown #textColorRecentWrap .color-picker-label {
  padding-bottom: 6px !important;
}

/* Custom row: colour tile + monospace hex field + accent Apply. */
html[data-theme] body #textColorDropdown .color-picker-custom {
  width: 100% !important;
  gap: 8px !important;
  margin-top: 2px !important;
  padding-top: 10px !important;
  border-top: 1px solid var(--ed-line-soft) !important;
}
html[data-theme] body #textColorDropdown #textColorCustom {
  width: 34px !important;
  height: 34px !important;
  padding: 2px !important;
  border: 1px solid var(--ed-line) !important;
  border-radius: 8px !important;
}
html[data-theme] body #textColorDropdown #textColorCustom::-webkit-color-swatch-wrapper {
  padding: 0 !important;
}
html[data-theme] body #textColorDropdown #textColorCustom::-webkit-color-swatch {
  border: 0 !important;
  border-radius: 5px !important;
}
html[data-theme] body #textColorDropdown #textColorHex {
  flex: 1 1 0 !important;
  min-width: 0 !important;
  height: 34px !important;
  padding: 0 9px !important;
  border: 1px solid var(--ed-line) !important;
  border-radius: 8px !important;
  background: color-mix(in srgb, var(--fg) 4%, transparent) !important;
  color: var(--fg) !important;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-transform: uppercase !important;
  outline: none !important;
}
html[data-theme] body #textColorDropdown #textColorApply {
  height: 34px !important;
  padding: 0 12px !important;
  border: 1px solid color-mix(in srgb, var(--accent) 42%, transparent) !important;
  border-radius: 8px !important;
  background: var(--ed-soft) !important;
  color: color-mix(in srgb, var(--accent, #2d6a4f) 60%, var(--fg, #17231b)) !important;
  font-family: inherit !important;
  font-size: 13px !important;
  box-shadow: none !important;
  transition: none !important;
}
html[data-theme] body #textColorDropdown #textColorApply:hover {
  background: color-mix(in srgb, var(--accent) 18%, transparent) !important;
}

/* Hover cues: tiles and swatches get an accent-and-ink ring that reads on any
   panel, including light Hearth; the two fields get a firmer border line. */
html[data-theme] body #textColorDropdown .color-picker-head .text-color-none:hover,
html[data-theme] body #textColorDropdown .color-picker-grid .text-color-swatch:hover,
html[data-theme] body #textColorDropdown .color-picker-grid .text-color-swatch.active {
  outline: 2px solid color-mix(in srgb, var(--accent, #2d6a4f) 60%, var(--fg, #17231b)) !important;
  outline-offset: 1px !important;
}
html[data-theme] body #textColorDropdown #textColorCustom:hover,
html[data-theme] body #textColorDropdown #textColorHex:hover {
  border-color: color-mix(in srgb, var(--fg) 50%, transparent) !important;
}

/* One accent ring for every control in the menu: a 2 px paper gap and a 2 px
   solid accent ring. The gap keeps the ring clear next to any swatch colour. */
html[data-theme] body #textColorDropdown .color-picker-head .text-color-none:focus-visible,
html[data-theme] body #textColorDropdown .color-picker-grid .text-color-swatch:focus-visible,
html[data-theme] body #textColorDropdown #textColorCustom:focus-visible,
html[data-theme] body #textColorDropdown #textColorHex:focus,
html[data-theme] body #textColorDropdown #textColorApply:focus-visible {
  outline: none !important;
  border-color: var(--accent) !important;
  box-shadow: 0 0 0 2px var(--ed-paper), 0 0 0 4px var(--accent) !important;
}

/* Contrast hint: one quiet line under the custom row. */
html[data-theme] body #textColorDropdown #textColorContrastHint {
  margin-top: 0 !important;
  font-size: 12px !important;
  line-height: 1.35 !important;
  font-variant-numeric: tabular-nums !important;
}
html[data-theme] body #textColorDropdown #textColorContrastHint.warn {
  color: color-mix(in srgb, var(--danger, #DC2626) 85%, var(--fg, #0f172a)) !important;
}

/* Phone sheet: same plate, larger touch targets, no input zoom. */
@media (max-width: 640px) {
  html[data-theme] body #textColorDropdown {
    width: auto !important;
    max-width: none !important;
    margin-top: 0 !important;
    padding: 12px 14px calc(14px + env(safe-area-inset-bottom, 0px)) !important;
    gap: 10px !important;
  }
  html[data-theme] body #textColorDropdown .color-picker-grid {
    grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
    gap: 10px !important;
  }
  html[data-theme] body #textColorDropdown .color-picker-grid .text-color-swatch {
    width: 100% !important;
    height: 56px !important;
  }
  html[data-theme] body #textColorDropdown .color-picker-head .text-color-none {
    width: 36px !important;
    height: 30px !important;
    font-size: 15px !important;
  }
  html[data-theme] body #textColorDropdown #textColorCustom {
    width: 40px !important;
    height: 40px !important;
  }
  html[data-theme] body #textColorDropdown #textColorHex {
    height: 40px !important;
    font-size: 16px !important;
  }
  html[data-theme] body #textColorDropdown #textColorApply {
    height: 40px !important;
    padding: 0 14px !important;
  }
}
`;

css = css.replace(/\s*$/, "\n") + block;
fs.writeFileSync(cssFile, css, "latin1");
console.log("P90 applied: color picker editorial panel");
