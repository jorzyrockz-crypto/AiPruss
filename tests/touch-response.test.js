"use strict";
// A finger must see the answer at once. The press shows in the same frame,
// a short move cancels it, and a tap never waits for a double-tap check.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(root, "PapeRuss-v60.1.0-tablet-edition.html"), "utf8");
const CSS = fs.readFileSync(path.join(root, "assets", "paperuss-docs.css"), "utf8");

test("a touch screen gets controls that answer on the first tap", () => {
  const i = CSS.indexOf("/* P14.");
  assert.ok(i > 0, "the P14 touch block is missing");
  const block = CSS.slice(i);
  assert.match(block, /@media \(hover: none\), \(pointer: coarse\)/);
  assert.match(block, /touch-action: manipulation/);
  assert.match(block, /\.is-pressed/);
  assert.match(block, /transition: none !important/);
  assert.match(block, /opacity: 0\.72/);
  assert.match(block, /overscroll-behavior: contain/);
  assert.match(block, /html, body \{ touch-action: manipulation; \}/);
  assert.match(block, /-webkit-touch-callout: none/);
});

test("a tapped control does not keep its mouse hover lift", () => {
  const block = CSS.slice(CSS.indexOf("/* P14."));
  assert.match(block, /a:hover, button:hover, \.btn:hover/);
  assert.match(block, /transform: none !important/);
});

test("the press state is set on pointerdown and cleared again", () => {
  const i = HTML.indexOf('id="paperuss-touch-response"');
  assert.ok(i > 0, "the touch response script is missing");
  const block = HTML.slice(i, HTML.indexOf("</script>", i));
  assert.match(block, /pointerdown/);
  assert.match(block, /classList\.add\("is-pressed"\)/);
  assert.match(block, /classList\.remove\("is-pressed"\)/);
  assert.match(block, /pointercancel/);
  assert.match(block, /pointermove/);
  assert.match(block, /Math\.hypot/);
  assert.match(block, /passive: true/);
});

test("the touch script leaves a mouse press alone", () => {
  const block = HTML.slice(HTML.indexOf('id="paperuss-touch-response"'));
  assert.match(block, /pointerType === "mouse"/);
  assert.match(block, /classList\.add\("paperuss-touch"\)/);
});

test("the page keeps text at its own size after a rotation", () => {
  assert.match(CSS, /text-size-adjust: 100%/);
  assert.doesNotMatch(HTML, /user-scalable\s*=\s*no/i);
  assert.doesNotMatch(HTML, /maximum-scale\s*=\s*1/i);
});
