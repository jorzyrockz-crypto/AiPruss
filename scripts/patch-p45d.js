/* P45d - the Notes tab also resets the list filter to All, so the tab shows
   as the active one on the home. */
const fs = require("fs");

const JS = "assets/bundle-10.js";
let js = fs.readFileSync(JS, "latin1");

const anchor = /if \(key === "tasks"\) \{[\s\S]{0,120}?if \(tasksBtn\) tasksBtn\.click\(\);\s*\}/;

if (js.includes("var allBtn = navButton(\"all\");")) {
  console.log("js: already patched");
} else if (!anchor.test(js)) {
  console.log("js: tasks branch not found");
} else {
  js = js.replace(anchor, function (hit) {
    const eol = hit.includes("\r\n") ? "\r\n" : "\n";
    return hit + eol +
      "      } else {" + eol +
      "        var allBtn = navButton(\"all\");" + eol +
      "        if (allBtn) allBtn.click();";
  });
  fs.writeFileSync(JS, js, "latin1");
  console.log("js: Notes resets the All filter");
}
