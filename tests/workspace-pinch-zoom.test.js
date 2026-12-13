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
  assert.match(block, /pinchState\.startZoom \* ratio/);
  assert.match(block, /scheduleWorkspaceZoom\(pinchState\.smoothZoom, pinchState\.isFoliage\)/);
  assert.match(block, /requestAnimationFrame/);
  assert.match(block, /routeWorkspaceZoom\(finalZoom, isFoliage, \{ persist: true \}\)/);
  assert.match(block, /setDocumentZoom\(clamped, \{ persist: false \}\)/);
  // Chrome pinches stop the handler and never preventDefault into a zoom.
  assert.match(block, /if \(!isWorkspaceZoomTarget\(e\.target\)\) \{ pinchState = null; return; \}/);
});

test("a mouse wheel, a trackpad pinch and the zoom keys reach the workspace from anywhere", () => {
  const i = HTML.indexOf("paperuss-v59-workspace-only-zoom-engine");
  const block = HTML.slice(i, HTML.indexOf("</script>", i));
  const wheel = block.slice(block.indexOf('addEventListener("wheel"'), block.indexOf('addEventListener("gesturestart"'));
  const gesture = block.slice(block.indexOf('addEventListener("gesturestart"'), block.indexOf('addEventListener("touchstart"'));
  const keys = block.slice(block.indexOf('addEventListener("keydown"'));
  // The app owns the zoom, so the browser never scales the page itself.
  assert.match(wheel, /preventDefault\(\)/);
  assert.match(wheel, /routeWorkspaceZoom\(currentWorkspaceZoom\(isFoliage\)/);
  assert.doesNotMatch(wheel, /isWorkspaceZoomTarget/);
  assert.match(gesture, /preventDefault\(\)/);
  assert.match(gesture, /routeWorkspaceZoom\(gestureState\.startZoom \* e\.scale/);
  assert.doesNotMatch(gesture, /isWorkspaceZoomTarget/);
  // A caret in a field does not turn the zoom keys off.
  assert.match(keys, /preventDefault\(\)/);
  assert.match(keys, /routeWorkspaceZoom\(next, isFoliage, \{ persist: true \}\)/);
  assert.doesNotMatch(keys, /fontSizeInput/);
  assert.doesNotMatch(keys, /tagName !== "INPUT"/);
});

test("the viewport keeps pinch zoom for the workspace path", () => {
  assert.match(HTML, /name="viewport" content="width=device-width, initial-scale=1\.0, viewport-fit=cover, interactive-widget=resizes-content"/);
  assert.doesNotMatch(HTML, /user-scalable\s*=\s*no/i);
  assert.doesNotMatch(HTML, /maximum-scale\s*=\s*1/i);
});
