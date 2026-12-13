/* P45c - the Search tab closes the home after it sets the All filter.
   P43 makes an All Notes click open the home, so the close must come last. */
const fs = require("fs");

const JS = "assets/bundle-10.js";
let js = fs.readFileSync(JS, "latin1");

const wrong = /var home = window\._paperussWorkspaceDashboard;\s*if \(home && typeof home\.close === "function"\) home\.close\(\);\s*var all = navButton\("all"\);\s*if \(all\) all\.click\(\);/;
const right = [
  'var all = navButton("all");',
  '        if (all) all.click();',
  '        var home = window._paperussWorkspaceDashboard;',
  '        if (home && typeof home.close === "function") home.close();',
].join("\r\n        ");

if (!wrong.test(js)) {
  console.log("js: search block not found");
} else {
  js = js.replace(wrong, right);
  fs.writeFileSync(JS, js, "latin1");
  console.log("js: search closes the home after the filter click");
}
