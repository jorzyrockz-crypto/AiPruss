/* P47 - remove the old P42 two-row head block.
   P46 replaced it with one row and a more menu, so the P42 grid rules only
   fought the P46 !important rules. The head now has one source of truth. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
let css = fs.readFileSync(CSS, "latin1");

const START = "/* ========================================================\n   P42 - A CLEAN BUTTERFLAI HEADER ON A PHONE";
const END = "/* ========================================================\n   P43 - PHONE POLISH";

const startAt = css.indexOf(START);
if (startAt < 0) {
  console.log("css: P42 block already gone");
} else {
  const endAt = css.indexOf(END, startAt);
  if (endAt < 0) {
    console.log("css: P43 marker not found, nothing removed");
    process.exit(1);
  }
  css = css.slice(0, startAt) + css.slice(endAt);
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: removed P42 block,", endAt - startAt, "chars");
}
