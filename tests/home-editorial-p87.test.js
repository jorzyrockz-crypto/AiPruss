const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P87 - the Home reads like an editorial desk: no ALL CAPS eyebrows, no
// badge chip, a serif greeting on the paper, a connected quick-action strip
// and flat hairline sections in the workspace theme colours.

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "latin1");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

test("P87 the Home markup drops the eyebrows, the badge chip and the long tagline", () => {
  assert.ok(BUNDLE.includes("P87 - Home editorial"));
  assert.doesNotMatch(BUNDLE, /class="ap-dash-eyebrow"/);
  assert.doesNotMatch(BUNDLE, /class="ap-dash-patch-badge"/);
  assert.match(BUNDLE, /<small>Notes, papers, pages<\/small>/);
  assert.match(BUNDLE, /Your notes and papers stay on this device\./);
  assert.doesNotMatch(BUNDLE, /A pen, a page, and a calm place to think\./);
  // The sections still start with their real headings.
  assert.match(BUNDLE, /<h2>Recent notes<\/h2>/);
  assert.match(BUNDLE, /<h2>What AiPruss can do<\/h2>/);
  assert.match(BUNDLE, /<h2>Keep AiPruss up to date<\/h2>/);
});

test("P87 the Home CSS uses the workspace tokens and hides the welcome card", () => {
  const at = CSS.indexOf("/* P87 - HOME EDITORIAL DESK");
  assert.ok(at > 0, "missing the P87 block");
  const block = CSS.slice(at);
  assert.match(block, /--dash-paper: var\(--canvas, #f3f1ea\) !important/);
  assert.match(block, /--dash-ink: var\(--fg, #17231b\) !important/);
  assert.match(block, /--dash-accent: var\(--accent, #2d6a4f\) !important/);
  assert.match(block, /\.ap-dash-welcome \{[\s\S]*?background: transparent !important; background-image: none !important;/);
  assert.match(block, /\.ap-dash-welcome-art \{ display: none !important; \}/);
  assert.match(block, /\.ap-dash-welcome h1 \{[\s\S]*?font-family: Georgia,[\s\S]*?font-size: clamp\(44px, 6\.6vw, 80px\) !important;/);
});

test("P87 the quick actions are one strip and the sections are flat", () => {
  const at = CSS.indexOf("/* P87 - HOME EDITORIAL DESK");
  const block = CSS.slice(at);
  assert.match(block, /\.ap-dash-quick \{[\s\S]*?grid-template-columns: repeat\(4, minmax\(0, 1fr\)\) !important;/);
  assert.match(block, /\.ap-dash-quick > button \{[\s\S]*?border-left: 1px solid var\(--dash-line\) !important;/);
  assert.match(block, /\.ap-dash-card \{[\s\S]*?background: transparent !important; border: 0 !important; border-top: 1px solid var\(--dash-line\) !important;/);
  assert.match(block, /\.ap-dash-grid \{[\s\S]*?grid-template-columns: minmax\(0, 1\.2fr\) minmax\(0, \.85fr\) !important;/);
  assert.match(block, /\.ap-dash-update-card h2 \{[\s\S]*?font-family: Georgia/);
});

test("P87 body text stays at 15 px and 13 px, with named transitions and reduced motion", () => {
  const at = CSS.indexOf("/* P87 - HOME EDITORIAL DESK");
  const block = CSS.slice(at);
  assert.match(block, /\.ap-dash-recent strong \{ font-size: 15px !important;/);
  assert.match(block, /\.ap-dash-recent small \{[\s\S]*?font-size: 13px !important;/);
  assert.match(block, /\.ap-dash-quick small \{[\s\S]*?font-size: 13px !important;/);
  assert.match(block, /\.ap-dash-footer \{[\s\S]*?font-size: 13px !important;/);
  assert.match(block, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?animation: none !important;[\s\S]*?transition: none !important;/);
  assert.doesNotMatch(block, /transition:\s*all/);
  assert.doesNotMatch(block, /transition-property:\s*all/);
  // Every rule that paints the Home is scoped to the Home.
  const rules = block.split("}").filter((r) => /\{/.test(r));
  for (const rule of rules) {
    if (!rule.includes("ap-dash") && !rule.includes("ap-dashboard")) continue;
    assert.match(rule, /apWorkspaceDashboard|ap-dash/, "unscoped Home rule: " + rule.slice(0, 80));
  }
});
