/*
 * P85 - the phone shell stops polling on a timer.
 *
 * The tab bar ran sync() every 800ms on every screen. The tick woke the CPU and
 * read a layout box (getBoundingClientRect) with nothing to show for it. The
 * bar follows real events instead: a class change on the body, the sidebar or
 * the editor, a size change of the editor content, a breakpoint change, a tap,
 * a resize or a return to the tab.
 *
 * The two remaining phone polls stay for the "a resize can arrive without an
 * event" case, but they now skip the work while the page is hidden, so a
 * backgrounded app does nothing.
 *
 * Idempotent, latin1, string / regex replacement only, line endings kept.
 */
const fs = require('fs');
const path = require('path');

const jsFile = path.join(__dirname, '..', 'assets', 'bundle-10.js');
let js = fs.readFileSync(jsFile, 'latin1');
const MARK = 'P85 - the bar follows real events, not an 800ms timer';

if (js.includes(MARK)) {
  console.log('P85 already present in bundle-10.js.');
  process.exit(0);
}

function lineRe(lines) {
  return lines.map((line) => line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\r*\\n');
}

// ---------- 1. The tab bar sync becomes event driven ----------
const oldLines = [
  '  var editor = document.getElementById("editor");',
  '  if (editor && window.MutationObserver) {',
  '    new MutationObserver(queue).observe(editor, {',
  '      attributes: true, subtree: true, attributeFilter: ["class", "style"]',
  '    });',
  '  }',
  '  document.addEventListener("click", queue, true);',
  '  window.addEventListener("resize", queue);',
  '  window.addEventListener("orientationchange", queue);',
  '  setInterval(sync, 800);',
  '  sync();'
];
const oldRe = new RegExp(lineRe(oldLines));
const oldMatch = oldRe.exec(js);
if (!oldMatch) {
  console.error('P85: tab bar tail not found. Nothing changed.');
  process.exit(1);
}
if (js.split('setInterval(sync, 800);').length - 1 !== 1) {
  console.error('P85: tab bar timer is not unique. Nothing changed.');
  process.exit(1);
}

const eolMatch = /^(\r\r\n|\r\n|\n)/.exec(js.slice(oldMatch.index + oldMatch[0].length - oldLines[oldLines.length - 1].length));
const eol = eolMatch ? eolMatch[1] : '\n';

const newLines = [
  '  /* ' + MARK + '. The timer woke the CPU and',
  '     forced a layout read with nothing to show for it. A class change on the',
  '     body, the sidebar or the editor, a size change of the editor content, a',
  '     breakpoint change, a tap, a resize or a return to the tab queues one',
  '     sync. */',
  '  if (window.MutationObserver) {',
  '    var watcher = new MutationObserver(queue);',
  '    var editor = document.getElementById("editor");',
  '    if (editor) {',
  '      watcher.observe(editor, { attributes: true, subtree: true, attributeFilter: ["class", "style"] });',
  '    }',
  '    watcher.observe(document.body, { attributes: true, attributeFilter: ["class"] });',
  '    var sidebar = document.getElementById("sidebar");',
  '    if (sidebar) {',
  '      watcher.observe(sidebar, { attributes: true, attributeFilter: ["class"] });',
  '    }',
  '  }',
  '  var content = document.getElementById("editorContent");',
  '  if (content && window.ResizeObserver) new ResizeObserver(queue).observe(content);',
  '  try {',
  '    var phoneQuery = window.matchMedia("(max-width:640px)");',
  '    if (phoneQuery.addEventListener) phoneQuery.addEventListener("change", queue);',
  '    else if (phoneQuery.addListener) phoneQuery.addListener(queue);',
  '  } catch (_) {}',
  '  document.addEventListener("click", queue, true);',
  '  window.addEventListener("resize", queue);',
  '  window.addEventListener("orientationchange", queue);',
  '  document.addEventListener("visibilitychange", function () {',
  '    if (!document.hidden) sync();',
  '  });',
  '  sync();'
];

js = js.slice(0, oldMatch.index) + newLines.join(eol) + js.slice(oldMatch.index + oldMatch[0].length);

// ---------- 2. The other two polls stay, but rest while the page is hidden ----------
const pollLines = [
  'setInterval(function () { build(); syncViewSwitch(); syncHistory(); checkWidth(); }, 1200);'
];
const pollRe = new RegExp(lineRe(pollLines));
const pollMatch = pollRe.exec(js);
if (!pollMatch) {
  console.error('P85: the 1200ms phone poll was not found. Nothing changed.');
  process.exit(1);
}
js = js.slice(0, pollMatch.index) +
  'setInterval(function () { if (document.hidden) return; build(); syncViewSwitch(); syncHistory(); checkWidth(); }, 1200);' +
  js.slice(pollMatch.index + pollMatch[0].length);

const shellLines = [
  '  setInterval(function () {',
  '    build();',
  '    syncStatusLine();',
  '  }, 1500);'
];
const shellRe = new RegExp(lineRe(shellLines));
const shellMatch = shellRe.exec(js);
if (!shellMatch) {
  console.error('P85: the 1500ms shell poll was not found. Nothing changed.');
  process.exit(1);
}
const shellEolMatch = /^(\r\r\n|\r\n|\n)/.exec(js.slice(shellMatch.index + '  setInterval(function () {'.length));
const shellEol = shellEolMatch ? shellEolMatch[1] : '\n';
const shellNew = [
  '  /* P85 - a background tab does no work. */',
  '  setInterval(function () {',
  '    if (document.hidden) return;',
  '    build();',
  '    syncStatusLine();',
  '  }, 1500);'
].join(shellEol);
js = js.slice(0, shellMatch.index) + shellNew + js.slice(shellMatch.index + shellMatch[0].length);

fs.writeFileSync(jsFile, js, 'latin1');
console.log('P85 patched bundle-10.js.');
