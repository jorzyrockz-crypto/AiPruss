"use strict";
// The home shows a short user guide under the app-maintenance card. It shows
// three cards in one row and slides to the next row of three.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(root, "assets", "bundle-10.js"), "utf8");
const CSS = fs.readFileSync(path.join(root, "assets", "paperuss-docs.css"), "utf8");

test("the guide holds three rows of three help cards", () => {
  const start = BUNDLE.indexOf("const GUIDE_PAGES = [");
  assert.ok(start > 0, "the guide data is missing");
  const block = BUNDLE.slice(start, BUNDLE.indexOf("];", start) + 2);
  const icons = block.match(/icon: "/g) || [];
  assert.equal(icons.length, 9, "nine cards fill three rows of three");
  const rows = block.match(/^      \[$/gm) || [];
  assert.equal(rows.length, 3, "three rows");
});

test("the guide card sits right under the app-maintenance card", () => {
  const update = BUNDLE.indexOf("ap-dash-update-card");
  const guide = BUNDLE.indexOf("${guideHtml}</section>");
  assert.ok(update > 0 && guide > update, "the guide follows the update card");
  assert.ok(BUNDLE.includes('data-dash-guide-track'), "the track is missing");
  assert.ok(BUNDLE.includes("translateX(-${guideIndex*100}%)"), "the track is not parked on a row");
});

test("the arrows, the dots and the timer move the carousel", () => {
  assert.match(BUNDLE, /data-dash-guide="prev"/);
  assert.match(BUNDLE, /data-dash-guide="next"/);
  assert.match(BUNDLE, /data-dash-guide-dot="\$\{i\}"/);
  assert.match(BUNDLE, /goGuide\(guideIndex\+\(guideBtn\.dataset\.dashGuide==="prev"\?-1:1\)\)/);
  assert.match(BUNDLE, /setInterval\(\(\) => \{/);
  assert.match(BUNDLE, /guideIndex = \(guideIndex \+ 1\) % GUIDE_PAGES\.length/);
  assert.match(BUNDLE, /if\(guideTimer\)\{clearInterval\(guideTimer\)/, "the timer stops on close");
});

test("one row is three cards, and the slide is animated", () => {
  assert.match(CSS, /\.ap-dash-guide-page\{flex:0 0 100%;display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(CSS, /\.ap-dash-guide-track\{display:flex;transition:transform/);
  assert.match(CSS, /@media \(prefers-reduced-motion:reduce\)\{\.ap-dash-guide-track\{transition:none\}\}/);
});
