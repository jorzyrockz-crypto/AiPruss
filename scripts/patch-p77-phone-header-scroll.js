/*
 * P77 - the phone app bar no longer flickers while a panel scrolls.
 *
 * P39 hides the app bar on a scroll down and shows it on a scroll up. It kept
 * one lastTop for every scroller, so events from two different scrollers were
 * compared as if they were one: the bar flipped between hidden and shown. It
 * also moved for a scroll inside a sheet, a menu or the chat, which made the
 * bar slide in and out while that panel moved.
 *
 * The fix: only the page scrollers move the bar, each scroller keeps its own
 * position, and after a move the bar waits 400ms for the layout to settle
 * before it decides again. The 10px thresholds stay apart, so one nudge cannot
 * cross both.
 *
 * Idempotent, latin1, patches one block of assets/bundle-10.js and keeps the
 * file's own line endings.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'bundle-10.js');
let js = fs.readFileSync(file, 'latin1');
const MARK = 'P77 - the phone app bar follows the page scrollers only';

const block = [
  '/* P39/P77 - The phone app bar follows the scroll: down hides it, up brings it',
  '   back, and any tap restores it. P77: only the page scrollers move it. A',
  '   sheet, a menu or the chat scrolls on its own and leaves the bar alone, and',
  '   each scroller keeps its own last position, so the bar cannot flip. */',
  '(function initPaperussPhoneHeaderScroll() {',
  '  if (window.__paperussPhoneHeaderScroll) return;',
  '  window.__paperussPhoneHeaderScroll = true;',
  '  var lastTarget = null, lastTop = 0, lastRun = 0, lastToggle = 0;',
  '  var PAGE_SCROLLERS = ["editorContent", "editorScroll", "noteList", "note-list"];',
  '  var PANEL_SELECTOR = "#phoneSheet,#imgSheet,#tblTools,#notifPanel,.profile-panel,#paperussAiDrawer,#paperussAiMessages,.modal,.modal-overlay,#apWorkspaceDashboard,.ap-dashboard,.editor-more-panel,.editor-find-panel,.tag-popover,.doc-hub-panel,.doc-inspector-popover,.mobile-actions-panel,[role=\\"dialog\\"],[role=\\"menu\\"]";',
  '  function isPhone() { try { return window.matchMedia("(max-width:640px)").matches; } catch (_) { return false; } }',
  '  function setHidden(hidden) {',
  '    if (!isPhone()) hidden = false;',
  '    if (document.body.classList.contains("phone-header-hidden") === hidden) return;',
  '    document.body.classList.toggle("phone-header-hidden", hidden);',
  '    /* The bar changes the page layout as it moves, and that can fire one more',
  '       scroll event. Hold the next decision until the page is still. */',
  '    lastToggle = Date.now();',
  '  }',
  '  function readTop(target) {',
  '    if (!target || target === document || target === window || target === document.documentElement || target === document.body) {',
  '      return window.scrollY || document.documentElement.scrollTop || 0;',
  '    }',
  '    if (target.nodeType === 1 && typeof target.scrollTop === "number") return target.scrollTop;',
  '    return null;',
  '  }',
  '  function followsPage(target) {',
  '    if (!target || target === document || target === window || target === document.documentElement || target === document.body) return true;',
  '    if (target.nodeType !== 1) return false;',
  '    if (PAGE_SCROLLERS.indexOf(target.id) >= 0) return true;',
  '    try { if (target.closest(PANEL_SELECTOR)) return false; } catch (_) {}',
  '    return true;',
  '  }',
  '  function onScroll(event) {',
  '    var target = event && event.target;',
  '    if (!followsPage(target)) return;',
  '    var top = readTop(target);',
  '    if (top === null) return;',
  '    if (document.body.classList.contains("ap-dashboard-open")) { setHidden(false); return; }',
  '    var stamp = Date.now();',
  '    /* Another scroller starts from its own position. Mixing two positions in',
  '       one baseline made the bar jump between hidden and shown. */',
  '    if (target !== lastTarget) { lastTarget = target; lastTop = top; return; }',
  '    if (stamp - lastToggle < 400) { lastTop = top; return; }',
  '    if (stamp - lastRun < 80) { lastTop = top; return; }',
  '    lastRun = stamp;',
  '    var delta = top - lastTop;',
  '    if (top <= 16) setHidden(false);',
  '    else if (delta > 10) setHidden(true);',
  '    else if (delta < -10) setHidden(false);',
  '    lastTop = top;',
  '  }',
  '  window.addEventListener("scroll", onScroll, { passive: true, capture: true });',
  '  document.addEventListener("click", function () { lastTarget = null; lastTop = 0; setHidden(false); }, true);',
  '  window.addEventListener("resize", function () { lastTarget = null; setHidden(false); }, { passive: true });',
  '})();'
].join('\n');

if (js.includes(MARK)) {
  console.log('P77 already present, nothing to do.');
  process.exit(0);
}

const start = js.indexOf('/* P39 - The phone app bar follows the scroll:');
const fn = start >= 0 ? js.indexOf('(function initPaperussPhoneHeaderScroll() {', start) : -1;
const end = fn >= 0 ? js.indexOf('\n})();', fn) : -1;

if (start < 0 || fn < 0 || end < 0) {
  console.error('P39 block not found, nothing changed.');
  process.exit(1);
}

const tail = end + '\n})();'.length;
js = js.slice(0, start) + block + js.slice(tail);
fs.writeFileSync(file, js, 'latin1');
console.log('P77 patched.');
