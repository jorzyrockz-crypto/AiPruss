const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P51: the composer card takes the home card material from the P48 tokens and
// the send button stays a purple round button.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const start = CSS.indexOf("P51 - THE COMPOSER WEARS THE HOME CARD MATERIAL");
const block = start > 0 ? CSS.slice(start) : "";

test("P51 composer card uses the P48 card tokens", () => {
  assert.ok(start > 0, "P51 block missing");
  assert.match(block, /#paperussAiDrawer \.paperuss-ai-composer-card\{/);
  assert.match(block, /border:1px solid var\(--bf-card-line/);
  assert.match(block, /border-radius:var\(--bf-card-radius,16px\)!important/);
  assert.match(block, /box-shadow:var\(--bf-card-shadow/);
  assert.match(block, /background:color-mix\(in srgb,#ffffff 62%,transparent\)!important/);
});

test("P51 dark theme lowers the card fill", () => {
  assert.match(block, /html\[data-theme="dark"\] #paperussAiDrawer \.paperuss-ai-composer-card/);
  assert.match(block, /background:color-mix\(in srgb,#ffffff 6%,transparent\)!important/);
});

test("P51 the send button stays a purple round button", () => {
  assert.match(block, /#paperussAiDrawer \.paperuss-ai-composer-card \.paperuss-ai-send\{/);
  const send = block.slice(block.indexOf(".paperuss-ai-composer-card .paperuss-ai-send{"));
  assert.match(send, /width:28px!important/);
  assert.match(send, /height:28px!important/);
  assert.match(send, /border-radius:50%!important/);
  assert.match(send, /background:#7c5ce6!important/);
});
