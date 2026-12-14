/*
 * P66 - phone calendar details.
 *
 * 1. The CalcuLeaf table tools bar (#tblTools) is fixed on screen and stayed
 *    visible over the calendar, covering the date. It belongs to the editor, so
 *    it is hidden while a hub view is open.
 * 2. The week header gives the time zone 26px, so "GMT+08" ran over Monday.
 *    The zone name is hidden there; the hour labels already show the times.
 * 3. The last hour row ran under the bottom bar. The canvas now ends above it.
 * 4. Undo and redo are note tools. They stay out of the way on a hub view, so
 *    the search field gets the room back.
 *
 * Idempotent, latin1, appends one block to paperuss-docs.css.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P66 - phone calendar details';

const block = [
  '',
  MARK + ' */',
  '@media (max-width: 640px) {',
  '  /* 1. Table tools only belong to the editor. */',
  '  body:has(#calendarView.show) #tblTools,',
  '  body:has(#tasksView.show) #tblTools,',
  '  body:has(#mediaHubView.show) #tblTools,',
  '  body:has(#settingsView.show) #tblTools {',
  '    display: none !important;',
  '  }',
  '  /* 2. The month view keeps its zone label; the week header is too narrow. */',
  '  body #calendarView .cal-week-header-row .cal-tz-box .tz-label {',
  '    display: none !important;',
  '  }',
  '  /* 3. Clear the fixed bottom bar. */',
  '  body #calendarView #calCanvasContainer {',
  '    padding-bottom: calc(76px + env(safe-area-inset-bottom, 0px)) !important;',
  '  }',
  '  /* 4. Undo and redo work on the open note, not on a hub view. Hiding them',
  '     gives the search field 68px it could not use. */',
  '  body:has(#calendarView.show) #undoBtn,',
  '  body:has(#calendarView.show) #redoBtn,',
  '  body:has(#tasksView.show) #undoBtn,',
  '  body:has(#tasksView.show) #redoBtn,',
  '  body:has(#mediaHubView.show) #undoBtn,',
  '  body:has(#mediaHubView.show) #redoBtn,',
  '  body:has(#settingsView.show) #undoBtn,',
  '  body:has(#settingsView.show) #redoBtn {',
  '    display: none !important;',
  '  }',
  '}',
  ''
].join('\n');

const start = css.indexOf(MARK);
if (start >= 0) css = css.slice(0, start).replace(/\s*$/, '\n');
if (css.includes(block)) {
  fs.writeFileSync(file, css, 'latin1');
  console.log('P66 already present, nothing to do.');
  process.exit(0);
}
css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log(start >= 0 ? 'P66 updated.' : 'P66 patched.');
