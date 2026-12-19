const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P113 - living backdrop on the mobile editor.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function canvasSlice() {
  const a = BUNDLE.indexOf("  const paperussZenCanvas = {");
  const b = BUNDLE.indexOf("  window.paperussZenCanvas = paperussZenCanvas;", a);
  assert.ok(a > 0 && b > a, "missing canvas object");
  return BUNDLE.slice(a, b);
}

test("P113 phone CSS shows the backdrop only in the open phone editor", () => {
  const a = CSS.indexOf("/* P113 - LIVING BACKDROP ON THE MOBILE EDITOR");
  assert.ok(a > 0, "missing P113 CSS block");
  const b = CSS.indexOf("/* END P113 */", a);
  assert.ok(b > a, "missing P113 CSS end marker");
  const src = CSS.slice(a, b);
  assert.match(src, /@media \(max-width: 640px\) \{/);
  assert.match(src, /#editor #zenLivingCanvas \{\s*top: 0 !important;\s*width: 100vw !important;\s*height: 100vh !important;\s*height: 100dvh !important;\s*opacity: \.7 !important;\s*\}/);
  assert.match(src, /html body #editor:not\(\.mobile-show\) #zenLivingCanvas,[\s\S]*?display: none !important;/);
  assert.match(src, /html body #editor\.mobile-show,\s*html body\.paperuss-zen-mode\[data-zen-theme\] #editor\.mobile-show,[\s\S]*?background: transparent !important;/);
  assert.match(src, /html body #editor\.mobile-show :is\(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer, \.editor-content\),[\s\S]*?background: transparent !important;/);
  assert.match(src, /html body #editor\.mobile-show\.phone-flow-view #noteBody,[\s\S]*?background: transparent !important;/);
  assert.match(src, /html body #editor\.mobile-show #pagesContainer :is\(\.print-page-card, \.page-sheet\) \{\s*z-index: 1 !important;\s*\}/);
  assert.ok(a > CSS.indexOf("/* P105 - LIVING CANVAS BEHIND THE DESK"), "P113 CSS must come after P105");
});

test("P113 phone engine uses the visual viewport, low power and keyboard pause", () => {
  const src = canvasSlice();
  assert.match(src, /Math\.min\(window\.innerWidth, window\.innerHeight\) <= 600 \|\| window\.innerWidth <= 640\);/);
  assert.match(src, /const scheduleResize = \(\) => \{ clearTimeout\(resizeTimer\); resizeTimer = setTimeout\(\(\) => \{ this\._detectEnv\(\); this\.resize\(\); \}, 120\); \};/);
  assert.match(src, /window\.addEventListener\("resize", scheduleResize\);/);
  assert.match(src, /window\.visualViewport\.addEventListener\("resize", scheduleResize\);/);
  assert.match(src, /window\.visualViewport\.addEventListener\("scroll", scheduleResize\);/);
  assert.match(src, /const vv = window\.visualViewport;\s*const w = Math\.max\(1, window\.innerWidth\), h = Math\.max\(1, Math\.round\(\(vv && vv\.height\) \|\| window\.innerHeight\)\);/);
  assert.match(src, /if \(document\.body && document\.body\.classList\.contains\("virtual-keyboard-open"\)\) \{ this\.animId = requestAnimationFrame\(loop\); return; \}/);
  assert.match(src, /window\.addEventListener\("touchstart", markTouch, \{ passive: true, capture: true \}\);/);
  assert.match(src, /window\.addEventListener\("touchmove", markTouch, \{ passive: true, capture: true \}\);/);
  assert.match(src, /window\.__paperussLastTouchAt = t; window\.__paperussLastScrollAt = t;/);
});

test("P113 applies the backdrop state on phone editor and view switches", () => {
  const apply = "try { if (window.paperussZenCanvas && typeof window.paperussZenCanvas._applyNow === \"function\") window.paperussZenCanvas._applyNow(); } catch (_) {}";
  assert.ok(BUNDLE.includes('if (header) header.classList.add("mobile-editor-visible");\r\r\n    ' + apply), "showMobileEditor must refresh the backdrop");
  assert.ok(BUNDLE.includes('if (header) header.classList.remove("mobile-editor-visible");\r\r\n    ' + apply), "showMobileList must refresh the backdrop");
  assert.ok(BUNDLE.includes(apply + '\r\r\n    try { window.dispatchEvent(new CustomEvent("paperuss:phone-view"'), "setPhoneEditorView must refresh the backdrop");
});
