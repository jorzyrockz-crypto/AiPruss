/* P45b - keep the phone tab bar on the home workspace.
   The P33 guard hid the bar whenever the home was open, so a tab could never
   lead to a card twice. The document view still hides it. */
const fs = require("fs");

const JS = "assets/bundle-10.js";
let js = fs.readFileSync(JS, "latin1");

/* The file mixes line endings, so match the code and keep its own breaks. */
const guard = /var hide = !phone \|\| docOpen \|\|[\s\S]{0,260}?\(sidebar && sidebar\.classList\.contains\("open"\)\);/;

if (js.includes("P45 - the home workspace keeps the bar")) {
  console.log("js: already patched");
} else if (!guard.test(js)) {
  console.log("js: P33 guard not found");
} else {
  js = js.replace(guard, function (hit) {
    const eol = hit.includes("\r\n") ? "\r\n" : "\n";
    return [
      "/* P45 - the home workspace keeps the bar, so a tab can lead to its card. */",
      "var hide = !phone || docOpen ||",
      "  document.body.classList.contains(\"phone-drawer-open\") ||",
      "  (sidebar && sidebar.classList.contains(\"open\"));",
    ].join(eol);
  });
  fs.writeFileSync(JS, js, "latin1");
  console.log("js: the home keeps the tab bar");
}
