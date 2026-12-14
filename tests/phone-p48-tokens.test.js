const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P48: the drawer gets one set of shape tokens. Nothing reads them yet, so the
// step must not change a pixel.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");

const start = CSS.indexOf("P48 - ONE SHAPE LANGUAGE");
// The P48 block ends where the next P-block begins; later blocks may use the
// tokens, and that must not count against this step.
const end = CSS.indexOf("P49 - ", start);
const block = start > 0 ? CSS.slice(start, end > start ? end : CSS.length) : "";

test("P48 the token block exists with the home shapes", () => {
  assert.ok(start > 0, "P48 block missing");
  for (const token of [
    "--bf-card-radius:16px",
    "--bf-card-pad:14px",
    "--bf-tile-size:32px",
    "--bf-tile-radius:9px",
    "--bf-gap:8px",
  ]) {
    assert.ok(block.includes(token), `${token} must be declared`);
  }
});

test("P48 the line and shadow follow the theme", () => {
  assert.match(block, /--bf-card-line:color-mix\(/);
  assert.match(block, /--bf-card-shadow:/);
  for (const prefix of ['html[data-theme="dark"] #paperussAiDrawer', "body.dark #paperussAiDrawer", ".dark-theme #paperussAiDrawer"]) {
    assert.ok(block.includes(prefix), `${prefix} must carry the dark tokens`);
  }
});

test("P48 no rule reads a token yet, so the step is invisible", () => {
  assert.equal(block.includes("var(--bf-"), false, "no token may be used in this step");
  assert.equal(block.includes("!important"), false, "the token block needs no important");
});
