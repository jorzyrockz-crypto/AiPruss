/*
 * P78 - the phone tab bar writes its display only when the value changes.
 *
 * keepPhoneTabsInView runs a sync every 800ms and wrote
 * style.setProperty("display", ...) on every tick, on every phone screen, even
 * when the value was the same. A same-value write is dropped by Chrome, so no
 * attribute change was measured there (0 writes over 3 ticks), but a webview
 * that still counts it as a style change repaints the whole bar above the
 * scrolling page. The sync now remembers the bar and the value it wrote, and
 * leaves the element alone while both stay the same. The 800ms tick stays as
 * the fallback for a class change that no listener catches.
 *
 * Idempotent, latin1, string replacements only, and it keeps the file's own
 * line endings.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'bundle-10.js');
let js = fs.readFileSync(file, 'latin1');
const MARK = 'P78 - write the display only when the value changes.';

if (js.includes(MARK)) {
  console.log('P78 already present, nothing to do.');
  process.exit(0);
}

const EOL = js.includes('(function keepPhoneTabsInView() {\r\n') ? '\r\n' : '\n';
const L = (...lines) => lines.join(EOL);

const oldHead = L(
  '  function sync() {',
  '    var bar = document.getElementById("phoneTabBar");',
  '    if (!bar) return;'
);

const newHead = L(
  '  /* P78 - write the display only when the value changes.',
  '     The tick ran on every phone screen and wrote the same value again and',
  '     again. A webview that counts that as a style change repaints the bar, and',
  '     the repaint over a scrolling page reads as a flicker. */',
  '  var lastBar = null;',
  '  var lastDisplay = "";',
  '  function setBarDisplay(bar, value) {',
  '    if (bar === lastBar && value === lastDisplay) return;',
  '    lastBar = bar;',
  '    lastDisplay = value;',
  '    bar.style.setProperty("display", value, "important");',
  '  }',
  '',
  '  function sync() {',
  '    var bar = document.getElementById("phoneTabBar");',
  '    if (!bar) return;'
);

const oldWrite = '    bar.style.setProperty("display", hide ? "none" : "flex", "important");';
const newWrite = '    setBarDisplay(bar, hide ? "none" : "flex");';

for (const [oldText, newText, label] of [
  [oldHead, newHead, 'keepPhoneTabsInView head'],
  [oldWrite, newWrite, 'keepPhoneTabsInView display write'],
]) {
  const count = js.split(oldText).length - 1;
  if (count !== 1) {
    console.error(`P78: ${label}: expected 1 match, found ${count}. Nothing changed.`);
    process.exit(1);
  }
  js = js.replace(oldText, newText);
}

fs.writeFileSync(file, js, 'latin1');
console.log('P78 patched.');
