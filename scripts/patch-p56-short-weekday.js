/*
 * P56 - Short weekday label for the phone calendar.
 * The day header keeps the full weekday name for a wide screen, and adds a
 * three-letter copy that CSS shows only on a phone. Idempotent, latin1.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'bundle-10.js');
const OLD = '<span class="cdh-name">${dayName}</span>';
const NEW =
  '<span class="cdh-name"><span class="cdh-full">${dayName}</span><span class="cdh-abbr">${dayName.slice(0, 3)}</span></span>';

let js = fs.readFileSync(file, 'latin1');
if (js.includes('cdh-abbr')) {
  console.log('P56 weekday label already present, nothing to do.');
  process.exit(0);
}
const count = js.split(OLD).length - 1;
if (count !== 1) throw new Error(`expected 1 day-name span, found ${count}`);
js = js.replace(OLD, NEW);
fs.writeFileSync(file, js, 'latin1');
console.log('P56 weekday label added.');
