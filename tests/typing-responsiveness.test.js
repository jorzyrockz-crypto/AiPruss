"use strict";
// Typing must not run document-wide work on every key. These checks pin the
// three places that used to do it: the accessibility observer, the section id
// and TOC pass in the body setter, and the history snapshot.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(root, "assets", "bundle-10.js"), "utf8");

test("the accessibility observer does not enhance every node typed into", () => {
  assert.match(BUNDLE, /const inEditingSurface=\(node\)=>\{const el=node\?\.nodeType===1\?node:\(node\?\.parentElement\|\|null\);return !!\(el&&el\.closest&&el\.closest\("#noteBody,#pagesContainer,\.page-content-slot,\[contenteditable=\\"true\\"\]"\)\)\}/);
  assert.match(BUNDLE, /if\(inEditingSurface\(r\.target\)\)\{editorDirty=true;continue\}/);
  // One coalesced pass stands in for the per-node passes.
  assert.match(BUNDLE, /if\(editorDirty\)\{editorDirty=false;try\{paperussEnhanceAccessibility\(document\)\}/);
});

test("the body setter can skip the section id and TOC parse", () => {
  assert.match(BUNDLE, /if\(options\.toc!==false\)\{next=ensureStableSectionIdsInHtml\(next\);next=refreshLeafTocInHtml\(note,activeLeaf,next\)\}/);
});

test("typing skips that pass and asks for one after the last key", () => {
  assert.match(BUNDLE, /setDocumentBodyHtml\(n, rawHtml, \{ touch: true, sanitize: false, toc: false \}\);\r*\n\s*paperussScheduleTypingTocPass\(\);/);
  assert.match(BUNDLE, /const paperussScheduleTypingTocPass = debounce\(\(\) => \{/);
  const start = BUNDLE.indexOf("const paperussScheduleTypingTocPass = debounce(");
  const block = BUNDLE.slice(start, BUNDLE.indexOf("}, 700);", start));
  assert.match(block, /setDocumentBodyHtml\(cur, surface\.innerHTML, \{ touch: false, sanitize: false \}\)/);
});

test("a history snapshot reads the document when its timer fires", () => {
  assert.match(BUNDLE, /const takeSnapshot = \(\) => \{\r*\n\s*if \(isRestoringHistory\) return;/);
  const start = BUNDLE.indexOf("function pushHistorySnapshot(");
  const block = BUNDLE.slice(start, start + 2000);
  // The reads live inside the timer, not on the keystroke.
  const timerAt = block.indexOf("const takeSnapshot");
  assert.ok(timerAt > 0);
  assert.ok(block.indexOf("const content = getDocumentBodyHtml(n);") > timerAt);
  assert.ok(block.indexOf("const caret = getCaretState();") > timerAt);
});
