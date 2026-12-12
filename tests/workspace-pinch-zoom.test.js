"use strict";
// Pinch zoom belongs to the workspace. The bars (top bar, format bar,
// bottom bar), the sidebar, the note list and dialogs stay at 100%.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(root, "PapeRuss-v60.1.0-tablet-edition.html"), "utf8");
const CSS = fs.readFileSync(path.join(root, "assets", "paperuss-docs.css"), "utf8");

test("the pinch CSS refuses pinch-zoom on chrome and allows it in the workspace", () => {
  const i = CSS.indexOf("/* P11.");
  assert.ok(i > 0, "the P11 pinch block is missing");
  const block = CSS.slice(i);
  assert.match(block, /#appHeader, #formatBar, #editorFooter, #sidebar, #noteList,[\s\S]{0,120}touch-action:\s*manipulation\s*!important/);
  assert.match(block, /#editorScrollContainer, #deskBackdropArea[\s\S]{0,200}touch-action:\s*pan-x pan-y pinch-zoom\s*!important/);
  assert.match(block, /\.foliage-stage-scroll[\s\S]{0,200}pinch-zoom\s*!important/);
  assert.match(block, /\.pdf-smart-scroll\s*\{[\s\S]{0,120}pinch-zoom\s*!important/);
  // The page edge rule stays above the block.
  assert.ok(CSS.indexOf("html, body { overscroll-behavior: none !important; }") < i);
});

test("the zoom engine routes a workspace pinch to the document or slide zoom", () => {
  const i = HTML.indexOf("paperuss-v59-workspace-only-zoom-engine");
  const block = HTML.slice(i, HTML.indexOf("</script>", i));
  assert.match(block, /isWorkspaceZoomTarget/);
  assert.match(block, /CHROME_SELECTOR/);
  assert.match(block, /#editorScrollContainer/);
  assert.match(block, /routeWorkspaceZoom/);
  assert.match(block, /setDocumentZoom\(clamped\)/);
  assert.match(block, /setFoliageZoom\(clamped\)/);
  assert.match(block, /clampZoom\(next, 50, 250\)/);
  assert.match(block, /clampZoom\(next, 25, 400\)/);
});

test("a two-finger touch pinch is read in the workspace only", () => {
  const i = HTML.indexOf("paperuss-v59-workspace-only-zoom-engine");
  const block = HTML.slice(i, HTML.indexOf("</script>", i));
  assert.match(block, /addEventListener\("touchstart"/);
  assert.match(block, /touches\.length !== 2/);
  assert.match(block, /pinchDistance\(e\.touches\) \/ pinchState\.startDistance/);
  assert.match(block, /routeWorkspaceZoom\(pinchState\.startZoom \* ratio, pinchState\.isFoliage\)/);
  // Chrome pinches stop the handler and never preventDefault into a zoom.
  assert.match(block, /if \(!isWorkspaceZoomTarget\(e\.target\)\) \{ pinchState = null; return; \}/);
});

test("wheel and Safari gesture pinches on chrome are ignored", () => {
  const i = HTML.indexOf("paperuss-v59-workspace-only-zoom-engine");
  const block = HTML.slice(i, HTML.indexOf("</script>", i));
  assert.match(block, /addEventListener\("wheel"/);
  assert.match(block, /addEventListener\("gesturestart"/);
  assert.match(block, /addEventListener\("gesturechange"/);
  const guards = block.match(/if \(!isWorkspaceZoomTarget\(e\.target\)\) return;/g) || [];
  assert.ok(guards.length >= 3, "wheel, gesturestart and gesturechange must all guard chrome");
});

test("the viewport keeps pinch zoom for the workspace path", () => {
  assert.match(HTML, /name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover, interactive-widget=resizes-content"/);
  assert.doesNotMatch(HTML, /user-scalable\s*=\s*no/i);
  assert.doesNotMatch(HTML, /maximum-scale\s*=\s*1/i);
});
