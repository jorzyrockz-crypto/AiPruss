#!/usr/bin/env node
// Bump the ?v= token on every shell asset URL.
// Chrome keeps an old CSS/JS copy under the old URL, so a new token is the only
// reliable way to make it fetch the changed file. Line endings are kept.
const fs = require("node:fs");

const files = ["PapeRuss-v60.1.0-tablet-edition.html", "paperuss-sw.js"];
const texts = files.map((f) => fs.readFileSync(f, "latin1"));
const tokens = texts.flatMap((t) => [...t.matchAll(/\?v=(\d+)/g)].map((m) => Number(m[1])));
if (!tokens.length) throw new Error("No ?v= token found");
const next = Math.max(...tokens) + 1;

files.forEach((file, i) => {
  const out = texts[i].replace(/(\?v=)\d+/g, `$1${next}`);
  if (out !== texts[i]) fs.writeFileSync(file, out, "latin1");
});
console.log(`asset token: ?v=${next}`);
