const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P42 (now P46): the phone ButterflAI head is one row, and the four actions
// live in a more menu beside the close button.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-13.js"), "utf8");

const start = CSS.indexOf("P46 - ONE ROW HEAD AND A MORE MENU");
const block = start > 0 ? CSS.slice(start) : "";

test("P42 the old two-row rules are removed, so P46 is the only source", () => {
  assert.equal(
    CSS.indexOf("P42 - A CLEAN BUTTERFLAI HEADER ON A PHONE"),
    -1,
    "the P42 block must be gone",
  );
  assert.equal(CSS.indexOf("repeat(4,40px)"), -1, "the P42 grid columns must be gone");
  assert.equal(CSS.indexOf("[data-ai-history]{grid-area:2/3}"), -1, "the P42 grid areas must be gone");
});

test("P42 the phone head is one flex row", () => {
  assert.ok(start > 0, "P46 block missing");
  assert.match(
    block,
    /#paperussAiDrawer\.open:not\(\.expanded\) \.paperuss-ai-head\{[\s\S]*?display:flex!important/,
  );
  assert.match(block, /align-items:center!important/);
  assert.match(block, /column-gap:8px!important/);
});

test("P42 the brand, the title and the actions are flex rows again", () => {
  assert.match(
    block,
    /#paperussAiDrawer \.paperuss-ai-brand,\s*body\.paperuss-ai-open #paperussAiDrawer \.paperuss-ai-title-wrap,\s*body\.paperuss-ai-open #paperussAiDrawer \.paperuss-ai-head-actions\{\s*display:flex!important/,
  );
});

test("P42 the note chip is inline and ends with an ellipsis", () => {
  assert.match(block, /\.paperuss-ai-context-badge\{\s*flex:0 1 auto!important/);
  assert.match(block, /#paperussAiContextName\{\s*min-width:0;overflow:hidden;text-overflow:ellipsis/);
});

test("P42 four actions live in a more menu on a phone", () => {
  assert.match(BUNDLE, /<div class="paperuss-ai-more-wrap">/);
  assert.match(BUNDLE, /data-ai-more aria-controls="paperussAiMoreMenu"/);
  assert.match(BUNDLE, /<div class="paperuss-ai-more-menu" id="paperussAiMoreMenu" role="menu"/);
  // The close button is a sibling of the wrapper, not inside the menu.
  const wrapAt = BUNDLE.indexOf('class="paperuss-ai-more-wrap"');
  const menuAt = BUNDLE.indexOf('class="paperuss-ai-more-menu"');
  const closeAt = BUNDLE.indexOf('data-ai-close title="Close Assistant"');
  assert.ok(wrapAt > 0 && menuAt > wrapAt && closeAt > menuAt);
  // The four actions sit between the wrapper and the close button.
  for (const attr of ["history", "open-memory", "expand", "settings"]) {
    const at = BUNDLE.indexOf(`data-ai-${attr}`);
    assert.ok(at > menuAt && at < closeAt, `${attr} must be inside the menu`);
  }
});

test("P42 the more menu opens and closes on a phone only", () => {
  assert.match(block, /\.paperuss-ai-more-wrap\.open \.paperuss-ai-more-menu\{\s*display:flex/);
  assert.match(block, /#paperussAiDrawer \.paperuss-ai-more-wrap,\s*#paperussAiDrawer \.paperuss-ai-more-menu\{\s*display:contents!important/);
  assert.match(block, /#paperussAiDrawer \.paperuss-ai-more-btn\{\s*display:none!important/);
  assert.match(BUNDLE, /w\.classList\.toggle\("open"\)/);
});
