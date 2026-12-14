/*
 * P85b - the tab bar guard survives a paused frame.
 *
 * P85 made the tab bar sync event driven and kept one animation frame guard
 * (var raf). A webview that pauses animation frames in the background never
 * runs that pending frame, so the guard stays set and every later queue() call
 * returns early. The bar would then keep an old display until a reload.
 *
 * This clears the guard when the page comes back, then syncs once.
 *
 * Idempotent, latin1, string replacement only, line endings kept.
 */
const fs = require('fs');
const path = require('path');

const jsFile = path.join(__dirname, '..', 'assets', 'bundle-10.js');
let js = fs.readFileSync(jsFile, 'latin1');
const MARK = 'an animation frame paused in the background never ran';

if (js.includes(MARK)) {
  console.log('P85b already present in bundle-10.js.');
  process.exit(0);
}

const oldText = [
  '  document.addEventListener("visibilitychange", function () {',
  '    if (!document.hidden) sync();',
  '  });'
].join('\n');

const at = js.indexOf(oldText);
if (at < 0) {
  console.error('P85b: visibility handler not found. Nothing changed.');
  process.exit(1);
}
if (js.split(oldText).length - 1 !== 1) {
  console.error('P85b: visibility handler matched more than once. Nothing changed.');
  process.exit(1);
}

const newText = [
  '  document.addEventListener("visibilitychange", function () {',
  '    if (document.hidden) return;',
  '    raf = 0; /* ' + MARK + ' */',
  '    sync();',
  '  });'
].join('\n');

js = js.slice(0, at) + newText + js.slice(at + oldText.length);
fs.writeFileSync(jsFile, js, 'latin1');
console.log('P85b patched bundle-10.js.');
