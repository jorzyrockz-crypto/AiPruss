const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P43: a flat phone top bar, a pinned format toolbar and stat bar, a smaller
// living companion, and All Notes leading to the home workspace.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "utf8");

const start = CSS.indexOf("P43 - PHONE POLISH");
const block = start > 0 ? CSS.slice(start) : "";

test("P43 the phone top bar has no boxes", () => {
  assert.ok(start > 0, "P43 block missing");
  assert.match(block, /\.header\.document-open\.mobile-editor-visible \.menu-toggle,[\s\S]*?background:transparent!important/);
  assert.match(block, /\.header-document-zone \.back-btn,[\s\S]*?border-color:transparent!important/);
  assert.match(block, /#editorMoreBtn\{[\s\S]*?box-shadow:none!important/);
});

test("P43 the editor keeps the bottom edge when the app bar hides", () => {
  assert.match(block, /body\.phone-header-hidden #editor\.mobile-show\{\s*top:0!important;height:100dvh!important/);
  assert.match(block, /body\.phone-header-hidden\.paperuss-ai-open:has\(#paperussAiDrawer\.open:not\(\.expanded\)\) #editor\.mobile-show\{\s*height:100dvh!important/);
});

test("P43 the living companion is 48px on a phone", () => {
  assert.match(block, /#paperussButterflaiCompanion\{\s*width:48px!important;height:48px!important/);
  assert.match(block, /\.butterflai-flight-body\{\s*width:48px!important;height:48px!important/);
});

test("P52d All Notes opens the list on a phone", () => {
  assert.match(BUNDLE, /P52d - All Notes shows the note list/);
  const p52 = BUNDLE.slice(BUNDLE.indexOf("P52d - All Notes shows the note list"));
  assert.doesNotMatch(p52.slice(0, 400), /phoneHome\.open\(\)/);
  assert.match(p52.slice(0, 400), /showMobileList\(\);/);
});
