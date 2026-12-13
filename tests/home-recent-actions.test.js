"use strict";
// A recent note on the home is a row: the title opens it, and two buttons pin
// it or delete it, without leaving the home.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(root, "assets", "bundle-10.js"), "utf8");
const CSS = fs.readFileSync(path.join(root, "assets", "paperuss-docs.css"), "utf8");

test("a pinned note comes before the rest, then the newest wins", () => {
  const start = BUNDLE.indexOf("const activeNotes=()=>");
  assert.ok(start > 0, "the note list is missing");
  const line = BUNDLE.slice(start, BUNDLE.indexOf(";", start));
  assert.match(line, /Number\(b\.pinned\?1:0\)-Number\(a\.pinned\?1:0\)/);
  assert.match(line, /Number\(b\.updatedAt\|\|0\)-Number\(a\.updatedAt\|\|0\)/);
});

test("each recent row opens, pins and deletes", () => {
  const start = BUNDLE.indexOf("const paperussDashRecentRow = (n) => {");
  assert.ok(start > 0, "the row builder is missing");
  const block = BUNDLE.slice(start, BUNDLE.indexOf("const show=()=>{", start));
  assert.match(block, /data-dash-note="' \+ safe\(n\.id\)/);
  assert.match(block, /data-dash-pin="' \+ safe\(n\.id\)/);
  assert.match(block, /data-dash-delete="' \+ safe\(n\.id\)/);
  assert.match(block, /n\.pinned \? ' is-pinned' : ''/);
  assert.match(block, /n\.pinned \? 'pin-off' : 'pin'/);
  assert.match(block, /data-lucide="trash-2"/);
});

test("the list uses the row builder", () => {
  assert.match(BUNDLE, /const recent=notes\.slice\(0,5\)\.map\(paperussDashRecentRow\)\.join/);
});

test("pin updates its own row and delete redraws the home", () => {
  const start = BUNDLE.indexOf('const pinBtn=e.target.closest("[data-dash-pin]");');
  assert.ok(start > 0, "the row actions are missing");
  const block = BUNDLE.slice(start, start + 1400);
  const deleteAt = block.indexOf("const deleteRecentBtn=");
  assert.ok(deleteAt > 0, "the delete branch is missing");
  const pinBranch = block.slice(0, deleteAt);
  assert.match(pinBranch, /window\.togglePin\(pinId\)/);
  // Pinning only changes that row, so the home must not redraw.
  assert.doesNotMatch(pinBranch, /show\(\)/, "pinning must not redraw the home");
  assert.match(pinBranch, /pinBtn\.classList\.toggle\("is-on",nowOn\)/);
  assert.match(pinBranch, /classList\.toggle\("is-pinned",nowOn\)/);
  const deleteBranch = block.slice(deleteAt);
  assert.match(deleteBranch, /window\._moveNoteToTrash\(id\)/);
  assert.match(deleteBranch, /show\(\)/);
  // Deleting never removes a note outright when the trash is available.
  assert.match(deleteBranch, /typeof window\._moveNoteToTrash==="function"/);
});

test("the row keeps its buttons reachable on a touch screen", () => {
  assert.match(CSS, /\/\* P17\. A recent note on the home is a row you can act on\./);
  assert.match(CSS, /\.ap-dash-recent-actions\{display:flex;align-items:center;gap:2px;opacity:0/);
  assert.match(CSS, /\.ap-dash-recent:hover \.ap-dash-recent-actions,\.ap-dash-recent:focus-within \.ap-dash-recent-actions,\.ap-dash-recent\.is-pinned \.ap-dash-recent-actions\{opacity:1\}/);
  assert.match(CSS, /@media \(hover: none\), \(pointer: coarse\)\{\.ap-dash-recent-actions\{opacity:1\}\}/);
  assert.match(CSS, /\.ap-dash-mini\.danger:hover\{background:#f8e9e7/);
});
