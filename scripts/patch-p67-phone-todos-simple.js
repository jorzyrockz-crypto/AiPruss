/*
 * P67 - a simpler todo screen on a phone.
 *
 * The five time filters carried an icon each, so the row needed 450px inside a
 * 366px box: "Completed" sat off screen and the row scrolled sideways. The two
 * create buttons had different widths, and the scope row (All/Todos/Projects)
 * had a third icon set.
 *
 * On a phone the icons go, the five filters share the width in equal parts,
 * the two create buttons split the row in half, and the scope row gives each
 * part the same width. No label is cut off.
 *
 * Idempotent, latin1, appends one block to paperuss-docs.css.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P67 - a simpler todo screen on a phone';

const block = [
  '',
  MARK + ' */',
  '@media (max-width: 640px) {',
  '  /* 1. Labels only: the five filters then fit one row. */',
  '  body #tasksView #tasksTabs .task-filter-icon,',
  '  body #tasksView #taskCreateBar .task-scope-icon {',
  '    display: none !important;',
  '  }',
  '  body #tasksView #tasksTabs {',
  '    display: flex !important;',
  '    width: 100% !important;',
  '    max-width: 100% !important;',
  '    box-sizing: border-box !important;',
  '    overflow: visible !important;',
  '    gap: 3px !important;',
  '    padding: 3px !important;',
  '  }',
  '  body #tasksView #tasksTabs .mh-tab {',
  '    flex: 1 1 0 !important;',
  '    min-width: 0 !important;',
  '    height: 38px !important;',
  '    min-height: 38px !important;',
  '    padding: 0 2px !important;',
  '    gap: 0 !important;',
  '  }',
  '  body #tasksView #tasksTabs .mh-tab span {',
  '    font-size: 11.5px !important;',
  '    overflow: hidden !important;',
  '    text-overflow: ellipsis !important;',
  '  }',
  '  /* 2. The two create buttons share the row. */',
  '  body #tasksView .task-create-bar { gap: 8px !important; }',
  '  body #tasksView .task-create-bar .btn {',
  '    flex: 1 1 0 !important;',
  '    min-width: 0 !important;',
  '  }',
  '  /* 3. All, Todos and Projects take equal parts. */',
  '  body #tasksView #taskCreateBar .v46-view-pill {',
  '    width: 100% !important;',
  '    box-sizing: border-box !important;',
  '  }',
  '  body #tasksView #taskCreateBar .v46-view-pill-btn {',
  '    flex: 1 1 0 !important;',
  '    min-width: 0 !important;',
  '    height: 40px !important;',
  '    justify-content: center !important;',
  '  }',
  '}',
  ''
].join('\n');

const start = css.indexOf(MARK);
if (start >= 0) css = css.slice(0, start).replace(/\s*$/, '\n');
if (css.includes(block)) {
  fs.writeFileSync(file, css, 'latin1');
  console.log('P67 already present, nothing to do.');
  process.exit(0);
}
css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log(start >= 0 ? 'P67 updated.' : 'P67 patched.');
