/*
 * P74 - the phone find panel keeps its four controls on one line.
 *
 * At 720px and below the find row wraps (flex-wrap:wrap, input flex 1 1 190px).
 * On a 390px screen those parts do not fit: the input takes its 190px basis,
 * then the count and the three buttons fill the line, so the close button drops
 * to a second line and the panel grows to about 86px with one lone "x" under
 * the field.
 *
 * The fix: at phone width the row does not wrap, the input starts from 0 and
 * grows, and the count gets a smaller box. Every control stays on one line and
 * the panel keeps its 32px field plus padding.
 *
 * Idempotent, latin1, appends one block at the end of paperuss-docs.css.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P74 - the phone find panel keeps its four controls';

const block = [
  '',
  MARK + ' on one line. */',
  '@media (max-width: 640px) {',
  '  #editorFindPanel .editor-find-row { flex-wrap: nowrap; }',
  '  #editorFindPanel .editor-find-input { flex: 1 1 0; min-width: 0; }',
  '  #editorFindPanel .editor-find-count { min-width: 40px; }',
  '}',
  ''
].join('\n');

if (css.includes(MARK)) {
  console.log('P74 already present, nothing to do.');
  process.exit(0);
}

css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log('P74 patched.');
