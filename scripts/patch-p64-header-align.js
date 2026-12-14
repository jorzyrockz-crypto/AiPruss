/*
 * P64 - center the phone top bar.
 *
 * The phone header had 8px padding on top and none at the bottom, so the menu
 * button, the back button, the title block and the actions all sat 4px low and
 * touched the bottom rule: 9px of space above, 1px below.
 *
 * The header now keeps a 5px minimum at the top and the bottom, adds the safe
 * areas to its height, and centers the row in the box that is left.
 *
 * Idempotent, latin1, appends one block to paperuss-docs.css. Running it again
 * replaces the block with the current version.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P64 - center the phone top bar';

const block = [
  '',
  MARK + ' */',
  '/* The old padding was 8px on top and 0 at the bottom, so the menu button,',
  '   the back button, the title block and the actions all sat 4px low and',
  '   touched the bottom rule: 9px of space above, 1px below. */',
  '@media (max-width: 640px) {',
  '  #appHeader {',
  '    padding-top: max(5px, var(--paperuss-sat)) !important;',
  '    padding-bottom: max(5px, var(--paperuss-sab)) !important;',
  '    height: calc(54px + max(0px, var(--paperuss-sat)) + max(0px, var(--paperuss-sab))) !important;',
  '    min-height: calc(54px + max(0px, var(--paperuss-sat)) + max(0px, var(--paperuss-sab))) !important;',
  '    align-items: center !important;',
  '  }',
  '  #appHeader > .menu-toggle,',
  '  #appHeader .header-document-zone,',
  '  #appHeader .editor-topbar-actions.header-document-actions {',
  '    align-self: center !important;',
  '  }',
  '}',
  ''
].join('\n');

const start = css.indexOf(MARK);
if (start >= 0) {
  css = css.slice(0, start).replace(/\s*$/, '\n');
}
if (css.includes(block)) {
  fs.writeFileSync(file, css, 'latin1');
  console.log('P64 already present, nothing to do.');
  process.exit(0);
}
css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log(start >= 0 ? 'P64 updated.' : 'P64 patched.');
