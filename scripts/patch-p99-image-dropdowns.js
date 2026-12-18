/* P99 - image toolbar dropdown open state, alignment and contrast.

   - Margin, Border and More now set aria-expanded on their trigger, so they
     get the same open tint as Layout, Position and Opacity.
   - Opening any image dropdown closes the other five and clears their
     triggers. Option clicks and outside clicks clear every trigger.
   - The Position note and Opacity grid use the same 13px menu voice as the
     other rows. Active-row hints keep readable contrast in light themes.

   Idempotent. Keeps bundle-10.js line endings. CSS is written as one block. */
const fs = require("fs");
const path = require("path");

const bundleFile = path.join(__dirname, "..", "assets", "bundle-10.js");
const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let bundle = fs.readFileSync(bundleFile, "latin1");
const CR = "\r\r\n";

function replaceOnce(from, to) {
  if (bundle.includes(to)) return false;
  if (!bundle.includes(from)) throw new Error("pattern not found: " + from.slice(0, 90));
  bundle = bundle.replace(from, to);
  return true;
}

// 1. Margin, Border and More share the open-state path with the visual menus.
replaceOnce(
  [
    "    const toggleImgDropdown = (dropdownId, triggerBtn) => {",
    "      const drop = document.getElementById(dropdownId);",
    "      if (!drop) return;",
    "      const isCurrentlyOpen = drop.classList.contains(\"show\");",
    "      [\"imgBorderDropdown\", \"imgMarginDropdown\", \"imgMoreDropdown\"].forEach((id) => {",
    "        const el = document.getElementById(id);",
    "        if (el) {",
    "          el.classList.remove(\"show\");",
    "          if (id === \"allNotesPopover\") return;",
    "      el.style.position = \"\";",
    "          el.style.top = \"\";",
    "          el.style.left = \"\";",
    "        }",
    "      });",
    "      if (!isCurrentlyOpen) {",
    "        positionDropdownAsPortal(drop, triggerBtn);",
    "        drop.classList.add(\"show\");",
    "        refreshIcons();",
    "      }",
    "    };",
  ].join(CR),
  [
    "    const toggleImgDropdown = (dropdownId, triggerBtn) => {",
    "      const drop = document.getElementById(dropdownId);",
    "      if (!drop) return;",
    "      const isCurrentlyOpen = drop.classList.contains(\"show\");",
    "      document.querySelectorAll(\".itb-dropdown-panel.show\").forEach((el) => {",
    "        el.classList.remove(\"show\");",
    "        el.style.position = \"\";",
    "        el.style.top = \"\";",
    "        el.style.left = \"\";",
    "        el.style.right = \"\";",
    "        el.style.bottom = \"\";",
    "        el.style.zIndex = \"\";",
    "      });",
    "      if (typeof clearItbDropTriggers === \"function\") clearItbDropTriggers();",
    "      else document.querySelectorAll(\"#imgToolbar button[aria-expanded]\").forEach((t) => t.setAttribute(\"aria-expanded\", \"false\"));",
    "      if (!isCurrentlyOpen) {",
    "        positionDropdownAsPortal(drop, triggerBtn);",
    "        drop.classList.add(\"show\");",
    "        triggerBtn?.setAttribute(\"aria-expanded\", \"true\");",
    "        refreshIcons();",
    "      }",
    "    };",
  ].join(CR)
);

// 2. The visual-menu click listener must not clear the open tint that the
//    Margin, Border and More handler just set.
replaceOnce(
  '    tb.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!imageState.selectedImg)return;if(b.id==="imgTbLayoutBtn"){e.stopPropagation();openVisualLayoutDrop("imgLayoutDropdown",b);return}if(b.id==="imgTbPositionBtn"){e.stopPropagation();openVisualLayoutDrop("imgPositionDropdown",b);return}if(b.id==="imgTbOpacityBtn"){e.stopPropagation();openVisualLayoutDrop("imgOpacityDropdown",b);return}closeVisualLayoutDrops()});',
  '    tb.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||!imageState.selectedImg)return;if(b.id==="imgTbLayoutBtn"){e.stopPropagation();openVisualLayoutDrop("imgLayoutDropdown",b);return}if(b.id==="imgTbPositionBtn"){e.stopPropagation();openVisualLayoutDrop("imgPositionDropdown",b);return}if(b.id==="imgTbOpacityBtn"){e.stopPropagation();openVisualLayoutDrop("imgOpacityDropdown",b);return}if(b.id==="imgTbMarginBtn"||b.id==="imgTbBorderBtn"||b.id==="imgTbMoreBtn")return;closeVisualLayoutDrops();["imgMarginDropdown","imgBorderDropdown","imgMoreDropdown"].forEach(id=>document.getElementById(id)?.classList.remove("show"));clearItbDropTriggers()});'
);

// 3. Clearing the image selection also clears every dropdown trigger.
replaceOnce(
  '  clearImageSelection=function(skipSheet=false){closeVisualLayoutDrops();return _clearImageSelectionV4431(skipSheet)};',
  '  clearImageSelection=function(skipSheet=false){closeVisualLayoutDrops();const _r=_clearImageSelectionV4431(skipSheet);clearItbDropTriggers();return _r};'
);

// 4. One outside-click path closes every image panel; option clicks clear the
//    trigger even when the panel closes itself.
replaceOnce(
  '    document.addEventListener("click",e=>{if(!e.target.closest("#imgToolbar,#imgLayoutDropdown,#imgPositionDropdown,#imgOpacityDropdown"))closeVisualLayoutDrops()});',
  '    document.addEventListener("click",e=>{if(e.target.closest(".itb-dropdown-panel .itb-drop-opt")){queueMicrotask(()=>{if(!document.querySelector(".itb-dropdown-panel.show"))clearItbDropTriggers()});return}if(!e.target.closest("#imgToolbar,.itb-dropdown-panel")){document.querySelectorAll(".itb-dropdown-panel.show").forEach(el=>el.classList.remove("show"));clearItbDropTriggers()}});'
);

fs.writeFileSync(bundleFile, bundle, "latin1");
console.log("P99 bundle edits applied");

const start = "/* P99 - IMAGE TOOLBAR DROPDOWN POLISH */";
const end = "/* END P99 */";
const block = `${start}
html[data-theme] body .itb-dropdown-panel .itb-drop-opt.active .itb-drop-hint {
  color: var(--fg-secondary, #475569) !important;
}
html[data-theme] body .itb-dropdown-panel .itb-drop-opt.active .itb-opt-icon {
  opacity: 1 !important;
}
html[data-theme] body .itb-dropdown-panel .itb-dropdown-note {
  padding: 8px 10px 6px !important;
  margin-top: 4px !important;
  border-top: 1px solid var(--tb-line-soft) !important;
  color: var(--fg-muted, #64748b) !important;
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 400 !important;
  line-height: 1.45 !important;
}
html[data-theme] body .itb-dropdown-panel .visual-opacity-grid {
  gap: 4px !important;
  padding: 2px !important;
}
html[data-theme] body .itb-dropdown-panel .visual-opacity-grid button {
  height: 36px !important;
  padding: 0 6px !important;
  border: 1px solid transparent !important;
  border-radius: 8px !important;
  background: color-mix(in srgb, var(--fg, #0f172a) 4%, transparent) !important;
  color: var(--fg, #0f172a) !important;
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  font-size: 13px !important;
  font-weight: 500 !important;
  box-shadow: none !important;
  transition: background-color .16s cubic-bezier(.22, 1, .36, 1), color .16s cubic-bezier(.22, 1, .36, 1) !important;
}
html[data-theme] body .itb-dropdown-panel .visual-opacity-grid button:hover {
  background: var(--tb-plate-hover) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body .itb-dropdown-panel .visual-opacity-grid button.active {
  background: var(--tb-accent-soft) !important;
  border-color: transparent !important;
  color: var(--tb-accent-ink, var(--accent, #517153)) !important;
}
html[data-theme] body .itb-dropdown-panel .visual-opacity-grid button:focus-visible {
  outline: none !important;
  box-shadow: 0 0 0 3px var(--tb-ring) !important;
}
html[data-theme="dark"] body #imgSheet .img-sheet-item.danger {
  color: color-mix(in srgb, var(--danger, #ef4444) 78%, #ffffff) !important;
}
${end}`;

let css = fs.readFileSync(cssFile, "latin1");
const re = /\/\* P99 - IMAGE TOOLBAR DROPDOWN POLISH \*\/[\s\S]*?\/\* END P99 \*\//;
if (re.test(css)) css = css.replace(re, block);
else css += "\n" + block + "\n";
fs.writeFileSync(cssFile, css, "latin1");
console.log("P99 CSS block written");
