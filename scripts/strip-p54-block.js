/* Remove the appended P54 block so patch-p54-event-project-phone.js can re-add it. */
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
const MARKER = '   P54 - EVENT AND PROJECT DIALOGS AS PHONE SHEETS';
let css = fs.readFileSync(file, 'latin1');
const i = css.indexOf('/* ========================================================\n' + MARKER);
if (i < 0) { console.log('P54 not found.'); process.exit(0); }
fs.writeFileSync(file, css.slice(0, i).replace(/\s*$/, '\n'), 'latin1');
console.log('P54 removed from line', css.slice(0, i).split('\n').length);
