/*
 * P82 - the phone home keeps the dark palette in dark mode.
 *
 * P72 flattened the phone home and hard-coded its light paper: the top bar
 * #fafaf6, every card #fffdf8, the music art #eef1e7 and the hero a fixed
 * green. In the dark theme those fills stayed light while the home text took
 * the dark palette (--dash-head, --dash-ink), so the titles, "PICK UP WHERE YOU
 * LEFT OFF", "Recent notes" and "Untitled Note" were near white on white.
 *
 * The fix keeps the flat look and points those fills back at the home palette
 * P25 already computes: the top bar is paper mixed with the accent, a card is
 * --dash-card, its edge is --dash-line, the hero is the accent gradient and the
 * music art follows the paper. Only the dark theme changes.
 *
 * Idempotent, latin1. Appends one block at the end of paperuss-docs.css.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P82 - the phone home keeps the dark palette in dark mode. */';

const block = [
  MARK,
  '@media (max-width: 640px) {',
  '  html[data-theme="dark"] #apWorkspaceDashboard .ap-dash-top {',
  '    background: color-mix(in srgb, var(--dash-paper) 88%, var(--dash-accent) 12%) !important;',
  '    border-bottom-color: var(--dash-line) !important;',
  '  }',
  '  html[data-theme="dark"] #apWorkspaceDashboard .ap-dash-welcome {',
  '    background: linear-gradient(112deg,',
  '      color-mix(in srgb, var(--dash-accent) 74%, #000000),',
  '      color-mix(in srgb, var(--dash-accent) 46%, #000000)) !important;',
  '    box-shadow: none !important;',
  '  }',
  '  html[data-theme="dark"] #apWorkspaceDashboard :is(.ap-dash-card, .ap-dash-quick > button) {',
  '    background: var(--dash-card) !important;',
  '    border-color: var(--dash-line) !important;',
  '    box-shadow: none !important;',
  '  }',
  '  html[data-theme="dark"] #apWorkspaceDashboard .ap-dash-music-art {',
  '    background: color-mix(in srgb, var(--dash-paper) 90%, var(--dash-accent) 10%) !important;',
  '  }',
  '  html[data-theme="dark"] #apWorkspaceDashboard .ap-dash-music-card {',
  '    background: var(--dash-card) !important;',
  '    border-color: var(--dash-line) !important;',
  '  }',
  '}',
  ''
].join('\n');

const at = css.indexOf(MARK);
if (at >= 0) {
  css = css.slice(0, at).replace(/\s*$/, '\n') + block;
  fs.writeFileSync(file, css, 'latin1');
  console.log('P82 rewritten.');
  process.exit(0);
}

css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log('P82 patched.');
