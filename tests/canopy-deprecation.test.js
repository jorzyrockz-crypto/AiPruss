const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// Canopy sunset - Phases 1-4, plus the publishing-stays guarantee (scan move #4).
//
// Leaf is the app-wide default representation; Canopy (web) is being slowly
// deprecated. Phase 1 announced and recorded WITHOUT changing behavior.
// Phase 2 removes the footer switch itself: the web layout engine and saved
// layouts stay untouched (a legacy "web" profile still renders web and is
// never force-migrated), only the way to choose it is gone. These tests pin
// the announcement surface, the removal, and the reversibility guarantees.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

function noticeBody() {
  const start = EDITOR.indexOf("function paperussCanopyDeprecationNotice");
  assert.ok(start > 0, "the deprecation notice must exist");
  const end = EDITOR.indexOf("function initEditorLayout", start);
  assert.ok(end > start, "notice must be defined before initEditorLayout");
  return EDITOR.slice(start, end);
}

// ------------------------------------------------------- announcement UI ---
test("phase 2 removes the Canopy toggle from the footer entirely", () => {
  assert.ok(!EDITOR.includes('id="layoutWebBtn"'), "the web toggle button is gone");
  assert.ok(!EDITOR.includes("Canopy · sunset"), "its sunset label is gone with it");
  assert.ok(!EDITOR.includes("layoutWebBtn"), "no code may still look the button up");
  // the chrome sync no longer reaches for a web button...
  const chromeAt = EDITOR.indexOf("function syncEditorLayoutChrome");
  assert.ok(chromeAt > 0);
  const chromeBody = EDITOR.slice(chromeAt, EDITOR.indexOf("function ", chromeAt + 10));
  assert.ok(!chromeBody.includes("webBtn"), "syncEditorLayoutChrome must not reference the removed button");
  // ...and the Leaf toggle keeps its active-default markup untouched
  assert.match(EDITOR, /class="layout-toggle-btn active" id="layoutPrintBtn"/);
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

// ------------------------------------------------- phase-2 reversibility ---

test("phase 2 keeps legacy web layouts working and the soak record intact", () => {
  // a saved editorLayout of "web" still renders web: the engine is untouched,
  // only the switch is gone, so a legacy profile is never force-migrated.
  const guards = EDITOR.match(/if \(mode !== "web" && mode !== "print"\) mode = "print";/g) || [];
  assert.ok(guards.length >= 2, "both layout guards must still allow web");
  assert.match(EDITOR, /CANOPY_WEB_LEGACY_KEY = "paperuss_canopy_web_legacy_v1"/);
  const body = noticeBody();
  assert.match(body, /appSettings && appSettings\.editorLayout === "web"[\s\S]{0,220}CANOPY_WEB_LEGACY_KEY/);
});

test("phase 2 leaves the representation routing and the boot notice alone", () => {
  assert.match(EDITOR, /const mode = kind === "leaf" \|\| kind === "print" \? "print" : "web";/);
  assert.match(EDITOR, /setEditorLayout\(initialLayout, false\);\s*paperussCanopyDeprecationNotice\(\);/);
});

// ------------------------------------------------- phase-3 entry-point purge ---

test("phase 3 removes every remaining switch into Canopy", () => {
  // no palette command, no Alt+1 branch, no help row
  assert.ok(!EDITOR.includes("mode_canopy"), "the palette command is gone");
  assert.ok(!EDITOR.includes('openPaperussRepresentation("canopy")'), "no code may still open Canopy");
  // code forms only - a comment may still document the removed binding
  assert.ok(!EDITOR.includes('badge: "Mode (Alt+1)"'), "the Alt+1 badge is gone");
  assert.ok(!EDITOR.includes('row("Canopy Web View"'), "the shortcuts help no longer lists Canopy");
  assert.ok(!/if \(e\.key === "1"\)/.test(EDITOR), "no Alt+1 branch remains");
  // the mode-switch comment now covers 2/3 only (Zen's Alt+4 was retired after
  // this sunset; the canopy pin only ever cared that Alt+1 stayed gone)
  assert.match(EDITOR, /\/\/ Alt \+ 2\/3 mode switching/);
});

test("phase 3 keeps the Canopy engine and content tools intact", () => {
  // legacy "web" layouts still render: engine functions stay defined and used
  assert.match(EDITOR, /function renderCanopyWeb\(/);
  assert.match(EDITOR, /function syncCanopyWorkbench\(/);
  assert.match(EDITOR, /function paperussPreviewCurrentCanopy\(/);
  // the engine's internal web-mode routing is untouched
  assert.match(EDITOR, /const mode = kind === "leaf" \|\| kind === "print" \? "print" : "web";/);
  // Grove/blog publishing works on existing Canopy content, not a switch
  assert.match(EDITOR, /function openCanopyBlogPublisherModal\(/);
});

// ------------------------------------------- publishing stays (scan move #4) ---
// The sunset retires the web-EDIT layout. Publishing is the free/offline
// answer to Obsidian Publish and stays first-class: these pins keep every
// layout-independent publishing entry point from drifting away while the
// web chrome is pruned.

test("the blog publisher answers to the palette, not just to web chrome", () => {
  const cmdAt = EDITOR.indexOf('{ id: "blog_publish"');
  assert.ok(cmdAt > 0, "a palette command exists for publishing");
  const cmdLine = EDITOR.slice(cmdAt, EDITOR.indexOf("\n", cmdAt));
  assert.ok(cmdLine.includes("window.openCanopyBlogPublisherModal?.()"), "it opens the publisher modal through window");
  assert.ok(cmdLine.includes('badge: "Publish"'), "the command carries its own badge");
  assert.ok(cmdLine.includes('icon: "book-open"'), "the command icon matches the modal");
  // the modal itself is still defined and exported
  assert.match(EDITOR, /function openCanopyBlogPublisherModal\(\)/);
  assert.ok(EDITOR.includes("window.openCanopyBlogPublisherModal = openCanopyBlogPublisherModal;"), "the modal stays on window");
});

test("the footer Grove entry points stay boot-injected in every layout", () => {
  // the boot step is unconditional
  assert.match(EDITOR, /v4563BootStep\('initPaperussSites'/);
  const at = EDITOR.indexOf("function paperussSitesEnsureEntryPoint()");
  assert.ok(at > 0, "the footer injector must exist");
  const body = EDITOR.slice(at, EDITOR.indexOf("\n", at));
  for (const id of ["canopyPublishBtn", "canopySitePreviewBtn", "canopySiteStatusBtn", "canopySiteExportBtn"]) {
    assert.ok(body.includes('"' + id + '"'), "footer keeps " + id);
  }
  assert.ok(!body.includes("editorLayout"), "the injector never gates on layout");
  // the legacy web ribbon keeps its own route to the modal, untouched
  assert.ok(EDITOR.includes('pubBlogBtn.onclick = () => window.openCanopyBlogPublisherModal?.();'), "legacy web ribbon still reaches the publisher");
});

test("Grove conversion and the Grove Manager stay reachable outside web chrome", () => {
  assert.ok(EDITOR.includes("function convertNoteToGroveSite(noteId)"), "leaf-menu Grove conversion stays");
  assert.ok(EDITOR.includes('setAttribute("data-leaf-action","grove-site")'), "the leaf menu keeps its Grove action");
  assert.ok(EDITOR.includes('else if(action==="grove-site")convertNoteToGroveSite(noteId);'), "the note menu routes it");
  assert.ok(EDITOR.includes('const secGroveBtn = document.getElementById("secGroveBtn");'), "Doc Hub keeps its Grove button");
});

test("the deprecation notice says publishing stays", () => {
  const body = noticeBody();
  assert.match(body, /Grove publishing and the blog publisher stay fully supported/);
  // the notice still never mutates anything
  assert.doesNotMatch(body, /appSettings\.editorLayout\s*=[^=]/);
  assert.doesNotMatch(body, /setEditorLayout\(/);
});
