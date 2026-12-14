/*
 * P83 - the phone drawer carries the dark / light switch too.
 *
 * P81 put the switch in #mobileActionsPanel, the top-bar overflow menu, and CSS
 * hides that menu below 640px (.mobile-actions-wrap). The phone "More" tab
 * opens the sidebar drawer instead, so a phone had no switch at all.
 *
 * This adds one row to the bottom of the sidebar, before the storage footer. It
 * is display:none above 640px (the desktop header keeps #themeToggle), and the
 * same sync + click code as P81: the row clicks the real #themeToggle, so one
 * code path still owns the theme.
 *
 * Idempotent, latin1, keeps the line endings at each insertion point, string
 * replacements only.
 */
const fs = require('fs');
const path = require('path');

const jsFile = path.join(__dirname, '..', 'assets', 'bundle-10.js');
const cssFile = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');

function eolAt(text, at) {
  const m = /^(\r\r\n|\r\n|\n)/.exec(text.slice(at));
  return m ? m[1] : '\n';
}

// ---------- bundle-10.js ----------
let js = fs.readFileSync(jsFile, 'latin1');
const JS_MARK = 'P83 - the phone drawer carries the dark / light switch';
// P84 moves the label + icon sync into one shared helper and drops this mark, so
// treat the P84 block as "already applied" too.
const JS_DONE_MARKS = [JS_MARK, 'P84 - the label and icon sync is shared'];
let jsChanged = false;

if (!JS_DONE_MARKS.some((mark) => js.includes(mark))) {
  // 1. The row in the sidebar, just above the storage footer.
  const footerAnchor = '    <div class="sidebar-footer">';
  const at = js.indexOf(footerAnchor);
  if (at < 0) {
    console.error('P83: sidebar footer not found. Nothing changed.');
    process.exit(1);
  }
  if (js.split(footerAnchor).length - 1 !== 1) {
    console.error('P83: sidebar footer matched more than once. Nothing changed.');
    process.exit(1);
  }
  const eol = eolAt(js, at);
  const row = '    <button type="button" class="phone-drawer-theme" id="phoneDrawerThemeBtn" aria-pressed="false"><i data-lucide="moon" class="w-4 h-4"></i> <span id="phoneDrawerThemeLabel">Dark mode</span></button>';
  js = js.slice(0, at) + row + eol + js.slice(at);

  // 2. The sync and the click handler, straight after the drawer helper, plus a
  //    sync each time the drawer opens.
  const oldDrawer = [
    '    document.body.classList.toggle("phone-drawer-open", !!open);',
    '  }'
  ].join('\n');
  const oldDrawerCrlf = [
    '    document.body.classList.toggle("phone-drawer-open", !!open);',
    '  }'
  ].join('\r\n');
  const useCrlf = js.includes(oldDrawerCrlf) && !js.includes(oldDrawer);
  const oldBlock = useCrlf ? oldDrawerCrlf : oldDrawer;
  const drawerEol = useCrlf ? '\r\n' : '\n';
  if (js.split(oldBlock).length - 1 !== 1) {
    console.error('P83: drawer helper not found once. Nothing changed.');
    process.exit(1);
  }
  const newBlock = [
    '    document.body.classList.toggle("phone-drawer-open", !!open);',
    '    if (open) { bindDrawerTheme(); syncDrawerTheme(); }',
    '  }',
    '',
    '  /* P83 - the phone drawer carries the dark / light switch. CSS hides the',
    '     top-bar overflow menu below 640px, so the drawer needs its own row. The',
    '     row clicks the real #themeToggle, so one path owns the theme. */',
    '  function syncDrawerTheme() {',
    '    var btn = document.getElementById("phoneDrawerThemeBtn");',
    '    if (!btn) return;',
    '    var dark = document.documentElement.getAttribute("data-theme") === "dark";',
    '    var label = document.getElementById("phoneDrawerThemeLabel");',
    '    if (label) label.textContent = dark ? "Light mode" : "Dark mode";',
    '    var icon = btn.querySelector("i, svg");',
    '    var name = dark ? "sun" : "moon";',
    '    if (icon && icon.getAttribute("data-lucide") !== name) {',
    '      var next = document.createElement("i");',
    '      next.className = "w-4 h-4";',
    '      next.setAttribute("data-lucide", name);',
    '      icon.replaceWith(next);',
    '      try { if (window.lucide && window.lucide.createIcons) window.lucide.createIcons(); } catch (_) {}',
    '    }',
    '    btn.setAttribute("aria-pressed", String(dark));',
    '  }',
    '  function bindDrawerTheme() {',
    '    var btn = document.getElementById("phoneDrawerThemeBtn");',
    '    if (!btn || btn.dataset.p83Bound) return;',
    '    btn.dataset.p83Bound = "1";',
    '    btn.addEventListener("click", function (event) {',
    '      event.preventDefault();',
    '      var toggle = document.getElementById("themeToggle");',
    '      if (toggle) toggle.click();',
    '      syncDrawerTheme();',
    '    });',
    '    syncDrawerTheme();',
    '  }'
  ].join(drawerEol);
  js = js.replace(oldBlock, newBlock);
  jsChanged = true;
}

if (jsChanged) {
  fs.writeFileSync(jsFile, js, 'latin1');
  console.log('P83 patched bundle-10.js.');
} else {
  console.log('P83 already present in bundle-10.js.');
}

// ---------- paperuss-docs.css ----------
let css = fs.readFileSync(cssFile, 'latin1');
const CSS_MARK = '/* P83 - the phone drawer carries the dark / light switch. */';

const block = [
  CSS_MARK,
  '/* Off on a wide screen: the header keeps #themeToggle there. */',
  '#phoneDrawerThemeBtn {',
  '  display: none;',
  '}',
  '@media (max-width: 640px) {',
  '  #sidebar #phoneDrawerThemeBtn {',
  '    display: flex !important;',
  '    align-items: center;',
  '    gap: 8px;',
  '    width: 100%;',
  '    margin: 8px 0 0 !important;',
  '    padding: 9px 10px !important;',
  '    border: 0 !important;',
  '    border-radius: 8px !important;',
  '    background: transparent !important;',
  '    color: var(--fg) !important;',
  '    font: inherit;',
  '    font-size: 13px !important;',
  '    text-align: left;',
  '    cursor: pointer;',
  '  }',
  '  #sidebar #phoneDrawerThemeBtn:hover,',
  '  #sidebar #phoneDrawerThemeBtn:focus-visible {',
  '    background: var(--hover) !important;',
  '  }',
  '  #sidebar #phoneDrawerThemeBtn svg {',
  '    width: 16px;',
  '    height: 16px;',
  '  }',
  '}',
  ''
].join('\n');

const cssAt = css.indexOf(CSS_MARK);
if (cssAt >= 0) {
  css = css.slice(0, cssAt).replace(/\s*$/, '\n') + block;
  fs.writeFileSync(cssFile, css, 'latin1');
  console.log('P83 rewrote its CSS block.');
} else {
  css = css.replace(/\s*$/, '\n') + block;
  fs.writeFileSync(cssFile, css, 'latin1');
  console.log('P83 patched paperuss-docs.css.');
}
