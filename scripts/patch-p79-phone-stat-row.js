/*
 * P79 - the phone dashboard counts are one quiet block, not four boxes.
 *
 * The dashboard counts ("4 notes", "0 open tasks", ...) are a plain line of
 * text with a middot between the parts. P72 gave every `.ap-dash-stats article`
 * the flat panel look (a #fffdf8 fill and a 1px line, tuned for cards), so on a
 * phone the same counts turned into four small bordered boxes. The inline row
 * styles still won the layout, so each box hugged its text and carried a
 * trailing middot, and the last box wrapped onto a second line.
 *
 * The fix keeps the flat look but gives the counts their own shape at phone
 * width: no fill, no line, no shadow, no middot, and a two-column grid so the
 * four counts line up and never leave a middot at the end of a row. Wide
 * screens keep the one-line row they already have.
 *
 * Idempotent, latin1. Appends one block at the end of paperuss-docs.css.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P79 - the phone dashboard counts are one quiet block';

const block = [
  MARK + ', not four boxes. */',
  '@media (max-width: 640px) {',
  '  #apWorkspaceDashboard .ap-dash-stats {',
  '    display: grid !important;',
  '    grid-template-columns: repeat(2, minmax(0, 1fr));',
  '    gap: 6px 18px !important;',
  '    margin: 0 0 14px !important;',
  '  }',
  '  #apWorkspaceDashboard .ap-dash-stats article {',
  '    display: inline-flex !important;',
  '    align-items: baseline;',
  '    gap: 5px;',
  '    padding: 0 !important;',
  '    border: 0 !important;',
  '    border-radius: 0 !important;',
  '    background: transparent !important;',
  '    box-shadow: none !important;',
  '  }',
  '  #apWorkspaceDashboard .ap-dash-stats article:not(:last-child)::after {',
  '    content: none !important;',
  '  }',
  '}',
  ''
].join('\n');

const at = css.indexOf(MARK);
if (at >= 0) {
  css = css.slice(0, at).replace(/\s*$/, '\n') + block;
  fs.writeFileSync(file, css, 'latin1');
  console.log('P79 rewritten.');
  process.exit(0);
}

css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log('P79 patched.');
