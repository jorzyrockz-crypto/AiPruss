const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// GitHub Pages answers `/` with README prose because the repository has no
// index.html — which is exactly why the root URL looked like "the app is not
// showing". This page is the only file added for that. It must not rename the
// app entry (that filename is the install identity) and must not depend on
// files it does not need.

const ROOT = path.join(__dirname, "..");
const INDEX = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const ENTRY = "PapeRuss-v60.1.0-tablet-edition.html";

const exists = rel => fs.existsSync(path.join(ROOT, rel));

test("the repository root has a real entry point", () => {
  assert.ok(exists("index.html"), "a host cannot serve / without an index page");
  assert.ok(exists(ENTRY), "the app entry must keep its stable filename");
});

test("the root entry redirects to the explicit app entry", () => {
  assert.match(INDEX, new RegExp(`<meta http-equiv="refresh" content="0; url=\\./${ENTRY.replace(/\./g, "\\.")}">`));
  assert.match(INDEX, /window\.location\.replace\(target\)/, "the redirect must replace history, not push it");
});

test("the redirect preserves the fragment but drops the query", () => {
  assert.match(INDEX, /var target = entry \+ \(window\.location\.hash \|\| ""\);/);
  assert.doesNotMatch(INDEX, /location\.search/, "a stale ?v= query must not leak into the shell URL");
});

test("the fallback link works without JavaScript", () => {
  // A meta refresh alone would strand a JS-disabled visitor with no clickable way in.
  assert.match(INDEX, new RegExp(`<a[^>]*id="enterApp"[^>]*href="\\./${ENTRY.replace(/\./g, "\\.")}"`));
  assert.match(INDEX, /<noscript>|Open AiPruss/, "there must be a visible, clickable fallback");
});

test("the root page declares no dependencies it does not need", () => {
  // Every referenced local file must exist, or the hop starts with 404s.
  const refs = [...INDEX.matchAll(/(?:href|src)="\.\/([^"]+)"/g)].map(m => m[1]);
  assert.ok(refs.length > 0, "expected at least the entry reference");
  for (const ref of refs) {
    assert.doesNotMatch(ref, /^https?:/, "the root page must not pull remote resources");
    assert.ok(exists(ref), `index.html references a missing file: ${ref}`);
  }
  // The install manifest belongs to the app entry, not to the redirect page.
  assert.doesNotMatch(INDEX, /rel="manifest"/, "the redirect must not claim a manifest of its own");
});

test("the root page cannot flash a different theme", () => {
  const shell = fs.readFileSync(path.join(ROOT, ENTRY), "utf8");
  const shellTheme = /<meta name="theme-color"[^>]*content="(#[0-9a-fA-F]{6})"/.exec(shell);
  const indexTheme = /<meta name="theme-color" content="(#[0-9a-fA-F]{6})">/.exec(INDEX);
  assert.ok(shellTheme && indexTheme, "both pages should declare a theme colour");
  assert.equal(indexTheme[1].toLowerCase(), shellTheme[1].toLowerCase());
});
