/*
 * P81 - the phone "More actions" menu carries a dark / light mode item.
 *
 * The theme button lives in the desktop header cluster (#themeToggle), and
 * that cluster is display:none on a phone, so a phone had no way to change the
 * theme. The phone top bar has one overflow menu, #mobileActionsPanel, opened
 * by the ellipsis button. The item here adds the same toggle there, names the
 * mode it will switch to, and calls the existing #themeToggle handler, so one
 * code path still owns the theme.
 *
 * Idempotent, latin1. Inserts three small pieces into assets/bundle-10.js and
 * keeps the line endings around each insertion.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'bundle-10.js');
let js = fs.readFileSync(file, 'latin1');
const MARK = 'mobileThemeBtn';

if (js.includes(MARK)) {
  console.log('P81 already present, nothing to do.');
  process.exit(0);
}

function eolAfter(text, at) {
  const m = /^(\r\r\n|\r\n|\n)/.exec(text.slice(at));
  return m ? m[1] : '\n';
}

// 1. The menu item, first in the overflow menu.
const panelAnchor = '<div class="mobile-actions-panel" id="mobileActionsPanel">';
let at = js.indexOf(panelAnchor);
if (at < 0) {
  console.error('mobile actions panel not found, nothing changed.');
  process.exit(1);
}
let eol = eolAfter(js, at + panelAnchor.length);
const item =
  eol + eol +
  '          <button class="profile-menu-item" id="mobileThemeBtn" aria-pressed="false"><i data-lucide="moon" class="w-4 h-4"></i> <span id="mobileThemeLabel">Dark mode</span></button>';
js = js.slice(0, at + panelAnchor.length) + item + js.slice(at + panelAnchor.length);

// 2. The label sync and the click handler, beside the other phone menu bindings.
const closeAnchor = 'const closeMobileActions = () => mobileActionsPanel?.classList.remove("show");';
at = js.indexOf(closeAnchor);
if (at < 0) {
  console.error('mobile actions binding not found, nothing changed.');
  process.exit(1);
}
let end = at + closeAnchor.length;
eol = eolAfter(js, end);
const handler = [
  '',
  '    /* P81 - the phone overflow menu names the mode it will switch to. */',
  '    const syncMobileThemeMenuItem = () => {',
  '      const btn = document.getElementById("mobileThemeBtn");',
  '      if (!btn) return;',
  '      const dark = document.documentElement.getAttribute("data-theme") === "dark";',
  '      const label = document.getElementById("mobileThemeLabel");',
  '      if (label) label.textContent = dark ? "Light mode" : "Dark mode";',
  '      const icon = btn.querySelector("i");',
  '      if (icon) icon.setAttribute("data-lucide", dark ? "sun" : "moon");',
  '      btn.setAttribute("aria-pressed", String(dark));',
  '    };',
  '    const mobileThemeBtn = document.getElementById("mobileThemeBtn");',
  '    if (mobileThemeBtn) {',
  '      mobileThemeBtn.onclick = () => {',
  '        closeMobileActions();',
  '        document.getElementById("themeToggle")?.click();',
  '        syncMobileThemeMenuItem();',
  '        refreshIcons?.();',
  '      };',
  '    }'
].join(eol);
js = js.slice(0, end) + handler + js.slice(end);

// 3. Refresh the label each time the menu opens.
const openAnchor = '        mobileActionsPanel?.classList.toggle("show");';
at = js.indexOf(openAnchor);
if (at < 0) {
  console.error('mobile actions toggle not found, nothing changed.');
  process.exit(1);
}
eol = eolAfter(js, at);
js = js.slice(0, at) + '        syncMobileThemeMenuItem();' + eol + js.slice(at);

fs.writeFileSync(file, js, 'latin1');
console.log('P81 patched.');
