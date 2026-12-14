const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P50: four home-style quick action rows show at once. The other five wait
// behind one "More prompts" row.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-13.js"), "utf8");

const start = CSS.indexOf("P50 - THE STARTER ROWS BECOME QUICK ACTIONS");
const block = start > 0 ? CSS.slice(start) : "";

const listAt = BUNDLE.indexOf('<div class="paperuss-ai-starter-list">');
const listEnd = BUNDLE.indexOf('<div class="paperuss-ai-composer">', listAt);
const list = listAt > 0 && listEnd > listAt ? BUNDLE.slice(listAt, listEnd) : "";
const moreAt = list.indexOf('<div class="paperuss-ai-quick-more"');
const moreBlock = moreAt > 0 ? list.slice(moreAt) : "";

test("P50 four rows show and five wait behind the more row", () => {
  assert.ok(start > 0, "P50 block missing");
  assert.equal((list.slice(0, moreAt).match(/data-starter-prompt=/g) || []).length, 4);
  assert.equal((moreBlock.match(/data-starter-prompt=/g) || []).length, 5);
  assert.match(moreBlock, /class="paperuss-ai-quick-more" id="paperussAiQuickMore" hidden/);
});

test("P50 every row has a tile, a label and a sub-label", () => {
  assert.equal((list.match(/paperuss-ai-quick-tile/g) || []).length, 9);
  assert.equal((list.match(/paperuss-ai-quick-copy/g) || []).length, 9);
  assert.equal((list.match(/<small>/g) || []).length, 9);
  assert.equal((list.match(/<strong>/g) || []).length, 9);
});

test("P50 the prompts and icons keep their old values", () => {
  for (const prompt of [
    "Summarize this note and highlight key actionable takeaways.",
    "/briefing",
    "play music",
    "/story A time-traveling archivist in ancient Alexandria",
    "/matrix Literature synthesis on this topic",
    "/study Action Research & Academic Protocol",
    "/brief Executive Research Defense Deck",
    "/grill-me System Architecture & Feature Alignment",
    "/variables Hypothesis & Variable Mapper",
  ]) {
    assert.ok(list.includes(`data-starter-prompt="${prompt}"`), `${prompt} must stay`);
  }
  for (const icon of ["scan-text", "sun", "music", "book-open", "table", "book-open-check", "panels-top-left", "flame", "git-fork"]) {
    assert.ok(list.includes(`data-lucide="${icon}"`), `${icon} must stay`);
  }
});

test("P50 the tile and the row use the P48 tokens", () => {
  assert.match(block, /flex:0 0 var\(--bf-tile-size,32px\)!important/);
  assert.match(block, /border-radius:var\(--bf-tile-radius,9px\)!important/);
  assert.match(block, /border:1px solid var\(--bf-card-line/);
});

test("P50 the more row toggles the hidden rows", () => {
  assert.match(list, /data-bf-more-prompts aria-controls="paperussAiQuickMore" aria-expanded="false"/);
  assert.match(BUNDLE, /function initPaperussAiQuickMore/);
  assert.match(BUNDLE, /more\.hasAttribute\("hidden"\)/);
  assert.match(BUNDLE, /label\.textContent = open \? "Fewer prompts" : "More prompts"/);
  assert.match(block, /\.paperuss-ai-quick-more\[hidden\]\{\s*display:none!important/);
});
