const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const css = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "latin1");
const appHtml = fs.readFileSync(path.join(__dirname, "..", "PapeRuss-v60.1.0-tablet-edition.html"), "latin1");

test("coarse-pointer tablets scale the app root without affecting phones or desktop pointers", () => {
  assert.match(css, /@media screen and \(pointer:coarse\) and \(min-width:700px\)\{\s*html\{font-size:clamp\(16px,2\.38095vw,20px\)\}/);
  assert.match(appHtml, /name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover, interactive-widget=resizes-content"/);
  assert.doesNotMatch(appHtml, /user-scalable\s*=\s*no/i, "keep pinch zoom available for accessibility");
});

test("larger touch screens get minimum-size controls throughout the app", () => {
  assert.match(css, /@media screen and \(pointer:coarse\) and \(min-width:640px\) and \(min-height:600px\)\{\s*button,\[role="tab"\],select,summary\{min-height:2\.5rem\}/);
});
