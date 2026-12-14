const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// The app ships as a browser bundle with no importable editor module, so the
// phone view contract is asserted on the source it runs plus the CSS cascade.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "utf8");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");

function fnSource(name) {
  const start = BUNDLE.indexOf("  function " + name + "(");
  assert.ok(start >= 0, "missing " + name);
  const next = BUNDLE.indexOf("\n  function ", start + 1);
  return BUNDLE.slice(start, next > 0 ? next : start + 4000);
}

test("the phone view defaults to the reflowed Mobile View", () => {
  assert.match(BUNDLE, /PAPERUSS_PHONE_VIEW_KEY = "paperuss_phone_editor_view_v1"/);
  const fn = fnSource("getPhoneEditorView");
  assert.match(fn, /getItem\(PAPERUSS_PHONE_VIEW_KEY\)/);
  assert.match(fn, /=== "sheet" \? "sheet" : "mobile"/);
});

test("Mobile View is phone-only and never covers Foliage or Herbarium", () => {
  const fn = fnSource("isPhoneMobileEditorActive");
  assert.match(fn, /window\.innerWidth > 640/);
  assert.match(fn, /getPhoneEditorView\(\) !== "mobile"/);
  assert.match(fn, /isFoliageLeaf\(leaf\)/);
  assert.match(fn, /isPdfSmartLeaf\(leaf\)/);
});

test("pagination follows the stored layout, not the phone surface", () => {
  const fn = fnSource("isPaginatedPrintActive");
  assert.match(fn, /getEditorLayout\(\) === "print"/);
  assert.match(fn, /!isPhoneMobileEditorActive\(\)/);
});

test("the phone view never changes the Leaf Print preference", () => {
  const fn = fnSource("setPhoneEditorView");
  assert.match(fn, /localStorage\.setItem\(PAPERUSS_PHONE_VIEW_KEY, next\)/);
  assert.doesNotMatch(fn, /appSettings\.editorLayout\s*=/);
  assert.doesNotMatch(fn, /preferredView\s*=/);
  assert.doesNotMatch(fn, /setEditorLayout\(/);
});

test("the editing surface routes through isPaginatedPrintActive", () => {
  for (const name of ["handleBodyInput", "activeFormattingRoot", "getSelectedBlocks", "applyCommand", "syncEditedProjection", "editorProjectionRoots", "rememberToolbarSelection", "insertHTMLAtCaret", "insertPageBreak", "getCaretState"]) {
    const fn = fnSource(name);
    assert.match(fn, /isPaginatedPrintActive\(\)/, name + " must ask the phone-aware surface question");
  }
});

test("Mobile View clears the page slots and hydrates #noteBody", () => {
  const pages = fnSource("renderDiscretePageContainers");
  assert.match(pages, /isPhoneMobileEditorActive\(\) && !isRenderingPageComposition/);
  assert.match(pages, /phoneContainer\.innerHTML = ""/);
  const render = fnSource("renderEditor");
  assert.match(render, /getEditorLayout\(\) !== "print" \|\| isPhoneMobileEditorActive\(\)/);
});

test("the zoom engine leaves a phone page at 100%", () => {
  const fn = fnSource("applyDocumentZoom");
  assert.match(fn, /if \(isPhoneMobileEditorActive\(\)\) \{/);
  assert.match(fn, /setProperty\("--document-zoom", "1"\)/);
});

test("the document sheet switches view instead of toggling print only", () => {
  assert.match(BUNDLE, /\["Mobile View", "smartphone", "phone-view:mobile"\]/);
  assert.match(BUNDLE, /\["Page Sheet \(A4\)", "file-text", "phone-view:sheet"\]/);
  assert.match(BUNDLE, /\["Slides \(Foliage\)", "presentation", "#layoutFoliageBtn"\]/);
  assert.match(BUNDLE, /if \(selector\.indexOf\("phone-view:"\) === 0\)/);
  assert.match(BUNDLE, /\["Switch leaf", "files", "#footerLeafBtn"\]/);
});

test("a phone note tap opens the editor instead of a hidden tree", () => {
  const helper = fnSource("paperussPhoneOpenFromList");
  assert.match(helper, /window\.innerWidth<=640/);
  assert.match(helper, /_paperussPhoneView\.resync/);
  assert.match(helper, /_showMobileEditor/);
  const note = fnSource("activateNotePreview2Note");
  assert.match(note, /if\(alreadyActive\)\{if\(paperussPhoneOpenFromList\(\)\)return;/);
  const leaf = fnSource("activateNotePreview2LeafRow");
  assert.match(leaf, /if\(paperussPhoneOpenFromList\(\)\)return;/);
});

test("every editor entry point syncs the phone surface", () => {
  const fn = fnSource("showMobileEditor");
  assert.match(fn, /_paperussPhoneView\.resync/);
  const back = fnSource("showMobileList");
  assert.match(back, /note-card\.active/);
});

test("the phone list keeps New Note and the drawer reachable", () => {
  assert.match(BUNDLE, /closest\("#mobileFab"\)/);
  assert.match(BUNDLE, /getElementById\("newNoteBtn"\)/);
  // No extra Home view: the notes list is the home and the drawer is the rest.
  assert.doesNotMatch(BUNDLE, /phoneHomeBtn/);
  assert.doesNotMatch(CSS, /phone-home-btn/);
  // The drawer must sit above the fixed note list, not behind it.
  assert.match(CSS, /#sidebar\.open\{z-index:70!important/);
  assert.match(CSS, /#sidebarBackdrop\.active\{z-index:65!important\}/);
});

test("the phone strip opens the existing All Notes panel as a bottom sheet", () => {
  assert.match(BUNDLE, /phoneAllNotesScrim/);
  assert.match(BUNDLE, /footerAllNotesBtn/);
  assert.match(CSS, /#editor \.editor-footer #footerAllNotesBtn\{[\s\S]*?display:inline-flex!important/);
  assert.match(CSS, /\.all-notes-popover\{[\s\S]*?bottom:calc\(8px \+ env\(safe-area-inset-bottom,0px\)\)!important/);
  assert.match(CSS, /\.all-notes-popover\{[\s\S]*?max-height:76dvh!important/);
  assert.match(CSS, /\.all-notes-popover-item\{[\s\S]*?min-height:44px!important/);
  assert.match(CSS, /body:has\(#allNotesPopover\.show\) \.phone-all-notes-scrim\{display:block\}/);
  // A phone keeps the keyboard down so the note list stays visible.
  assert.match(BUNDLE, /if \(window\.innerWidth > 640\) document\.getElementById\("allNotesPopoverSearch"\)\?\.focus\(\)/);
});

test("the phone back control returns to the note list", () => {
  assert.match(BUNDLE, /P52e - Back returns to the note list/);
  assert.match(BUNDLE, /showMobileList\(\);\s*var home = window\._paperussWorkspaceDashboard;/);
  assert.match(BUNDLE, /if \(home && typeof home\.close === "function"\) home\.close\(\);/);
});

test("the AI meter is a phone sheet that yields to other surfaces", () => {
  const close = fnSource("closeAiMeter");
  assert.match(close, /paperussAiMeterOverlay/);
  assert.match(close, /root\.replaceChildren\(\)/);
  assert.match(BUNDLE, /AI_METER_CLOSERS = "#menuToggle, \[data-phone-tab\]/);
  assert.match(CSS, /#paperussAiMeterOverlay \.paperuss-ai-meter-modal\{[\s\S]*?max-height:88dvh!important/);
  assert.match(CSS, /#paperussAiMeterOverlay \.paperuss-ai-meter-modal\{[\s\S]*?border-radius:22px 22px 0 0!important/);
  assert.match(CSS, /#paperussAiMeterOverlay \.ai-meter-actions\{[\s\S]*?grid-template-columns:1fr 1fr!important/);
  assert.match(CSS, /#paperussAiMeterOverlay \.ai-meter-tab\{[\s\S]*?height:34px!important/);
});

test("the status strip carries the view switch", () => {
  assert.match(BUNDLE, /phoneViewSwitchBtn/);
  assert.match(CSS, /#editorFooter #phoneViewSwitchBtn/);
  // A4-only controls stand down while the flow canvas is the surface.
  assert.match(CSS, /#editor\.phone-flow-view #editorFooter #printScaleBtn/);
});

test("the mobile canvas is full width with readable type", () => {
  assert.match(CSS, /#editor\.phone-flow-view #pagesContainer\{display:none!important\}/);
  assert.match(CSS, /#editor\.phone-flow-view #noteBody\{[\s\S]*?font-size:16\.5px!important/);
  assert.match(CSS, /#editor\.phone-flow-view #noteBody\{[\s\S]*?width:100%!important/);
  assert.match(CSS, /#editor\.phone-flow-view #noteBody table\{[\s\S]*?overflow-x:auto!important/);
});

test("the keyboard docking hides the strip and the companion", () => {
  assert.match(CSS, /body\.virtual-keyboard-open #editor #editorFooter\{display:none!important\}/);
  assert.match(CSS, /body\.virtual-keyboard-open \.mobile-keyboard-accessory-bar\{display:none!important\}/);
  assert.match(CSS, /body\.virtual-keyboard-open #paperussButterflaiCompanion\{display:none!important\}/);
});

test("desktop keeps its own surfaces", () => {
  assert.match(CSS, /@media \(min-width:641px\)\{[\s\S]*?#phoneViewSwitchBtn\{display:none!important\}/);
  assert.match(CSS, /@media \(min-width:641px\)\{[\s\S]*?#phoneUndoBtn,#phoneRedoBtn,#phoneKbDoneBtn\{display:none!important\}/);
});
