/*
 * P85c - the tab bar watcher survives a rebuilt editor.
 *
 * P85 watched #editor and #sidebar by node identity, but this script runs while
 * the bundle is parsed, before the app boot builds those nodes. The app then
 * renders the shell, so the watchers held nodes that were soon replaced: a
 * class change on the real editor or the live sidebar never reached the sync.
 *
 * The watcher now sits on the body with subtree:true, so it follows whatever
 * node is live. The content size watcher reattaches itself when the editor
 * content node is replaced.
 *
 * Idempotent, latin1, string replacement only, line endings kept.
 */
const fs = require('fs');
const path = require('path');

const jsFile = path.join(__dirname, '..', 'assets', 'bundle-10.js');
let js = fs.readFileSync(jsFile, 'latin1');
const MARK = 'P85c - the watcher follows the live editor';

if (js.includes(MARK)) {
  console.log('P85c already present in bundle-10.js.');
  process.exit(0);
}

function lineRe(lines) {
  return lines.map((line) => line.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\n');
}

const oldLines = [
  '  /* P85 - the bar follows real events, not an 800ms timer. The timer woke the CPU and',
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
  '  if (content && window.ResizeObserver) new ResizeObserver(queue).observe(content);'
];

const oldRe = new RegExp(lineRe(oldLines));
const match = oldRe.exec(js);
if (!match) {
  console.error('P85c: the P85 watcher block was not found. Nothing changed.');
  process.exit(1);
}
if (js.split('var watcher = new MutationObserver(queue);').length - 1 !== 1) {
  console.error('P85c: the watcher block is not unique. Nothing changed.');
  process.exit(1);
}

const newLines = [
  '  /* P85 - the bar follows real events, not an 800ms timer. The timer woke the',
  '     CPU and forced a layout read with nothing to show for it. A class change',
  '     anywhere in the shell, a size change of the editor content, a breakpoint',
  '     change, a tap, a resize or a return to the tab queues one sync.',
  '     ' + MARK + ': the watcher sits on the body with',
  '     subtree:true, so a render that rebuilds the editor or the sidebar cannot',
  '     leave it on a stale node. */',
  '  if (window.MutationObserver) {',
  '    new MutationObserver(queue).observe(document.body, {',
  '      attributes: true, subtree: true, attributeFilter: ["class"]',
  '    });',
  '  }',
  '  var resizeWatcher = null;',
  '  var watchedContent = null;',
  '  function watchContent() {',
  '    if (!window.ResizeObserver) return;',
  '    var content = document.getElementById("editorContent");',
  '    if (!content || content === watchedContent) return;',
  '    if (!resizeWatcher) resizeWatcher = new ResizeObserver(queue);',
  '    resizeWatcher.disconnect();',
  '    resizeWatcher.observe(content);',
  '    watchedContent = content;',
  '  }'
];

js = js.slice(0, match.index) + newLines.join('\n') + js.slice(match.index + match[0].length);

// The content watcher refreshes itself on every sync, and once at setup.
const syncHeadRe = /  function sync\(\) \{\r*\n    var bar = document\.getElementById\("phoneTabBar"\);\r*\n    if \(!bar\) return;/;
const syncHead = syncHeadRe.exec(js);
if (!syncHead) {
  console.error('P85c: sync() head not found. Nothing changed.');
  process.exit(1);
}
js = js.slice(0, syncHead.index) + syncHead[0] + '\n    watchContent();' + js.slice(syncHead.index + syncHead[0].length);

const tailAt = js.indexOf('  document.addEventListener("visibilitychange", function () {');
if (tailAt < 0) {
  console.error('P85c: visibility handler not found. Nothing changed.');
  process.exit(1);
}
const afterTail = js.slice(tailAt);
const finalRe = /^  sync\(\);/m;
const finalMatch = finalRe.exec(afterTail);
if (!finalMatch) {
  console.error('P85c: final sync() not found. Nothing changed.');
  process.exit(1);
}
const finalAt = tailAt + finalMatch.index;
js = js.slice(0, finalAt) + '  watchContent();\n  sync();' + js.slice(finalAt + finalMatch[0].length);

fs.writeFileSync(jsFile, js, 'latin1');
console.log('P85c patched bundle-10.js.');
