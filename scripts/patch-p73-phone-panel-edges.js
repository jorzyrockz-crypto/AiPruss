/*
 * P73 - the phone panels keep a visible edge and visible inner lines in the
 * dark theme and in the Zen themes.
 *
 * P72 gave the panels one solid fill (--surface) and a 1px line mixed from --fg.
 * Two things went missing as a result:
 *   1. The lines inside the panels (header, toolbar, row and field borders, the
 *      sheet grip) still used --border. In the dark theme --border is #23352B on
 *      a #111C16 fill (1.35:1) and in the light theme #E2E8F0 on white (1.18:1),
 *      so the panel lost the lines that hold it together.
 *   2. In the dark theme the 26% line reads 2.2:1 on the fill, so the panel edge
 *      is soft.
 *
 * The fix: the panels hand their own line to --border, so every inner line uses
 * the same colour as the edge. In the dark theme the line goes to 38% of --fg
 * (3.2:1 on the fill). The fill stays --surface in every theme: the 3% --fg
 * step was measured at 1.13 -> 1.15 from the page, no gain, so it is gone.
 *
 * Idempotent, latin1. Appends one block at the end of paperuss-docs.css, and
 * removes the older 3% fill line if that block is already there.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P73 - the phone panels keep a visible edge';

const FILL_LINE = '\n    background: color-mix(in srgb, var(--fg) 3%, var(--surface)) !important;';

const PANELS = [
  '#notifPanel',
  '.profile-panel',
  '#imgSheet',
  '#tblSheet',
  '#tblTools',
  '#editorFindPanel'
];

const block = [
  '',
  MARK + ' and visible inner',
  '   lines in the dark theme and in the Zen themes. */',
  '@media (max-width: 640px) {',
  '  body ' + PANELS.join(',\n  body ') + ' {',
  '    --flat-line: color-mix(in srgb, var(--fg) 26%, transparent);',
  '    --border: var(--flat-line);',
  '    border-color: var(--flat-line) !important;',
  '  }',
  '  [data-theme="dark"] body ' + PANELS.join(',\n  [data-theme="dark"] body ') + ' {',
  '    --flat-line: color-mix(in srgb, var(--fg) 38%, transparent);',
  '  }',
  '}',
  ''
].join('\n');

if (css.includes(MARK)) {
  if (!css.includes(FILL_LINE)) {
    console.log('P73 already present, nothing to do.');
    process.exit(0);
  }
  css = css.split(FILL_LINE).join('');
  fs.writeFileSync(file, css, 'latin1');
  console.log('P73 fill line removed.');
  process.exit(0);
}

css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log('P73 patched.');
