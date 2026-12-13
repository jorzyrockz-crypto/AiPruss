const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P40: on a phone ButterflAI is a half sheet and the editor ends where the
// sheet starts. Expand still gives the full screen. Pinned to the source.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-13.js"), "utf8");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");

test("P40 ButterflAI is a half sheet on a phone", () => {
  assert.match(CSS, /body\.paperuss-ai-open #paperussAiDrawer\.open:not\(\.expanded\)\{[\s\S]*?height:50dvh!important/);
  assert.match(CSS, /body\.paperuss-ai-open #paperussAiDrawer\.open:not\(\.expanded\)\{[\s\S]*?max-height:50dvh!important/);
  assert.match(CSS, /body\.paperuss-ai-open #paperussAiDrawer\.open:not\(\.expanded\)\{[\s\S]*?min-height:0!important/);
  assert.match(CSS, /body\.paperuss-ai-open #paperussAiDrawer\.open:not\(\.expanded\)\{[\s\S]*?border-radius:22px 22px 0 0!important/);
  assert.match(CSS, /body\.paperuss-ai-open #paperussAiDrawer\.open:not\(\.expanded\)\{[\s\S]*?left:0!important/);
});

test("P40 the sheet is a panel on top of a full height editor", () => {
  assert.match(CSS, /body\.paperuss-ai-open:has\(#paperussAiDrawer\.open:not\(\.expanded\)\) #editor\.mobile-show\{[\s\S]*?height:calc\(100dvh - 54px/);
  assert.match(CSS, /body\.paperuss-ai-open:has\(#paperussAiDrawer\.open:not\(\.expanded\)\) #editor\.mobile-show #editorScrollContainer\{[\s\S]*?scroll-padding-bottom:50dvh!important/);
});

test("P40 a phone sheet opens with the keyboard down and takes 40px targets", () => {
  assert.match(BUNDLE, /if \(window\.innerWidth > 640\) d\.querySelector\("#paperussAiPrompt"\)\?\.focus\(\);/);
  assert.match(CSS, /body\.paperuss-ai-open #paperussAiDrawer \.paperuss-ai-head-btn\{[\s\S]*?width:40px!important/);
  assert.match(CSS, /body\.paperuss-ai-open #paperussAiDrawer \.paperuss-ai-send\{[\s\S]*?width:44px!important/);
});

test("P40 the prompt keyboard turns the sheet full height", () => {
  assert.match(CSS, /body\.virtual-keyboard-open\.paperuss-ai-open:has\(#paperussAiPrompt:focus\) #paperussAiDrawer\.open:not\(\.expanded\)\{[\s\S]*?100dvh - var\(--tablet-kb-offset, 0px\)/);
  assert.match(CSS, /body\.virtual-keyboard-open\.paperuss-ai-open:has\(#paperussAiPrompt:focus\) #editor\.mobile-show\{[\s\S]*?opacity:0!important/);
});

test("P40 expand keeps the full screen", () => {
  // No P40 rule may touch the expanded drawer, so the existing full-screen
  // rules still win when the user taps expand.
  const start = CSS.indexOf("P40 - BUTTERFLAI ON A PHONE");
  assert.ok(start > 0, "P40 block missing");
  const block = CSS.slice(start);
  assert.doesNotMatch(block, /#paperussAiDrawer\.open\.expanded\s*\{/);
  assert.doesNotMatch(block, /\.expanded\{/);
});
