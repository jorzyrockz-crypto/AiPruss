const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// Leaf (print/paper) is the app-wide default entry for text. Canopy (web)
// remains an explicit alternative. These tests pin every default that decides
// which representation text enters as, plus the one-time migration that flips
// persisted Canopy defaults for libraries created before the switch.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

// ------------------------------------------------------------- defaults ---
test("the global editor layout defaults to Leaf (print), not Canopy (web)", () => {
  assert.match(EDITOR, /editorLayout: "print",/);
  assert.doesNotMatch(EDITOR, /editorLayout: "web",/);
});

test("getEditorLayout and initEditorLayout fall back to print", () => {
  assert.match(EDITOR, /function getEditorLayout\(\) \{\s*return appSettings\.editorLayout \|\| "print";/);
  assert.match(EDITOR, /const initialLayout = appSettings\.editorLayout \|\| "print";/);
});

test("an unknown or invalid layout mode resolves to print", () => {
  const guards = EDITOR.match(/if \(mode !== "web" && mode !== "print"\) mode = "print";/g) || [];
  // setEditorLayout and syncEditorLayoutChrome both guard; both must agree.
  assert.ok(guards.length >= 2, "expected both layout guards to default to print");
  assert.doesNotMatch(EDITOR, /if \(mode !== "web" && mode !== "print"\) mode = "web";/);
});

test("notes and leaves without an explicit view default to Leaf", () => {
  assert.match(EDITOR, /function normalizeLeafDefaultView\(value\)\{return \["web","print"\]\.includes\(value\)\?value:"print"\}/);
  assert.match(EDITOR, /function ensureNoteLeafDefaultView\(note\)\{if\(!note\)return "print";/);
});

test("text-leaf creation helpers fall back to Leaf", () => {
  // starterLeaf: onboarding callers pass explicit views; the fallback is Leaf.
  assert.match(EDITOR, /preferredView: options\.preferredView \|\| "print",/);
  // compose/import + Leaves Architect defensive fallbacks
  assert.match(EDITOR, /ensureNoteLeafDefaultView\(note\) : "print"\);/);
  assert.match(EDITOR, /\? ensureNoteLeafDefaultView\(currentActiveNote\) \r?\r?\n\s*: "print";/);
});

test("Foliage slides keep their own web view - they are not text Leaves", () => {
  // createFoliage and the Foliage bundle builder still hardcode "web".
  assert.match(EDITOR, /function createFoliage\(noteId,title=""\)\{[\s\S]{0,900}?preferredView:"web"/);
  assert.match(EDITOR, /leafType: "slides"[\s\S]{0,600}?preferredView: "web",/);
});

// ----------------------------------------------------------- shell chrome ---
test("the shell template starts in Leaf view", () => {
  assert.match(EDITOR, /<section class="editor layout-print" id="editor">/);
  assert.match(EDITOR, /class="layout-toggle-btn active" id="layoutPrintBtn"/);
  assert.doesNotMatch(EDITOR, /class="layout-toggle-btn active" id="layoutWebBtn"/);
});

// -------------------------------------------------------------- migration ---
test("persisted Canopy defaults are flipped exactly once, per profile", () => {
  const start = EDITOR.indexOf("function migrateLeafDefaultViewsOnce()");
  assert.ok(start > 0, "the one-time migration must exist");
  const end = EDITOR.indexOf("function v4563NormalizeNoteForBoot", start);
  const body = EDITOR.slice(start, end);
  // Gate on a persisted flag so the flip never repeats after the first run.
  assert.match(body, /localStorage\.getItem\(LEAF_DEFAULT_MIGRATION_KEY\)/);
  assert.match(body, /if \(alreadyDone\) return;/);
  assert.match(body, /localStorage\.setItem\(LEAF_DEFAULT_MIGRATION_KEY,/);
  // Flips the three persisted places a text view is remembered.
  assert.match(body, /note\.leafDefaultView === "web".*leafDefaultView = "print"/);
  assert.match(body, /leaf\.preferredView === "web".*preferredView = "print"/);
  assert.match(body, /appSettings\.editorLayout = "print";/);
  // Persists settings and (when notes changed) the library.
  assert.match(body, /saveSettings\(\)/);
  assert.match(body, /if \(leafDefaultMigrationPending\) \{ try \{ save\(\); } catch \(_\) \{\} \}/);
});

test("the migration never touches slides, PDF forms, or explicit Canopy locks", () => {
  const start = EDITOR.indexOf("function migrateLeafDefaultViewsOnce()");
  const end = EDITOR.indexOf("function v4563NormalizeNoteForBoot", start);
  const body = EDITOR.slice(start, end);
  assert.match(body, /leaf\.leafType && leaf\.leafType !== "richtext"\) continue;/,
    "Foliage slides and PDF-form leaves own their view");
  assert.match(body, /leaf\.leafViewLocked === true \|\| leaf\.viewLockMode === "canopy"\) continue;/,
    "a leaf explicitly locked to Canopy stays Canopy");
  assert.match(body, /note\.noteViewLocked && note\.noteViewLockMode === "canopy"/,
    "a note explicitly locked to Canopy keeps its web default for new leaves");
});

test("the migration runs at boot after settings load and before the first note opens", () => {
  const loadIdx = EDITOR.indexOf("v4563BootStep('loadSettings'");
  const migIdx = EDITOR.indexOf("v4563BootStep('migrateLeafDefaultViews'");
  const noteIdx = EDITOR.indexOf("v4563BootStep('selectHealthyStartupNote'");
  assert.ok(loadIdx > 0 && migIdx > loadIdx && noteIdx > migIdx,
    "order must be: loadSettings -> migrateLeafDefaultViews -> first note opened");
  assert.match(EDITOR, /migrateLeafDefaultViewsOnce\(\),\{optional:true\}/);
});

// ---------------------------------------------------------- unchanged UX ---
test("the footer representation toggle still maps Leaf kinds to print", () => {
  assert.match(EDITOR, /const mode = kind === "leaf" \|\| kind === "print" \? "print" : "web";/);
});

test("per-note 'New Leaves Open In' and the leaf view toggle still exist", () => {
  assert.match(EDITOR, /function openLeafDefaultViewDialog\(noteId\)/);
  assert.match(EDITOR, /New Leaves Open In/);
  // setEditorLayout keeps writing the active leaf's preferred view.
  assert.match(EDITOR, /appSettings\.editorLayout = mode;[\s\S]{0,200}?activeLeaf\.preferredView=mode/);
});