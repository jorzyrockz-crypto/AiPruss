/*
 * P75 - the other phone floating panels keep their edge and their inner lines
 * in the dark theme and in the Zen themes.
 *
 * P73 gave six panels a stronger edge and handed their line to --border. The
 * rest of the floating family (the more menu, the tag popover, the sort and
 * inspector popovers, the bottom sheets of the dropdowns, the context menus)
 * still used the older floating contract: in the dark theme a #23352B or
 * rgba(221,232,217,.17) line on a #0C1610 fill (1.35:1 or less), an rgba(.,.96)
 * fill over the page, and a 40-60px drop shadow that P72 removed from the other
 * panels. Their inner dividers used --border-muted, about 1.15:1 on the fill.
 *
 * The fix is the same one the six panels got: one --surface fill, no shadow, no
 * blur, a 26% --fg line (38% in the dark theme), and the inner lines follow the
 * edge through --border and --border-muted. The fill sits on --bg as an opaque
 * backing layer, because the format bar hands a 92% surface to the menus it
 * holds, and a menu must not show the page through it.
 *
 * The doc hub is not in this list on purpose. A phone never shows it: the
 * header action cluster that holds it is display:none at 640px and below
 * (`.header.document-open.mobile-editor-visible .header-actions`), and the
 * phone "More document actions" button opens the phone document sheet instead
 * (assets/bundle-10.js, phoneDocumentSheet), which carries the export, print
 * and share rows itself. The .doc-hub-panel phone rule at line ~4255 is left
 * as it is, for the wide layout.
 *
 * Idempotent, latin1. Appends one block at the end of paperuss-docs.css.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P75 - the other phone floating panels keep their edge and';

const PANELS = [
  '.editor-more-panel',
  '.tag-popover',
  '.sort-popover',
  '.doc-inspector-popover',
  '.mobile-actions-panel',
  '.link-editor-popover',
  '.ribbon-dropdown-panel',
  '.lists-dropdown',
  '.format-more-dropdown',
  '.text-color-dropdown',
  '.align-dropdown',
  '.insert-dropdown',
  '.para-style-dropdown',
  '.font-style-dropdown',
  '.hl-dropdown',
  '.sz-dropdown',
  '.line-spacing-dropdown',
  '.table-grid-picker',
  '.scale-dropdown',
  '.itb-dropdown-panel',
  '.image-context-menu',
  '.leaf-context-menu',
  '.leafline-context-menu',
  '.branch-context-menu'
];

/* Some of these panels also carry an id rule with a higher weight and its own
   !important shadow, so the id is named as well. */
const IDS = [
  '#textColorDropdown',
  '#alignDropdown',
  '#insertDropdown',
  '#paraStyleDropdown',
  '#fontStyleDropdown',
  '#hlDropdown',
  '#szDropdown',
  '#lineSpacingDropdown',
  '#tableGridPicker',
  /* This one also has a #id.class rule with its own shadow. */
  '.scale-dropdown#scaleDropdown'
];

const ALL = PANELS.concat(IDS).join(', ');

const block = [
  '',
  MARK + ' their inner',
  '   lines in the dark theme and in the Zen themes. */',
  '@media (max-width: 640px) {',
  '  body :is(' + ALL + ') {',
  '    --flat-line: color-mix(in srgb, var(--fg) 26%, transparent);',
  '    --border: var(--flat-line);',
  '    --border-muted: var(--flat-line);',
  '    background-color: var(--bg) !important;',
  '    background-image: linear-gradient(var(--surface), var(--surface)) !important;',
  '    border-color: var(--flat-line) !important;',
  '    box-shadow: none !important;',
  '    backdrop-filter: none !important;',
  '    -webkit-backdrop-filter: none !important;',
  '  }',
  '  [data-theme="dark"] body :is(' + ALL + ') {',
  '    --flat-line: color-mix(in srgb, var(--fg) 38%, transparent);',
  '  }',
  '}',
  ''
].join('\n');

const at = css.indexOf(MARK);
if (at >= 0) {
  /* Replace an older copy of this block, so a change to it lands here. */
  css = css.slice(0, at).replace(/\s*$/, '\n') + block;
  fs.writeFileSync(file, css, 'latin1');
  console.log('P75 rewritten.');
  process.exit(0);
}

css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log('P75 patched.');
