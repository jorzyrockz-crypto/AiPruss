const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// P101 - Zen phone and tablet audit fixes.

const ROOT = path.join(__dirname, "..");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "latin1");

function block() {
  const at = CSS.indexOf("/* P101 - ZEN PHONE AND TABLET AUDIT");
  assert.ok(at > 0, "missing the P101 block");
  const end = CSS.indexOf("/* END P101 */", at);
  assert.ok(end > at, "missing the P101 end marker");
  return CSS.slice(at, end);
}

test("P101 wraps the Zen HUD on phones so no control leaves the screen", () => {
  const b = block();
  assert.match(b, /@media \(max-width: 720px\) \{/);
  assert.match(b, /body\.paperuss-zen-mode \.zen-floating-hud,\s*body\.paperuss-zen-mode #zenFloatingHud \{[^}]*left: 8px !important;[^}]*right: 8px !important;[^}]*max-width: none !important;[^}]*height: auto !important;[^}]*flex-wrap: wrap !important;[^}]*justify-content: center !important;/);
  assert.match(b, /\.zen-floating-hud > \* \{\s*flex-shrink: 0 !important;/);
  assert.match(b, /\.zen-floating-hud > \.zen-hud-divider \{\s*display: none !important;/);
  assert.match(b, /\.zen-floating-hud \.zen-hud-title \{\s*max-width: 96px !important;/);
});

test("P101 keeps the Zen Controls subtitle readable in every theme", () => {
  const b = block();
  assert.match(b, /#paperussZenControlsOverlay \.paperuss-page-setup-modal h3 \+ p \{\s*color: var\(--fg-secondary, #475569\) !important;\s*opacity: 1 !important;/);
});

test("P101 raises dashboard icon contrast in light Zen themes", () => {
  const b = block();
  assert.match(b, /#apWorkspaceDashboard\.ap-dashboard :is\(\.ap-dash-action-icon, \.ap-dash-note-icon, \.ap-dash-music-art\) \{\s*color: var\(--accent-emphasis, var\(--dash-accent\)\) !important;/);
});
