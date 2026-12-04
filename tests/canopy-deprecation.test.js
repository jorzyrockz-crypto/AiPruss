const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// Canopy sunset - Phase 1 (soft freeze).
//
// Leaf is the app-wide default representation; Canopy (web) is being slowly
// deprecated. Phase 1 must announce and record WITHOUT changing behavior:
// the web layout keeps working, saved layouts stay untouched, and the footer
// toggle still switches representations. These tests pin the announcement
// surface and, just as importantly, the no-op guarantees.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

function noticeBody() {
  const start = EDITOR.indexOf("function paperussCanopyDeprecationNotice");
  assert.ok(start > 0, "the deprecation notice must exist");
  const end = EDITOR.indexOf("function initEditorLayout", start);
  assert.ok(end > start, "notice must be defined before initEditorLayout");
  return EDITOR.slice(start, end);
}

// ------------------------------------------------------- announcement UI ---
test("the Canopy footer toggle is labeled sunset with a maintenance tooltip", () => {
  assert.match(
    EDITOR,
    /title="Canopy · Living Web Document \(Continuous Canvas\) · Maintenance mode: being phased out, Leaf is the default"/
  );
  assert.match(EDITOR, /aria-label="Canopy · Web Document \(maintenance mode\)"/);
  assert.match(EDITOR, /<span>🌐 Canopy · sunset<\/span>/);
  // the Leaf toggle keeps its active-default markup untouched
  assert.match(EDITOR, /class="layout-toggle-btn active" id="layoutPrintBtn"/);
  assert.doesNotMatch(EDITOR, /class="layout-toggle-btn active" id="layoutWebBtn"/);
});

test("a one-time notice is announced through the shared toast, forced past notifToasts", () => {
  const body = noticeBody();
  // single run per profile, and the flag is only consumed once the toast exists
  assert.match(body, /localStorage\.getItem\(CANOPY_DEPRECATION_NOTICE_KEY\)/);
  assert.match(body, /if \(t\) \{ try \{ localStorage\.setItem\(CANOPY_DEPRECATION_NOTICE_KEY/);
  assert.match(
    body,
    /toast\("Canopy is in maintenance mode and being phased out[^"]*", null, \{ force: true, duration: 9000 \}\)/
  );
  // resilient boot: show now when the toast container exists, retry shortly otherwise
  assert.match(
    body,
    /if \(document\.getElementById\("toast-container"\)\) show\(\);\s*else setTimeout\(show, 1500\);/
  );
});

test("legacy web-layout users are recorded once, per profile", () => {
  assert.match(EDITOR, /CANOPY_DEPRECATION_NOTICE_KEY = "paperuss_canopy_deprecation_notice_v1"/);
  assert.match(EDITOR, /CANOPY_WEB_LEGACY_KEY = "paperuss_canopy_web_legacy_v1"/);
  const body = noticeBody();
  assert.match(body, /appSettings && appSettings\.editorLayout === "web"[\s\S]{0,220}CANOPY_WEB_LEGACY_KEY/);
  // the record write is try/catch-guarded and never throws into boot
  assert.match(body, /try \{ localStorage\.setItem\(CANOPY_WEB_LEGACY_KEY, JSON\.stringify\(\{ at: Date\.now\(\) \}\)\); \} catch \(_\) \{\}/);
});

test("the notice runs at boot from initEditorLayout", () => {
  assert.match(
    EDITOR,
    /setEditorLayout\(initialLayout, false\);\s*paperussCanopyDeprecationNotice\(\);/
  );
});

// ------------------------------------------------- phase-1 no-op guarantee ---
test("phase 1 changes no behavior: web layout still fully works", () => {
  // setEditorLayout / syncEditorLayoutChrome still accept "web" ...
  const guards = EDITOR.match(/if \(mode !== "web" && mode !== "print"\) mode = "print";/g) || [];
  assert.ok(guards.length >= 2, "both layout guards must still allow web");
  // ... the footer representation routing is untouched ...
  assert.match(EDITOR, /const mode = kind === "leaf" \|\| kind === "print" \? "print" : "web";/);
  // ... and the notice itself never mutates settings, leaves, or the layout
  const body = noticeBody();
  assert.doesNotMatch(body, /appSettings\.editorLayout\s*=[^=]/);
  assert.doesNotMatch(body, /setEditorLayout\(/);
  assert.doesNotMatch(body, /preferredView/);
  assert.doesNotMatch(body, /saveSettings\(/);
});
