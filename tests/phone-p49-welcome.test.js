const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P49: the welcome intro is one card with a caps eyebrow and a tinted circle
// behind the mascot, in the home shape language. The starter rows stay outside.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-13.js"), "utf8");

const start = CSS.indexOf("P49 - THE WELCOME BLOCK BECOMES A HOME CARD");
const block = start > 0 ? CSS.slice(start) : "";

test("P49 the intro is one card on the P48 tokens", () => {
  assert.ok(start > 0, "P49 block missing");
  assert.match(block, /#paperussAiDrawer \.paperuss-ai-welcome\{[\s\S]*?border:1px solid var\(--bf-card-line/);
  assert.match(block, /border-radius:var\(--bf-card-radius,16px\)!important/);
  assert.match(block, /box-shadow:var\(--bf-card-shadow/);
});

test("P49 the card holds the intro, not the starter rows", () => {
  assert.equal(block.includes(".paperuss-ai-empty{\n  border"), false);
  assert.match(block, /#paperussAiDrawer \.paperuss-ai-empty\{\s*padding:8px 8px!important/);
  const wrapAt = BUNDLE.indexOf('<div class="paperuss-ai-welcome">');
  const listAt = BUNDLE.indexOf('<div class="paperuss-ai-starter-list">', wrapAt);
  assert.ok(wrapAt > 0, "the intro wrapper must be in the markup");
  assert.ok(listAt > wrapAt, "the starter list must follow the wrapper");
  const intro = BUNDLE.slice(wrapAt, listAt);
  assert.match(intro, /paperuss-ai-empty-mascot/);
  assert.match(intro, /How can I help you today\?/);
  assert.match(intro, /plan your schedule\./);
  assert.equal(intro.includes("paperuss-ai-starter-chip"), false);
});

test("P49 a caps eyebrow sits above the mascot", () => {
  assert.match(block, /\.paperuss-ai-welcome::before\{\s*content:"A CALM PLACE TO THINK"/);
  assert.match(block, /text-transform:uppercase/);
  assert.match(block, /letter-spacing:var\(--bf-eyebrow-track/);
});

test("P49 the mascot sits in a tinted circle", () => {
  assert.match(block, /\.paperuss-ai-welcome \.paperuss-ai-empty-mascot\{[\s\S]*?width:64px!important/);
  assert.match(block, /border-radius:50%!important/);
  assert.match(block, /radial-gradient\(circle at 50% 38%,color-mix\(in srgb,#7c5ce6/);
});

test("P49 the card has a wash for both themes", () => {
  assert.match(block, /background:color-mix\(in srgb,#ffffff 62%,transparent\)!important/);
  assert.match(block, /html\[data-theme="dark"\] #paperussAiDrawer \.paperuss-ai-welcome[\s\S]*?background:color-mix\(in srgb,#ffffff 4%,transparent\)/);
});
