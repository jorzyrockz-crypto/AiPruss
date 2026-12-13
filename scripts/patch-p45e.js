/* P45e - repair the Notes/Tasks tab branch: one if/else, then the home open. */
const fs = require("fs");

const JS = "assets/bundle-10.js";
let js = fs.readFileSync(JS, "latin1");

const broken = /if \(key === "tasks"\) \{[\s\S]{0,90}?if \(tasksBtn\) tasksBtn\.click\(\);\s*\}\s*\}\s*else \{[\s\S]{0,90}?if \(allBtn\) allBtn\.click\(\);\s*(if \(homePanel)/;

const fixed = [
  'if (key === "tasks") {',
  '        var tasksBtn = navButton("tasks");',
  "        if (tasksBtn) tasksBtn.click();",
  "      } else {",
  '        var allBtn = navButton("all");',
  "        if (allBtn) allBtn.click();",
  "      }",
  "      $1",
].join("\n      ");

if (!broken.test(js)) {
  console.log("js: broken branch not found");
} else {
  js = js.replace(broken, fixed);
  fs.writeFileSync(JS, js, "latin1");
  console.log("js: tab branch repaired");
}
