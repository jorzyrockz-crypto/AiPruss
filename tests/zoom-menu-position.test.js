"use strict";
// The 100% zoom menu opens above the bottom bar, over the paper. In a
// portrait tablet the paper painted over its lower part. The menu is now
// parked at the page root while it is open, so its z-index wins over the
// paper, and it is placed with important values measured from the screen
// top, because a fixed box inside a scrolled page is placed from the page
// top.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(root, "assets", "paperuss-docs.css"), "utf8");
const UI = fs.readFileSync(path.join(root, "assets", "bundle-10.js"), "utf8");

test("the zoom menus are fixed to the screen, above the paper", () => {
  const i = CSS.indexOf("/* P12.");
  assert.ok(i > 0, "the P12 zoom menu block is missing");
  const block = CSS.slice(i);
  assert.match(block, /#editorFooter \.scale-dropdown\.show\s*\{[\s\S]{0,600}position:\s*fixed\s*!important/);
  assert.match(block, /z-index:\s*200050\s*!important/);
  assert.match(block, /max-width:\s*calc\(100vw - 16px\)\s*!important/);
  assert.match(block, /max-height:\s*calc\(100vh - 16px\)\s*!important/);
  assert.match(block, /overflow-y:\s*auto\s*!important/);
  assert.match(block, /overscroll-behavior:\s*contain\s*!important/);
  // Each row keeps the 40px touch floor from the portrait bar work.
  assert.match(block, /\.scale-opt\s*\{[\s\S]{0,300}min-height:\s*40px\s*!important/);
});

test("each zoom menu is parked at the page root and placed on its button", () => {
  assert.match(UI, /function parkScaleDropdown\(drop\)/);
  assert.match(UI, /document\.body\.appendChild\(drop\)/);
  assert.match(UI, /function unparkScaleDropdown\(drop\)/);
  assert.match(UI, /function positionScaleDropdown\(drop, btn, anchorBottom\)/);
  assert.match(UI, /const home = parkScaleDropdown\(drop\);/);
  assert.match(UI, /positionScaleDropdown\(scaleDropdown, printScaleBtn, true\)/);
  assert.match(UI, /positionScaleDropdown\(foliageScaleDropdown, foliageScaleBtn, true\)/);
  // The placed box uses important values, so no later rule pulls it back.
  assert.match(UI, /position: fixed !important; left: /);
  assert.match(UI, /z-index: 2147483000 !important/);
  // The menu stays inside the screen horizontally.
  assert.match(UI, /Math\.min\(Math\.max\(gap, b\.right - r\.width\), Math\.max\(gap, vw - r\.width - gap\)\)/);
  // The menu opens above the button, or below if there is no room above.
  assert.match(UI, /b\.top - r\.height - gap/);
  assert.match(UI, /b\.bottom \+ gap/);
});

test("closing a zoom menu clears the placed box and drops the menu home", () => {
  // Every close path restores: button toggle, picking a value, and an
  // outside click. The parked menu sits outside its picker, so the global
  // dropdown close never reaches it.
  assert.match(UI, /function restoreScaleDropdown\(drop\)/);
  assert.match(UI, /drop\.style\.cssText = "";\s*unparkScaleDropdown\(drop\);/);
  assert.match(UI, /else restoreScaleDropdown\(scaleDropdown\);/);
  assert.match(UI, /else if \(foliageScaleDropdown\) restoreScaleDropdown\(foliageScaleDropdown\);/);
  assert.match(UI, /restoreScaleDropdown\(scaleDropdown\);\s*\};/);
  assert.match(UI, /restoreScaleDropdown\(foliageScaleDropdown\);/);
  assert.match(UI, /parentElement === document\.body && !d\.classList\.contains\("show"\)/);
  // The footer clip stays for the pills. The menu is not a pill.
  assert.match(CSS, /body\.paperuss-tablet-mode\.tablet-portrait #editorFooter\s*\{[\s\S]{0,600}overflow:\s*hidden\s*!important/);
});
