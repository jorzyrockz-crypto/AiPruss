/*
 * P65 - phone calendar top bar.
 *
 * The bar spread four items across the row (space-between), so the arrows sat
 * far from the date, the date was not centered, and the three rows had
 * different heights: 44px arrows, a 40px segmented control and no clear gap.
 *
 * On a phone the bar is now a grid of three rows:
 *   1. previous | date (centered) | next | Today
 *   2. Daily | Weekly | Monthly, three equal segments across the width
 *   3. Create Event, full width, one thumb height
 *
 * Idempotent, latin1, appends one block to paperuss-docs.css.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P65 - phone calendar top bar';

const block = [
  '',
  MARK + ' */',
  '@media (max-width: 640px) {',
  '  body #calendarView .cal-topbar {',
  '    display: grid !important;',
  '    grid-template-columns: 44px minmax(0, 1fr) 44px auto !important;',
  '    align-items: center !important;',
  '    gap: 8px 6px !important;',
  '    margin-bottom: 8px !important;',
  '    padding: 0 0 8px !important;',
  '    border-bottom: 1px solid color-mix(in srgb, var(--border) 78%, transparent) !important;',
  '  }',
  '  body #calendarView .cal-date-nav { display: contents !important; }',
  '  body #calendarView #calPrevBtn { grid-area: 1 / 1 !important; }',
  '  body #calendarView #calCurrentDateTitle {',
  '    grid-area: 1 / 2 !important;',
  '    margin: 0 !important;',
  '    font-size: 14.5px !important;',
  '    line-height: 1.25 !important;',
  '    letter-spacing: -.2px !important;',
  '    text-align: center !important;',
  '    white-space: nowrap !important;',
  '    overflow: hidden !important;',
  '    text-overflow: ellipsis !important;',
  '  }',
  '  body #calendarView #calNextBtn { grid-area: 1 / 3 !important; }',
  '  body #calendarView #calTodayPill {',
  '    grid-area: 1 / 4 !important;',
  '    justify-self: end !important;',
  '    padding: 0 14px !important;',
  '    font-size: 12.5px !important;',
  '    font-weight: 650 !important;',
  '    border-radius: 99px !important;',
  '  }',
  '  body #calendarView .cal-nav-arrow {',
  '    width: 44px !important; min-width: 44px !important;',
  '    height: 44px !important; min-height: 44px !important;',
  '    border-radius: 12px !important;',
  '    font-size: 18px !important;',
  '  }',
  '  body #calendarView .btn.cal-today-pill {',
  '    height: 44px !important; min-height: 44px !important;',
  '  }',
  '  body #calendarView #calViewSegmented {',
  '    grid-area: 2 / 1 / 3 / -1 !important;',
  '    display: flex !important;',
  '    height: 44px !important; min-height: 44px !important;',
  '    padding: 3px !important;',
  '    gap: 2px !important;',
  '    justify-self: stretch !important;',
  '  }',
  '  body #calendarView #calViewSegmented .cal-seg-btn {',
  '    flex: 1 1 0 !important;',
  '    height: 38px !important; min-height: 38px !important;',
  '    padding: 0 6px !important;',
  '    font-size: 12.5px !important;',
  '    border-radius: 99px !important;',
  '  }',
  '  body #calendarView #calCreateEventBtn {',
  '    grid-area: 3 / 1 / 4 / -1 !important;',
  '    justify-self: stretch !important;',
  '    justify-content: center !important;',
  '    height: 44px !important; min-height: 44px !important;',
  '    padding: 0 16px !important;',
  '    border-radius: 12px !important;',
  '    font-size: 13.5px !important;',
  '    font-weight: 700 !important;',
  '  }',
  '}',
  ''
].join('\n');

const start = css.indexOf(MARK);
if (start >= 0) css = css.slice(0, start).replace(/\s*$/, '\n');
if (css.includes(block)) {
  fs.writeFileSync(file, css, 'latin1');
  console.log('P65 already present, nothing to do.');
  process.exit(0);
}
css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log(start >= 0 ? 'P65 updated.' : 'P65 patched.');
