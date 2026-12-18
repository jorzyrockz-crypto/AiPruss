/* P97 - sync the page setup labels before the bar is measured.
   The bar is centred from its offsetWidth, so labels must exist first.
   Idempotent, latin1; replaces one string in place and preserves line endings. */
const fs = require("fs");
const path = require("path");

const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");
const js = fs.readFileSync(jsFile, "latin1");
const start = js.indexOf("function showPrintSetupToolbar");
if (start < 0) throw new Error("P97 missing showPrintSetupToolbar");
const next = js.indexOf("function hidePrintSetupToolbar", start);
const end = next > start ? next : js.length;
const fn = js.slice(start, end);
const before = 'bar.style.display = "flex";';
const after = before + " syncPrintSetupLabels();";
if (fn.includes(after)) {
  console.log("P97 already applied: print setup placement");
  process.exit(0);
}
if (fn.split(before).length !== 2) {
  throw new Error("P97 expected one print setup anchor in showPrintSetupToolbar");
}
fs.writeFileSync(jsFile, js.slice(0, start) + fn.replace(before, after) + js.slice(end), "latin1");
console.log("P97 applied: print setup placement measures after label sync");
