/*
 * P84 - one shared helper names and draws the phone theme switch.
 *
 * P81 added the label + icon sync for the top-bar overflow menu item, and P83
 * copied it for the drawer row. This moves the sync into one global helper,
 * window.paperussSyncThemeSwitch(btnId, labelId), and both controls call it. The
 * click bindings stay separate: the menu item also closes the menu, and the
 * drawer row is bound once per drawer open.
 *
 * Idempotent, latin1, string / regex replacement only, line endings kept.
 */
const fs = require('fs');
const path = require('path');

const jsFile = path.join(__dirname, '..', 'assets', 'bundle-10.js');
let js = fs.readFileSync(jsFile, 'latin1');
const MARK = 'P84 - one helper names and draws the theme switch';

if (js.includes(MARK)) {
  console.log('P84 already present in bundle-10.js.');
  process.exit(0);
}

function eolAt(text, at) {
  const m = /^(\r\r\n|\r\n|\n)/.exec(text.slice(at));
  return m ? m[1] : '\n';
}

// 1. The shared helper plus the shortened menu-item sync.
const p81Start = '    /* P81 - the phone overflow menu names the mode it will switch to. */';
const p81Re = new RegExp(
  '    \\/\\* P81 - the phone overflow menu names the mode it will switch to\\. \\*\\/' +
  '[\\s\\S]*?btn\\.setAttribute\\("aria-pressed", String\\(dark\\)\\);\\r*\\n    \\};'
);
const p81Match = p81Re.exec(js);
if (!p81Match) {
  console.error('P84: P81 sync block not found. Nothing changed.');
  process.exit(1);
}
if (js.split(p81Start).length - 1 !== 1) {
  console.error('P84: P81 sync block matched more than once. Nothing changed.');
  process.exit(1);
}
const eol = eolAt(js, p81Match.index + p81Start.length);

const p81New = [
  '    /* P84 - one helper names and draws the theme switch for every phone',
  '       control. The label and the icon follow the mode. */',
  '    window.paperussSyncThemeSwitch = function (btnId, labelId) {',
  '      var btn = document.getElementById(btnId);',
  '      if (!btn) return;',
  '      var dark = document.documentElement.getAttribute("data-theme") === "dark";',
  '      var label = document.getElementById(labelId);',
  '      if (label) label.textContent = dark ? "Light mode" : "Dark mode";',
  '      var icon = btn.querySelector("i, svg");',
  '      var name = dark ? "sun" : "moon";',
  '      if (icon && icon.getAttribute("data-lucide") !== name) {',
  '        var next = document.createElement("i");',
  '        next.className = "w-4 h-4";',
  '        next.setAttribute("data-lucide", name);',
  '        icon.replaceWith(next);',
  '        try {',
  '          if (window.lucide && window.lucide.createIcons) window.lucide.createIcons();',
  '          else if (typeof refreshIcons === "function") refreshIcons();',
  '        } catch (_) {}',
  '      }',
  '      btn.setAttribute("aria-pressed", String(dark));',
  '    };',
  '    /* P81 - the phone overflow menu names the mode it will switch to. */',
  '    const syncMobileThemeMenuItem = () => {',
  '      if (typeof window.paperussSyncThemeSwitch === "function") {',
  '        window.paperussSyncThemeSwitch("mobileThemeBtn", "mobileThemeLabel");',
  '      }',
  '    };'
].join(eol);

js = js.slice(0, p81Match.index) + p81New + js.slice(p81Match.index + p81Match[0].length);

// 2. The drawer row uses the same helper.
const p83Re = new RegExp(
  '  \\/\\* P83 - the phone drawer carries the dark \\/ light switch\\. CSS hides the' +
  '[\\s\\S]*?btn\\.setAttribute\\("aria-pressed", String\\(dark\\)\\);\\r*\\n  \\}'
);
const p83Match = p83Re.exec(js);
if (!p83Match) {
  console.error('P84: P83 sync block not found. Nothing changed.');
  process.exit(1);
}
const drawerEol = eolAt(js, p83Match.index + '  /* P83 - the phone drawer carries the dark / light switch. CSS hides the'.length);

const p83New = [
  '  /* P84 - the label and icon sync is shared; see paperussSyncThemeSwitch. */',
  '  function syncDrawerTheme() {',
  '    if (typeof window.paperussSyncThemeSwitch === "function") {',
  '      window.paperussSyncThemeSwitch("phoneDrawerThemeBtn", "phoneDrawerThemeLabel");',
  '    }',
  '  }'
].join(drawerEol);

js = js.slice(0, p83Match.index) + p83New + js.slice(p83Match.index + p83Match[0].length);

fs.writeFileSync(jsFile, js, 'latin1');
console.log('P84 patched bundle-10.js.');
