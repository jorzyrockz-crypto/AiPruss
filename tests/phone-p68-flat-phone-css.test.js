const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P68: the phone UI is flat. This one block replaced P68, P69, P70 and P71.
// The AI sheet, the floating orb, the dashboard, the dialogs and the floating
// panels lose their gradients, glows, drop shadows and blur.

const CSS = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "utf8");
const MARK = "/* P68 - flat phone chrome:";
const START = CSS.indexOf(MARK);
const block = START >= 0 ? CSS.slice(START) : "";

test("the flat phone block sits in a phone width block", () => {
  assert.ok(START > 0, "flat phone block missing");
  assert.match(block, /@media \(max-width: 640px\) \{/);
});

test("the old P68 to P71 blocks are gone", () => {
  ["/* P69 -", "/* P70 -", "/* P71 -"].forEach((marker) => {
    assert.ok(!CSS.includes(marker), `${marker} is still in the file`);
  });
});

test("no doubled id and no extra ids are used to win", () => {
  assert.doesNotMatch(block, /#[\w-]+#[\w-]+/);
  assert.match(block, /^\s*body #paperussAiDrawer\.open,$/m);
  assert.match(block, /^\s*body\.paperuss-ai-open #paperussAiDrawer\.open:not\(\.expanded\) \{$/m);
});

test("the sheet is one solid surface with an --fg line", () => {
  assert.match(block, /--flat-line: color-mix\(in srgb, var\(--fg\) 26%, transparent\);/);
  assert.match(block, /--flat-card: color-mix\(in srgb, var\(--fg\) 4%, var\(--surface\)\);/);
  assert.match(block, /background: var\(--surface\) !important;[\s\S]*?box-shadow: none !important;[\s\S]*?border: 1px solid var\(--flat-line\) !important;/);
  assert.match(block, /\.paperuss-ai-head \{[\s\S]*?border-bottom: 1px solid var\(--flat-line\) !important;/);
});

test("the sheet cards get a fill and a line", () => {
  assert.match(block, /:is\(\.paperuss-ai-welcome, \.paperuss-ai-composer-card\) \{[\s\S]*?background: var\(--flat-card\) !important;[\s\S]*?border: 1px solid var\(--flat-line\) !important;/);
  assert.match(block, /\.paperuss-ai-starter-chip \{[\s\S]*?background: var\(--flat-card\) !important;/);
});

test("the context badge is readable on its tint", () => {
  const badge = block.slice(block.indexOf(".paperuss-ai-context-badge {"));
  assert.match(badge, /border: 1px solid var\(--flat-line\) !important;/);
  assert.match(badge, /color: var\(--fg\) !important;/);
  assert.doesNotMatch(badge, /color: var\(--bf-accent-emphasis\) !important;/);
});

test("the orb is flat resting, hovered and in Zen, and covers the loud emotions", () => {
  assert.match(block, /#paperussButterflaiCompanion:hover \.butterflai-flight-body,/);
  assert.match(block, /#paperussButterflaiCompanion:not\(:hover\) \.butterflai-flight-body,/);
  assert.match(block, /emotion-peaceful,/);
  assert.match(block, /emotion-twilight,/);
  assert.match(block, /body\.paperuss-zen-mode #paperussButterflaiCompanion \.butterflai-flight-body \{/);
  const orb = block.slice(block.indexOf("#paperussButterflaiCompanion:hover .butterflai-flight-body,"));
  assert.match(orb, /background: var\(--surface\) !important;/);
  assert.match(orb, /box-shadow: none !important;/);
  assert.match(orb, /backdrop-filter: none !important;/);
});

test("the orb badge, speech bubble and notification hub are flat", () => {
  assert.match(block, /\.butterflai-pulse-badge,[\s\S]*?\.butterflai-pulse-badge\.hidden \{[\s\S]*?box-shadow: none !important;/);
  assert.match(block, /:is\(\.butterflai-speech-bubble, #butterflaiNotificationHub, \.butterflai-notification-hub\) \{[\s\S]*?box-shadow: none !important;/);
});

test("the dashboard hero, top bar and cards are flat", () => {
  assert.match(block, /\.ap-dash-welcome \{[\s\S]*?background: #2f5442 !important;[\s\S]*?box-shadow: none !important;/);
  assert.match(block, /\.ap-dash-welcome::after \{ content: none !important; \}/);
  assert.match(block, /\.ap-dash-top \{[\s\S]*?backdrop-filter: none !important;/);
  assert.match(block, /:is\(\.ap-dash-card, \.ap-dash-quick > button, \.ap-dash-stats article\) \{[\s\S]*?background: #fffdf8 !important;[\s\S]*?box-shadow: none !important;/);
  assert.match(block, /\.ap-dash-music-art \{ background: #eef1e7 !important; \}/);
});

test("the dialogs and their scrim are flat", () => {
  assert.match(block, /\.modal-overlay \{[\s\S]*?backdrop-filter: none !important;/);
  assert.match(block, /\.modal-overlay :is\(\.modal, \[role="dialog"\]\),[\s\S]*?\[id\$="Overlay"\] \[role="dialog"\] \{[\s\S]*?box-shadow: none !important;[\s\S]*?background-image: none !important;/);
});

test("the last floating panels are flat", () => {
  ["#notifPanel", ".profile-panel", "#imgSheet", "#tblSheet", "#tblTools", "#editorFindPanel"].forEach((name) => {
    assert.ok(block.includes(name), `${name} missing`);
  });
  const panels = block.slice(block.indexOf("#notifPanel,"));
  assert.match(panels, /background: var\(--surface\) !important;/);
  assert.match(panels, /border: 1px solid color-mix\(in srgb, var\(--fg\) 26%, transparent\) !important;/);
  assert.match(panels, /box-shadow: none !important;/);
  assert.match(panels, /backdrop-filter: none !important;/);
});
