/* P52e - Back returns to the note list, not the home card. The phone Back
   button used to open the workspace home after a note, so the home appeared
   again on every exit. Idempotent. */
const fs = require("fs");
const JS = "assets/bundle-10.js";
let js = fs.readFileSync(JS, "latin1");

if (js.includes("P52e - Back returns to the note list")) {
  console.log("js: P52e already applied");
  process.exit(0);
}

const marker = "/* Back leaves the document and opens the workspace home view. */";
const start = js.indexOf(marker);
if (start < 0) {
  console.error("js: Back handler marker not found");
  process.exit(1);
}
const openAt = js.indexOf("home.open();", start);
const end = js.indexOf("}", openAt) + 1;
if (openAt < 0 || end <= openAt) {
  console.error("js: Back handler end not found");
  process.exit(1);
}

const indent = "          ";
const newBlock = [
  "/* P52e - Back returns to the note list, not the home card. */",
  "showMobileList();",
  "var home = window._paperussWorkspaceDashboard;",
  'if (home && typeof home.close === "function") home.close();',
].map((line) => indent + line).join("\n");

js = js.slice(0, start) + newBlock + js.slice(end);
fs.writeFileSync(JS, js, "latin1");
console.log("js: Back returns to the note list");
