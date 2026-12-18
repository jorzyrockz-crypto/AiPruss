/* P95 - toolbar dropdown open state.

   Toolbar dropdown triggers show a real open state: toggleDropdown() and
   closeAllDropdowns() clear aria-expanded on closed triggers, and the open
   trigger gets aria-expanded="true". Image and table menus sync their own
   triggers. The CSS (P93/P94/P95) tints any trigger with aria-expanded="true".
   Idempotent; keeps each file's line endings. */
const fs = require("fs");
const path = require("path");
const CR = "\r\r\n";

function patchFile(name, edits) {
  const file = path.join(__dirname, "..", "assets", name);
  let text = fs.readFileSync(file, "latin1");
  let changed = 0;
  for (const [from, to] of edits) {
    if (text.includes(to)) continue;
    if (!text.includes(from)) throw new Error(`${name}: pattern not found: ${from.slice(0, 60)}`);
    text = text.replace(from, to);
    changed++;
  }
  if (changed) fs.writeFileSync(file, text, "latin1");
  console.log(`${name}: ${changed} edit(s)`);
}

// 5. Every table submenu close path clears aria-expanded once.
{
  const file = path.join(__dirname, "..", "assets", "bundle-10.js");
  const text = fs.readFileSync(file, "latin1");
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const needle = 'document.querySelectorAll(".tbl-submenu").forEach((m) => m.classList.remove("show"));';
  const clear = 'document.querySelectorAll("#tblTools button[aria-expanded]").forEach((b) => b.setAttribute("aria-expanded", "false"));';
  let out = text.replace(new RegExp(`${esc(clear)}(?:\\s*${esc(clear)})+`, "g"), clear);
  out = out.replace(new RegExp(`${esc(needle)}(?!\\s*${esc(clear)})`, "g"), needle + clear);
  if (out !== text) {
    fs.writeFileSync(file, out, "latin1");
    console.log("bundle-10.js: table menu clear paths updated");
  }
}

const clearTriggers = [
  "    Object.keys(DROPDOWN_TRIGGERS).forEach((dropId) => {",
  "      const panel = document.getElementById(dropId);",
  '      if (!panel || !panel.classList.contains("show")) {',
  "        const trigger = document.getElementById(DROPDOWN_TRIGGERS[dropId]);",
  '        if (trigger) trigger.setAttribute("aria-expanded", "false");',
  "      }",
  "    });",
];

patchFile("bundle-10.js", [
  // 1. toggleDropdown: clear closed triggers, set the open trigger.
  [
    [
      "    });",
      "    if (!was) {",
      '      positionDropdownAsPortal(drop, DROPDOWN_TRIGGERS[id] || "");',
      '      drop.classList.add("show");',
      "    }",
      "  }",
    ].join(CR),
    [
      "    });",
      ...clearTriggers,
      "    if (!was) {",
      '      positionDropdownAsPortal(drop, DROPDOWN_TRIGGERS[id] || "");',
      '      drop.classList.add("show");',
      "      const openTrigger = DROPDOWN_TRIGGERS[id] ? document.getElementById(DROPDOWN_TRIGGERS[id]) : null;",
      '      if (openTrigger) openTrigger.setAttribute("aria-expanded", "true");',
      "    }",
      "  }",
    ].join(CR),
  ],
  // 2. closeAllDropdowns: clear closed triggers.
  [
    [
      '    const pill = document.getElementById("docStatsPill");',
      '    if (pill) pill.classList.remove("active");',
      "    setNotifPanelOpen(false);",
      "  }",
    ].join(CR),
    [
      ...clearTriggers,
      '    const pill = document.getElementById("docStatsPill");',
      '    if (pill) pill.classList.remove("active");',
      "    setNotifPanelOpen(false);",
      "  }",
    ].join(CR),
  ],
  // 3. Image visual menus: one trigger map for open and close.
  [
    [
      '  function closeVisualLayoutDrops(){["imgLayoutDropdown","imgPositionDropdown","imgOpacityDropdown"].forEach(id=>document.getElementById(id)?.classList.remove("show"))}',
      "  function openVisualLayoutDrop(id,trigger){",
      '    const drop=document.getElementById(id);if(!drop)return;const open=drop.classList.contains("show");document.querySelectorAll(".itb-dropdown-panel.show").forEach(el=>el.classList.remove("show"));if(!open){positionDropdownAsPortal(drop,trigger);drop.classList.add("show");refreshIcons()}',
      "  }",
    ].join(CR),
    [
      '  var ITB_DROP_TRIGGERS={imgLayoutDropdown:"imgTbLayoutBtn",imgPositionDropdown:"imgTbPositionBtn",imgOpacityDropdown:"imgTbOpacityBtn",imgMarginDropdown:"imgTbMarginBtn",imgBorderDropdown:"imgTbBorderBtn",imgMoreDropdown:"imgTbMoreBtn"};',
      '  function clearItbDropTriggers(){Object.keys(ITB_DROP_TRIGGERS).forEach(k=>{const t=document.getElementById(ITB_DROP_TRIGGERS[k]);if(t)t.setAttribute("aria-expanded","false")})}',
      '  function closeVisualLayoutDrops(){clearItbDropTriggers();["imgLayoutDropdown","imgPositionDropdown","imgOpacityDropdown"].forEach(id=>document.getElementById(id)?.classList.remove("show"))}',
      "  function openVisualLayoutDrop(id,trigger){",
      '    const drop=document.getElementById(id);if(!drop)return;const open=drop.classList.contains("show");document.querySelectorAll(".itb-dropdown-panel.show").forEach(el=>el.classList.remove("show"));clearItbDropTriggers();if(!open){positionDropdownAsPortal(drop,trigger);drop.classList.add("show");(trigger||document.getElementById(ITB_DROP_TRIGGERS[id]))?.setAttribute("aria-expanded","true");refreshIcons()}',
      "  }",
    ].join(CR),
  ],
  // 4. Table submenu: mark the open trigger.
  [
    [
      "    if (isOpen) return;",
      "    menu.classList.add(\"show\");",
    ].join(CR),
    [
      "    if (isOpen) return;",
      "    menu.classList.add(\"show\");",
      '    triggerEl?.setAttribute("aria-expanded", "true");',
    ].join(CR),
  ],
]);

patchFile("doc-surface-adapter.js", [
  [
    [
      "    function toggleMenu(triggerBtn) {",
      "      const menu = drop();",
      "      if (!menu) return;",
      '      const wasOpen = menu.classList.contains("show");',
      '      document.querySelectorAll(".text-color-dropdown,.text-effects-dropdown,.hl-dropdown,.sz-dropdown,.font-style-dropdown,.para-style-dropdown,.line-spacing-dropdown,.align-dropdown,.insert-dropdown,.lists-dropdown,.format-more-dropdown,.table-grid-picker,.tag-popover").forEach((m) => {',
      '        if (m !== menu) m.classList.remove("show");',
      "      });",
    ].join("\n"),
    [
      "    function toggleMenu(triggerBtn) {",
      "      const menu = drop();",
      "      if (!menu) return;",
      '      const wasOpen = menu.classList.contains("show");',
      '      const closedTriggers = { paraStyleDropdown: "paraStyleBtn", fontStyleDropdown: "fontStyleBtn", szDropdown: "szBtn", hlDropdown: "hlBtn", textColorDropdown: "textColorBtn", alignDropdown: "alignBtn", lineSpacingDropdown: "lineSpacingBtn", insertDropdown: "insertMenuBtn", listsDropdown: "listsBtn", textEffectsDropdown: "textEffectsBtn", tableGridPicker: "tableBtn", tagPopover: "tagTriggerBtn" };',
      '      document.querySelectorAll(".text-color-dropdown,.text-effects-dropdown,.hl-dropdown,.sz-dropdown,.font-style-dropdown,.para-style-dropdown,.line-spacing-dropdown,.align-dropdown,.insert-dropdown,.lists-dropdown,.format-more-dropdown,.table-grid-picker,.tag-popover").forEach((m) => {',
      "        if (m !== menu) {",
      '          m.classList.remove("show");',
      "          const trigger = closedTriggers[m.id] ? document.getElementById(closedTriggers[m.id]) : null;",
      '          if (trigger) trigger.setAttribute("aria-expanded", "false");',
      "        }",
      "      });",
    ].join("\n"),
  ],
]);
