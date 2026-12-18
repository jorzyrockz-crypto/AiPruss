/* P93 - the light workshop toolbar.

   The editor toolbar becomes a quiet light dock: one sheet-white surface,
   borderless ghost controls, soft ink hovers and an accent tint when a tool
   is on or a menu is open. On desktop with a fine pointer the bar floats as
   a compact rounded dock above the page. Touch tablets and phones keep the
   docked strip and their touch sizes, with the same lighter control style.

   Idempotent, latin1. Rewrites only its own block, up to the next block. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(cssFile, "latin1");
let MARK = "/* P93 - LIGHT WORKSHOP TOOLBAR";

const block = `/* P93 - LIGHT WORKSHOP TOOLBAR
   The editor toolbar is a quiet light dock: one sheet-white surface,
   borderless ghost controls, soft ink hovers and an accent tint for active
   tools and open menus. On desktop with a fine pointer it floats as a compact
   rounded dock above the page. Touch tablets and phones keep the docked strip
   and their touch sizes. Colours come from the P88 editor tokens. */
html[data-theme] body #editor #formatBar {
  --tb-plate: color-mix(in srgb, var(--fg, #0f172a) 5%, transparent);
  --tb-plate-hover: color-mix(in srgb, var(--fg, #0f172a) 8%, transparent);
  --tb-accent-soft: color-mix(in srgb, var(--accent, #517153) 12%, transparent);
  --tb-line: color-mix(in srgb, var(--fg, #0f172a) 9%, transparent);
  --tb-line-soft: color-mix(in srgb, var(--fg, #0f172a) 7%, transparent);
  --tb-ring: color-mix(in srgb, var(--accent, #517153) 20%, transparent);
  --tb-edge: color-mix(in srgb, var(--accent, #517153) 55%, transparent);
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  background: var(--ed-sheet, var(--surface, #ffffff)) !important;
  border-bottom-color: var(--tb-line-soft) !important;
  box-shadow: none !important;
}

  /* One control language: borderless ghost pills with soft ink states. */
html[data-theme] body #editor #formatBar .tool-btn {
  border-color: transparent !important;
  border-radius: 10px !important;
  background: transparent !important;
  color: var(--fg-secondary, #475569) !important;
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-weight: 500 !important;
  transition: background-color .16s cubic-bezier(.22, 1, .36, 1), color .16s cubic-bezier(.22, 1, .36, 1), box-shadow .16s cubic-bezier(.22, 1, .36, 1) !important;
}
html[data-theme] body #editor #formatBar .tool-btn:hover {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #editor #formatBar .tool-btn.active,
html[data-theme] body #editor #formatBar .tool-btn[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  border-color: transparent !important;
  color: var(--accent, #517153) !important;
  font-weight: 500 !important;
}
html[data-theme] body #editor #formatBar .tool-btn:focus-visible {
  outline: none !important;
  border-color: var(--tb-edge) !important;
  box-shadow: 0 0 0 3px var(--tb-ring) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #editor #formatBar .tool-btn.active:focus-visible,
html[data-theme] body #editor #formatBar .tool-btn[aria-expanded="true"]:focus-visible {
  color: var(--accent, #517153) !important;
}

  /* Type fields: ghost controls with one UI sans voice, no boxes. */
html[data-theme] body #editor #formatBar #paraStyleBtn,
html[data-theme] body #editor #formatBar #fontStyleBtn {
  border-color: transparent !important;
  border-radius: 10px !important;
  background: transparent !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #editor #formatBar #paraStyleBtn:hover,
html[data-theme] body #editor #formatBar #fontStyleBtn:hover {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
  color: var(--fg, #0f172a) !important;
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
  background: var(--tb-accent-soft) !important;
  border-color: transparent !important;
  color: var(--accent, #517153) !important;
}
html[data-theme] body #editor #formatBar #paraStyleLabel,
html[data-theme] body #editor #formatBar #fontStyleLabel {
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  letter-spacing: 0 !important;
}
html[data-theme] body #editor #formatBar .font-size-compact {
  border-color: transparent !important;
  border-radius: 10px !important;
  background: transparent !important;
  box-shadow: none !important;
  transition: background-color .16s cubic-bezier(.22, 1, .36, 1), box-shadow .16s cubic-bezier(.22, 1, .36, 1) !important;
}
html[data-theme] body #editor #formatBar .font-size-compact:hover {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
}
html[data-theme] body #editor #formatBar .font-size-compact:focus-within {
  background: var(--tb-plate) !important;
  border-color: var(--tb-edge) !important;
  box-shadow: 0 0 0 3px var(--tb-ring) !important;
}
html[data-theme] body #editor #formatBar .font-size-input {
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 600 !important;
}
html[data-theme] body #editor #formatBar .font-size-unit {
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  color: var(--fg-muted, #64748b) !important;
}
html[data-theme] body #editor #formatBar #szBtn {
  border-radius: 8px !important;
  color: var(--fg-muted, #64748b) !important;
}
html[data-theme] body #editor #formatBar #szBtn:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}


  /* "+ Media" joins the ghost controls instead of carrying a box. */
html[data-theme] body #editor #formatBar #insertMenuBtn {
  border-color: transparent !important;
  border-radius: 10px !important;
  background: transparent !important;
  color: var(--fg-secondary, #475569) !important;
  font-weight: 500 !important;
}
html[data-theme] body #editor #formatBar #insertMenuBtn:hover {
  background: var(--tb-plate-hover) !important;
  border-color: transparent !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #editor #formatBar #insertMenuBtn.active,
html[data-theme] body #editor #formatBar #insertMenuBtn[aria-expanded="true"] {
  background: var(--tb-accent-soft) !important;
  border-color: transparent !important;
  color: var(--accent, #517153) !important;
}
html[data-theme] body #editor #formatBar #insertMenuBtn span {
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  letter-spacing: 0 !important;
}

  /* Separators: short, quiet hairlines. */
html[data-theme] body #editor #formatBar .tool-sep {
  width: 1px !important;
  height: 16px !important;
  margin: 0 5px !important;
  background: var(--tb-line-soft) !important;
  border-radius: 99px !important;
}

  /* Overflow menu button: quiet ellipsis that shares the active tint. */
html[data-theme] body #editor #formatBar #formatOverflowBtn {
  color: var(--fg-muted, #64748b) !important;
  font-weight: 600 !important;
}
html[data-theme] body #editor #formatBar #formatOverflowBtn:hover {
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body #editor #formatBar.show-all-tools #formatOverflowBtn,
html[data-theme] body #editor #formatBar #formatOverflowBtn.active {
  background: var(--tb-accent-soft) !important;
  color: var(--accent, #517153) !important;
}

  /* Desktop with a fine pointer: a compact rounded dock above the page. */
@media (min-width: 761px) and (hover: hover) and (pointer: fine) {
  html[data-theme] body #editor #formatBar {
    width: fit-content !important;
    max-width: calc(100% - 32px) !important;
    min-height: 48px !important;
    height: auto !important;
    margin: 8px auto 2px !important;
    padding: 4px 12px !important;
    gap: 2px !important;
    border: 1px solid var(--tb-line-soft) !important;
    border-bottom: 1px solid var(--tb-line-soft) !important;
    border-radius: 14px !important;
    background: var(--ed-sheet, var(--surface, #ffffff)) !important;
    box-shadow: 0 1px 2px rgba(0, 0, 0, .05), 0 10px 24px -8px rgba(0, 0, 0, .12) !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn {
    height: 34px !important;
    min-height: 34px !important;
    min-width: 32px !important;
    padding: 0 7px !important;
    font-size: 13px !important;
    line-height: 1 !important;
  }
  html[data-theme] body #editor #formatBar #paraStyleBtn,
  html[data-theme] body #editor #formatBar #fontStyleBtn {
    height: 34px !important;
    min-width: 0 !important;
    max-width: none !important;
    padding: 0 8px !important;
    gap: 4px !important;
  }
  html[data-theme] body #editor #formatBar .font-size-compact {
    height: 34px !important;
    padding: 0 3px !important;
  }
  html[data-theme] body #editor #formatBar .font-size-input {
    width: 32px !important;
    height: 28px !important;
  }
  html[data-theme] body #editor #formatBar #szBtn {
    width: 18px !important;
    min-width: 18px !important;
    height: 28px !important;
  }
  html[data-theme] body #editor #formatBar #insertMenuBtn {
    height: 34px !important;
    padding: 0 9px !important;
    gap: 5px !important;
  }
  html[data-theme] body #editor #formatBar #formatOverflowBtn {
    margin-left: 2px !important;
    padding: 0 6px !important;
    font-size: 16px !important;
    letter-spacing: .5px !important;
    line-height: 1 !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  html[data-theme] body #editor #formatBar,
  html[data-theme] body #editor #formatBar * {
    transition: none !important;
    animation: none !important;
  }
}`;

const prev = css.indexOf(MARK);
if (prev >= 0) {
  const next = css.indexOf("\n/* ", prev + MARK.length);
  const before = css.slice(0, prev).replace(/\s*$/, "");
  const after = next >= 0 ? css.slice(next).replace(/^\s+/, "").replace(/\s*$/, "\n") : "\n";
  css = before + "\n\n" + block + "\n\n" + after;
} else {
  css = css.replace(/\s*$/, "\n\n") + block + "\n";
}
fs.writeFileSync(cssFile, css, "latin1");
console.log("P93 applied: light workshop toolbar");
