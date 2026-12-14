/*
 * P80 - Sakura and Cyberpunk get a light counterpart.
 *
 * Every workspace / Zen theme has two palettes. Redwood, Hearth, Abyss and
 * Obsidian have a light block (the "Light Mode Counterparts" section) and a
 * dark one. Sakura and Cyberpunk only ever had the dark one, so in the light
 * theme they kept dark colour variables on a light chrome: the Cyberpunk
 * workspace painted a white header with #e2e8f0 text (about 1.1:1) and gave the
 * page none of its own tint, and Sakura stayed the default green.
 *
 * The fix adds the missing light palettes, then points the chrome, the editor,
 * the print sheet, the Zen controls and the Zen paper at those variables. In
 * the light theme a Cyberpunk page is a daylight neon page, not a black one.
 *
 * Idempotent, latin1. Appends one block at the end of paperuss-docs.css.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P80 - Sakura and Cyberpunk get a light counterpart. */';

// The light guard, then a parent that carries either theme. The workspace theme
// sits on <html> in one code path and on <body> in the other, and the Zen theme
// sits on <body>, so all three are named.
const LIGHT_SAKURA = [
  ':root:not([data-theme="dark"])[data-workspace-theme="sakura"]',
  'html:not([data-theme="dark"]) body[data-workspace-theme="sakura"]',
  'html:not([data-theme="dark"]) body[data-zen-theme="sakura"]'
].join(',\n');

const LIGHT_CYBER = [
  ':root:not([data-theme="dark"])[data-workspace-theme="cyberpunk"]',
  'html:not([data-theme="dark"]) body[data-workspace-theme="cyberpunk"]',
  'html:not([data-theme="dark"]) body[data-zen-theme="cyberpunk"]'
].join(',\n');

const PARENT = [
  ':root:not([data-theme="dark"]):is([data-workspace-theme="sakura"], [data-workspace-theme="cyberpunk"])',
  'html:not([data-theme="dark"]) body:is([data-workspace-theme="sakura"], [data-workspace-theme="cyberpunk"], [data-zen-theme="sakura"], [data-zen-theme="cyberpunk"])'
].join(',\n');

const chrome = (parts) => PARENT.split(',\n').map((p) => p + ' ' + parts).join(',\n');

const block = [
  MARK,
  '/* Sakura Dawn, light. */',
  LIGHT_SAKURA + ' {',
  '  --bg: #fdf4f5 !important;',
  '  --canvas: #fdf4f5 !important;',
  '  --surface: #ffffff !important;',
  '  --card: #fffafb !important;',
  '  --overlay: #fffafb !important;',
  '  --header-bg: #fbeef1 !important;',
  '  --sidebar-bg: #fceff2 !important;',
  '  --fg: #2b1b22 !important;',
  '  --fg-muted: #7a5560 !important;',
  '  --border: rgba(225, 29, 72, 0.18) !important;',
  '  --border-muted: rgba(225, 29, 72, 0.11) !important;',
  '  --subtle: rgba(225, 29, 72, 0.06) !important;',
  '  --hover: rgba(225, 29, 72, 0.1) !important;',
  '  --accent: #be123c !important;',
  '  /* The Zen paper and desk read these, so the light palette must set them',
  '     too. The dark values come from the theme blocks above. */',
  '  --zen-paper: #fdf4f5 !important;',
  '  --zen-desk: #fbeef1 !important;',
  '  --zen-fg: #2b1b22 !important;',
  '  --zen-h: #9f1239 !important;',
  '  --zen-accent: #be123c !important;',
  '  --zen-hud-bg: #fbeef1 !important;',
  '  --zen-hud-fg: #2b1b22 !important;',
  '  --zen-hud-border: rgba(225, 29, 72, 0.22) !important;',
  '}',
  '/* Neo-Tokyo Cyberpunk, light. */',
  LIGHT_CYBER + ' {',
  '  --bg: #f1f7fb !important;',
  '  --canvas: #f1f7fb !important;',
  '  --surface: #ffffff !important;',
  '  --card: #ffffff !important;',
  '  --overlay: #ffffff !important;',
  '  --header-bg: #e6f1f9 !important;',
  '  --sidebar-bg: #ebf5fa !important;',
  '  --fg: #0d1b2a !important;',
  '  --fg-muted: #3f5a73 !important;',
  '  --border: rgba(14, 116, 144, 0.22) !important;',
  '  --border-muted: rgba(14, 116, 144, 0.13) !important;',
  '  --subtle: rgba(6, 182, 212, 0.07) !important;',
  '  --hover: rgba(6, 182, 212, 0.12) !important;',
  '  --accent: #0e7490 !important;',
  '  --zen-paper: #f1f7fb !important;',
  '  --zen-desk: #eaf3fa !important;',
  '  --zen-fg: #0d1b2a !important;',
  '  --zen-h: #0e7490 !important;',
  '  --zen-accent: #0891b2 !important;',
  '  --zen-hud-bg: #e6f1f9 !important;',
  '  --zen-hud-fg: #0d1b2a !important;',
  '  --zen-hud-border: rgba(14, 116, 144, 0.28) !important;',
  '}',
  chrome(':is(#appHeader, #sidebar, #formatBar, #editorFooter)') + ' {',
  '  background: var(--header-bg) !important;',
  '  color: var(--fg) !important;',
  '  border-color: var(--border) !important;',
  '}',
  chrome(':is(#editor, #editorScrollContainer, .editor-scroll, #deskBackdropArea, #pagesContainer)') + ' {',
  '  background: var(--bg) !important;',
  '  color: var(--fg) !important;',
  '}',
  chrome('.paperuss-print-sheet') + ' {',
  '  background: var(--surface) !important;',
  '  color: var(--fg) !important;',
  '  border-color: var(--border) !important;',
  '}',
  chrome('.paperuss-print-sheet :is(h1, h2, h3, h4, p, li, span, strong, em)') + ' {',
  '  color: inherit !important;',
  '}',
  chrome(':is(#appHeader, #formatBar, #editorFooter, #paperussZenControlsOverlay) :is(h3, p, div, span, button:not(.btn-primary), svg, input)') + ' {',
  '  color: var(--fg) !important;',
  '}',
  chrome('#paperussZenControlsOverlay [data-zen-theme-pick].btn-primary') + ' {',
  '  color: var(--accent) !important;',
  '}',
  '',
  '/* Cyberpunk keeps its dark paper in the dark theme. In the light theme the',
  '   Zen paper turns into a daylight page, so the whole Zen screen is light. */',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"],',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] .editor-scroll-container,',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] .desk-backdrop-area,',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] #deskBackdropArea,',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] #noteBody,',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] .note-editor {',
  '  background: #f1f7fb !important;',
  '  color: #0d1b2a !important;',
  '}',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] #noteBody,',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] .note-editor {',
  '  caret-color: #0891b2 !important;',
  '}',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] #noteBody :is(h1, h2, h3) {',
  '  color: #0e7490 !important;',
  '  text-shadow: none !important;',
  '}',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] #noteBody blockquote {',
  '  border-left-color: #db2777 !important;',
  '  background: #fdf2f8 !important;',
  '  color: #9d174d !important;',
  '}',
  'html:not([data-theme="dark"]) body.paperuss-zen-mode[data-zen-theme="cyberpunk"] #noteBody code {',
  '  background: #e0f2fe !important;',
  '  color: #0369a1 !important;',
  '}',
  ''
].join('\n');

const at = css.indexOf(MARK);
if (at >= 0) {
  css = css.slice(0, at).replace(/\s*$/, '\n') + block;
  fs.writeFileSync(file, css, 'latin1');
  console.log('P80 rewritten.');
  process.exit(0);
}

css = css.replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log('P80 patched.');
