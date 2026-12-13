const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P47A: the copy and edit buttons sit under the bubble, not on a grey tile.
// A dark-theme rule painted the whole user row, and its selector outranked the
// later transparent row rule.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");

const start = CSS.indexOf("P47A - THE USER ROW SHOWS NO TILE");
const block = start > 0 ? CSS.slice(start) : "";

test("P47A the dark user row is transparent", () => {
  assert.ok(start > 0, "P47A block missing");
  for (const prefix of ['html[data-theme="dark"] .paperuss-ai-msg.user', "body.dark .paperuss-ai-msg.user", ".dark-theme .paperuss-ai-msg.user"]) {
    assert.ok(block.includes(prefix), `${prefix} must be in the block`);
  }
  assert.match(block, /background:transparent!important/);
});

test("P47A the block comes after the dark row paint", () => {
  const darkPaint = CSS.indexOf('[data-theme="dark"] .paperuss-ai-msg.user,');
  assert.ok(darkPaint > 0, "the old dark row rule must still exist");
  assert.ok(start > darkPaint, "P47A must load after the old paint");
});
