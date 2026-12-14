/*
 * P62d - set the scroll position instead of easing to it.
 *
 * A smooth scroll did nothing on the phone layout in testing: scrollTo with
 * behavior "smooth" left scrollTop at 0, so the reveal never happened. The
 * revealed block is the whole point, so the helper now sets scrollTop.
 *
 * Idempotent, latin1, string replacements only.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'latin1');
const write = (p, s) => fs.writeFileSync(path.join(ROOT, p), s, 'latin1');

const OLD = '    try { scroller.scrollTo({ top: next, behavior: "smooth" }); } catch (_) { scroller.scrollTop = next; }\n';
const NEW = '    // A smooth scroll did nothing on the phone layout, so set the position.\n' +
  '    scroller.scrollTop = next;\n';

const FALLBACKS = [
  ['    if (!scroller) { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (_) {} return; }\n',
   '    if (!scroller) { try { el.scrollIntoView({ block: "center" }); } catch (_) {} return; }\n'],
  ['    if (!scroller) { try { target.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (_) {} return; }\n',
   '    if (!scroller) { try { target.scrollIntoView({ block: "center" }); } catch (_) {} return; }\n'],
];

for (const file of ['assets/bundle-10.js', 'assets/bundle-13.js']) {
  let js = read(file);
  if (js.includes('so set the position.')) {
    console.log(`${file} P62d already present, nothing to do.`);
    continue;
  }
  const count = js.split(OLD).length - 1;
  if (count !== 1) throw new Error(`${file} P62d: expected 1 smooth scroll, found ${count}`);
  js = js.replace(OLD, NEW);
  for (const [from, to] of FALLBACKS) {
    if (js.includes(from)) js = js.replace(from, to);
  }
  write(file, js);
  console.log(`${file} P62d patched.`);
}
