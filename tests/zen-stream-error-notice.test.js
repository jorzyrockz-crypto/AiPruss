const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// A toast disappears before the station, the address and the error code can be
// read. The player now writes that detail into the Background Audio & Video
// panel, under the now-playing card, and it stays until it is dismissed.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");

test("the audio panel has a place for the failure detail", () => {
  assert.match(EDITOR, /<div class="zen-np-error" id="zenNpError" hidden><\/div>/);
  const card = EDITOR.indexOf('class="zen-now-playing-card"');
  const block = EDITOR.indexOf('id="zenNpError"');
  assert.ok(card > 0 && block > card, "the block sits under the now-playing card");
});

test("the notice carries the three facts", () => {
  const start = EDITOR.indexOf("    showStreamErrorNotice(track, failedUrl, code) {");
  assert.ok(start > 0, "the notice method is missing");
  const end = EDITOR.indexOf("    clearStreamErrorNotice() {", start);
  assert.ok(end > start);
  const block = EDITOR.slice(start, end);
  assert.ok(block.includes('getElementById("zenNpError")'), "the block lives in the panel");
  assert.match(block, /<span>Station<\/span>/);
  assert.match(block, /<span>Address<\/span>/);
  assert.match(block, /<span>Error<\/span>/);
  assert.match(block, /failedUrl \|\| \(track && track\.url\)/);
  assert.ok(block.includes("zen-stream-error-close"), "the block needs a dismiss button");
  assert.ok(block.includes("box.hidden = false"), "the block must be shown");
});

test("browser error codes are named in words", () => {
  const start = EDITOR.indexOf("    _streamErrorCodeLabel(code) {");
  assert.ok(start > 0);
  const block = EDITOR.slice(start, EDITOR.indexOf("    showStreamErrorNotice", start));
  for (const word of ["aborted", "Network error", "decoded", "not playable"]) {
    assert.ok(block.includes(word), "missing label: " + word);
  }
  assert.ok(block.includes("No browser error code"));
});

test("every stream failure records the station, and the watchdog says why", () => {
  assert.match(EDITOR, /const mediaError = this\.audioEl \? this\.audioEl\.error : null;/);
  assert.match(EDITOR, /if \(this\.currentTrack && this\.currentTrack\.type === "stream"\) \{\s*this\.showStreamErrorNotice\(this\.currentTrack, failedUrl, mediaError \? mediaError\.code : 0\);/);
  assert.match(EDITOR, /this\._streamErrorReason = "no-data";/);
  assert.match(EDITOR, /_streamErrorReason === "no-data"/);
});

test("the same station clears the block, a skip keeps it", () => {
  assert.match(EDITOR, /addEventListener\("play", \(\) => \{ if \(this\.currentTrack && this\.currentTrack\.id === this\._streamErrorTrackId\) this\.clearStreamErrorNotice\(\);/);
  assert.match(EDITOR, /this\._streamErrorTrackId = track && track\.id \? track\.id : null;/);
  const start = EDITOR.indexOf("    clearStreamErrorNotice() {");
  const block = EDITOR.slice(start, start + 320);
  assert.ok(block.includes('getElementById("zenNpError")'));
  assert.ok(block.includes("box.hidden = true"));
});

test("the block has its own style inside the panel", () => {
  assert.match(CSS, /\/\* P28\. The stream failure block\./);
  assert.match(CSS, /\.zen-np-error \{[^}]*border-left: 3px solid #c2410c;/);
  assert.match(CSS, /\.zen-stream-error-row code \{[^}]*overflow-wrap: anywhere;/);
  assert.doesNotMatch(CSS, /position: fixed;[^}]*zen-stream-error/);
});

test("the block stays readable in both themes", () => {
  assert.match(CSS, /\/\* P29\./);
  assert.match(CSS, /\.zen-stream-error-row \{[^}]*grid-template-columns: 56px 1fr;/);
  assert.match(CSS, /html\[data-theme="light"\] \.zen-stream-error-head strong \{\s*color: #9a3412;/);
  assert.match(CSS, /html\[data-theme="light"\] \.zen-stream-error-row > span \{\s*color: #475569;/);
  assert.match(CSS, /\.zen-stream-error-close \{[^}]*width: 26px;[^}]*height: 26px;/);
});
