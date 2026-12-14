/*
 * P81b - the phone theme menu icon follows the mode.
 *
 * P81 set data-lucide on the <i> of the menu item. Lucide replaces that <i>
 * with an <svg> on the first render, so the later write landed on an element
 * that no longer existed and the moon stayed a moon. This swaps the rendered
 * icon node for a fresh <i> and lets the icon pass draw it.
 *
 * Idempotent, latin1. Replaces one small block in assets/bundle-10.js.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'bundle-10.js');
let js = fs.readFileSync(file, 'latin1');

const oldText = [
  '      const icon = btn.querySelector("i");',
  '      if (icon) icon.setAttribute("data-lucide", dark ? "sun" : "moon");'
].join('\r\r\n');

const newText = [
  '      const icon = btn.querySelector("i, svg");',
  '      const iconName = dark ? "sun" : "moon";',
  '      if (icon && icon.getAttribute("data-lucide") !== iconName) {',
  '        const next = document.createElement("i");',
  '        next.className = "w-4 h-4";',
  '        next.setAttribute("data-lucide", iconName);',
  '        icon.replaceWith(next);',
  '        refreshIcons?.();',
  '      }'
].join('\r\r\n');

if (js.includes(newText)) {
  console.log('P81b already present, nothing to do.');
  process.exit(0);
}

const at = js.indexOf(oldText);
if (at < 0) {
  console.error('P81 icon block not found, nothing changed.');
  process.exit(1);
}

js = js.slice(0, at) + newText + js.slice(at + oldText.length);
fs.writeFileSync(file, js, 'latin1');
console.log('P81b patched.');
