/*
 * P84b - every phone theme switch follows any theme change.
 *
 * P84 gave both phone controls one sync helper, but the sync only ran when the
 * overflow menu opened, when the drawer opened, or on a click. A theme change
 * from anywhere else (the settings picker, the header button, a restore) left
 * the hidden menu item and the drawer row with the old label and icon.
 *
 * This adds one watcher on the data-theme attribute of <html>, and one small
 * wrapper that syncs both controls. setTheme() is the only writer of that
 * attribute, so the watcher sees every change.
 *
 * Idempotent, latin1, string replacement only, line endings kept.
 */
const fs = require('fs');
const path = require('path');

const jsFile = path.join(__dirname, '..', 'assets', 'bundle-10.js');
let js = fs.readFileSync(jsFile, 'latin1');
const MARK = 'P84b - every phone theme switch follows any theme change';

if (js.includes(MARK)) {
  console.log('P84b already present in bundle-10.js.');
  process.exit(0);
}

function eolAt(text, at) {
  const m = /^(\r\r\n|\r\n|\n)/.exec(text.slice(at));
  return m ? m[1] : '\n';
}

const anchorRe = /      btn\.setAttribute\("aria-pressed", String\(dark\)\);\r*\n    \};(\r*\n)(    \/\* P81 - the phone overflow menu names the mode it will switch to\. \*\/)/;
const match = anchorRe.exec(js);
if (!match) {
  console.error('P84b: shared helper end not found. Nothing changed.');
  process.exit(1);
}
if (js.split('window.paperussSyncThemeSwitch = function').length - 1 !== 1) {
  console.error('P84b: shared helper not found exactly once. Nothing changed.');
  process.exit(1);
}

const at = match.index + match[0].length - match[2].length;
const eol = eolAt(js, match.index + '      btn.setAttribute("aria-pressed", String(dark));'.length);

const block = [
  '    /* P84b - every phone theme switch follows any theme change, not only a',
  '       menu open or a click. One watcher sees the data-theme attribute. */',
  '    window.paperussSyncPhoneThemeSwitches = function () {',
  '      window.paperussSyncThemeSwitch("mobileThemeBtn", "mobileThemeLabel");',
  '      window.paperussSyncThemeSwitch("phoneDrawerThemeBtn", "phoneDrawerThemeLabel");',
  '    };',
  '    try {',
  '      new MutationObserver(function () {',
  '        window.paperussSyncPhoneThemeSwitches();',
  '      }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });',
  '    } catch (_) {}',
  '    window.paperussSyncPhoneThemeSwitches();'
].join(eol);

js = js.slice(0, at) + block + eol + js.slice(at);

fs.writeFileSync(jsFile, js, 'latin1');
console.log('P84b patched bundle-10.js.');
