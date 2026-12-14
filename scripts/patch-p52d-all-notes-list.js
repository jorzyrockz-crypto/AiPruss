/* P52d - All Notes shows the note list. P43 turned the All Notes entry into
   the workspace home on a phone, so the Notes tab and the sidebar both landed
   on the home card and the home came back after it closed. The home is now the
   first screen and the Home button, nothing else. Idempotent. */
const fs = require("fs");
const JS = "assets/bundle-10.js";
let js = fs.readFileSync(JS, "latin1");

if (js.includes("P52d - All Notes shows the note list")) {
  console.log("js: P52d already applied");
  process.exit(0);
}

const start = js.indexOf("/* P43 - on a phone the All Notes entry is the home workspace. */");
if (start < 0) {
  console.error("js: P43 All Notes block not found");
  process.exit(1);
}
const openAt = js.indexOf("phoneHome.open();", start);
const end = js.indexOf("}", openAt) + 1;
if (openAt < 0 || end <= openAt) {
  console.error("js: P43 All Notes block end not found");
  process.exit(1);
}

const indent = "        ";
const newBlock = [
  "/* P52d - All Notes shows the note list. The home is the first screen and",
  "   the Home button, so a list entry must not open it again. */",
  'if (window.innerWidth <= 640 && clickedFilter === "all") {',
  "  showMobileList();",
  "}",
].map((line, i) => (i === 0 ? indent + line : indent + line)).join("\n");

js = js.slice(0, start) + newBlock + js.slice(end);
fs.writeFileSync(JS, js, "latin1");
console.log("js: All Notes opens the list, not the home");
