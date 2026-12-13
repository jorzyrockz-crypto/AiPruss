"use strict";
// ButterflAI can ask before a reply is kept. The card builds its buttons from
// the live context and the skills the app has. A checklist inside a note is
// real: one tap on a box marks the item done and saves the Leaf.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const AI = fs.readFileSync(path.join(root, "assets", "bundle-13.js"), "utf8");
const EDITOR = fs.readFileSync(path.join(root, "assets", "bundle-10.js"), "utf8");
const SHELL = fs.readFileSync(path.join(root, "PapeRuss-v60.1.0-tablet-edition.html"), "utf8");
const CSS = fs.readFileSync(path.join(root, "assets", "paperuss-docs.css"), "utf8");

test("a reply can offer to attach itself to a note", () => {
  assert.match(AI, /text\.replace\(\/:::\(\?:attach\|note\)/);
  assert.match(AI, /Attach this reply to the open Leaf\?/);
  assert.match(AI, /Keep this reply in a note\?/);
  assert.match(AI, /data-attach-reply="leaf"/);
  assert.match(AI, /data-attach-reply="note"/);
});

test("the card actions follow the context and the skills that exist", () => {
  const start = AI.indexOf("// Extract :::attach / :::note");
  assert.ok(start > 0, "the attach card is missing");
  const block = AI.slice(start, AI.indexOf("// Extract :::calculeaf", start));
  assert.match(block, /window\._paperussContext\?\.get\?\.\(\)/);
  assert.match(block, /window\._paperussActions\?\.features\?\.\(\)/);
  assert.match(block, /features\.includes\("leaf"\)/);
  assert.match(block, /ctx\.activeNote === true && ctx\.activeLeaf === true && ctx\.leafType === "richtext"/);
  assert.match(block, /typeof window\._paperussAiApp\?\.createResponseNote === "function"/);
  // A read-only app still gets copy, and never an empty card.
  assert.match(block, /data-attach-reply="copy"/);
});

test("the attach actions are wired to the real note APIs", () => {
  assert.match(AI, /const attachReplyBtn = e\.target\.closest\("\[data-attach-reply\]"\)/);
  assert.match(AI, /const res = applyInsert\(\{ html \}\)/);
  assert.match(AI, /createResponseNote\(title, html\)/);
  // The reply is copied without its own cards and buttons.
  assert.match(AI, /clone\.querySelectorAll\("\.paperuss-ai-action-card, \.paperuss-ai-msg-actions/);
});

test("ButterflAI is told to offer the attach card", () => {
  assert.match(AI, /OFFER TO KEEP THE REPLY/);
  assert.match(AI, /:::attach\{\\"title\\":/);
});

test("a checklist in a note is a real, tickable list", () => {
  assert.match(AI, /class="task-checkbox ' \+ \(isDone \? "checked" : ""\) \+ '" contenteditable="false"/);
  assert.match(SHELL, /class="task-checkbox ' \+ \(isDone \? "checked" : ""\) \+ '" contenteditable="false"/);
  assert.match(EDITOR, /closest\?\.\("\.leaf-task-item > \.task-checkbox, \.leaf-checklist \.task-checkbox"\)/);
  assert.match(EDITOR, /box\.classList\.toggle\("checked", done\)/);
  // The edit must reach the editable root, so the Leaf is saved.
  assert.match(EDITOR, /box\.closest\('\[contenteditable="true"\]'\) \|\| document\.getElementById\("noteBody"\)/);
  assert.match(EDITOR, /new InputEvent\("input", \{ bubbles: true, inputType: "insertText" \}\)/);
});

test("the checklist keeps its look on screen, in print and without motion", () => {
  assert.match(CSS, /\/\* P16\. A checklist in a note can be ticked\./);
  assert.match(CSS, /\.leaf-checklist\{list-style:none/);
  assert.match(CSS, /\.task-checkbox\.checked\{background:#315a45;border-color:#315a45\}/);
  assert.match(CSS, /\.task-checkbox\.checked::after\{content:""/);
  assert.match(CSS, /@media print\{\.task-checkbox,\.task-checkbox\.checked\{background:transparent !important/);
  assert.match(CSS, /@media \(prefers-reduced-motion:reduce\)\{\.task-checkbox\{transition:none\}\}/);
});
