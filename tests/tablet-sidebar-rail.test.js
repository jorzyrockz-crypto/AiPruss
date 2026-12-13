"use strict";
// On a tablet the sidebar is a rail inside a drawer. The button in its header
// must widen the drawer, or the expanded labels are cut off at 68px.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(root, "assets", "paperuss-docs.css"), "utf8");

test("the landscape drawer width follows the rail state", () => {
  assert.match(CSS, /\/\* P19\. On a tablet the sidebar is a narrow rail/);
  assert.match(CSS, /body\.paperuss-tablet-mode\.tablet-portrait:has\(#sidebar\.expanded\) \{\s*\r?\n\s*--tablet-sidebar-width: min\(230px, 64vw\);/);
});

test("the landscape rail expands to the desktop width", () => {
  assert.match(CSS, /body\.paperuss-tablet-mode\.tablet-landscape #sidebar\.expanded,\s*\r?\nbody\.paperuss-tablet-mode\.tablet-landscape \.sidebar\.expanded \{\s*\r?\n\s*width: 230px !important;/);
});

test("the drawer width still drives both panels", () => {
  assert.match(CSS, /width: var\(--tablet-sidebar-width, 68px\) !important/);
  assert.match(CSS, /left: var\(--tablet-sidebar-width, 68px\) !important/);
});
