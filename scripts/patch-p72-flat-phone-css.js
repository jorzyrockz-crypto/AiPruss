/*
 * P72 - one flat phone block for the sheet, the orb, the dashboard, the
 * dialogs and the floating panels.
 *
 * This replaces the four blocks P68, P69, P70 and P71. The result is the same:
 * one solid fill, one hairline line and no shadow, blur or gradient. The review
 * that produced this block removed what was not needed:
 *   - the doubled id (#id#id) and the five extra emotion selectors of P70,
 *   - the repeated selector lists that P68 and P69 used for the same sheet,
 *   - the class aliases (.notif-panel, .img-sheet, .tbl-sheet, ...) next to ids,
 *   - background-image: none where a background shorthand already resets it.
 * The selectors that remain match the older rules they must outrank, so no
 * selector is more specific than it has to be.
 *
 * Idempotent, latin1, replaces the P68 to P71 region at the end of the file.
 */
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
let css = fs.readFileSync(file, 'latin1');
const MARK = '/* P68 - flat phone chrome:';

const block = [
  '',
  MARK + ' the AI sheet, the orb, the dashboard, the dialogs and the panels.',
  '   Every surface gets one solid fill, one hairline line and no shadow, blur or',
  '   gradient. The line and the card fill mix in --fg, so the edge stays visible in',
  '   the light theme, the dark theme and the Zen themes. */',
  '@media (max-width: 640px) {',
  '  /* 1. The ButterflAI sheet. The tokens sit on the sheet and hand their colour',
  '     down to the cards inside it. */',
  '  body #paperussAiDrawer,',
  '  body #paperussAiDrawer.open,',
  '  body.paperuss-ai-open #paperussAiDrawer.open:not(.expanded) {',
  '    --flat-line: color-mix(in srgb, var(--fg) 26%, transparent);',
  '    --flat-card: color-mix(in srgb, var(--fg) 4%, var(--surface));',
  '    background: var(--surface) !important;',
  '    box-shadow: none !important;',
  '    border: 1px solid var(--flat-line) !important;',
  '    border-bottom: 0 !important;',
  '  }',
  '  body :is(#paperussAiDrawer, .paperuss-ai-open #paperussAiDrawer.open)::before {',
  '    content: none !important;',
  '  }',
  '  body :is(#paperussAiDrawer, .paperuss-ai-open #paperussAiDrawer.open) .paperuss-ai-head {',
  '    background: var(--surface) !important;',
  '    box-shadow: none !important;',
  '    border-bottom: 1px solid var(--flat-line) !important;',
  '  }',
  '  body :is(#paperussAiDrawer, .paperuss-ai-open #paperussAiDrawer.open) :is(.butterflai-header-avatar, .paperuss-ai-empty-mascot, .paperuss-ai-quick-toggle-label) {',
  '    background: var(--subtle) !important;',
  '    box-shadow: none !important;',
  '  }',
  '  body :is(#paperussAiDrawer, .paperuss-ai-open #paperussAiDrawer.open) :is(.paperuss-ai-welcome, .paperuss-ai-composer-card) {',
  '    background: var(--flat-card) !important;',
  '    border: 1px solid var(--flat-line) !important;',
  '    box-shadow: none !important;',
  '  }',
  '  body :is(#paperussAiDrawer, .paperuss-ai-open #paperussAiDrawer.open) .paperuss-ai-starter-chip {',
  '    background: var(--flat-card) !important;',
  '    border: 1px solid var(--flat-line) !important;',
  '  }',
  '  body :is(#paperussAiDrawer, .paperuss-ai-open #paperussAiDrawer.open) .paperuss-ai-context-badge {',
  '    border: 1px solid var(--flat-line) !important;',
  '    background: color-mix(in srgb, var(--accent) 10%, var(--surface)) !important;',
  '    color: var(--fg) !important;',
  '  }',
  '  body :is(#paperussAiDrawer, .paperuss-ai-open #paperussAiDrawer.open) .paperuss-ai-context-badge :is(svg, i) {',
  '    color: var(--accent) !important;',
  '  }',
  '',
  '  /* 2. The floating orb: resting, hovered and in a Zen theme. The two loud',
  '     resting emotions carry their own older rule, so they are named. */',
  '  #paperussButterflaiCompanion:hover .butterflai-flight-body,',
  '  #paperussButterflaiCompanion:not(:hover) .butterflai-flight-body,',
  '  #paperussButterflaiCompanion:not(:hover) .butterflai-flight-body.emotion-peaceful,',
  '  #paperussButterflaiCompanion:not(:hover) .butterflai-flight-body.emotion-twilight,',
  '  body.paperuss-zen-mode #paperussButterflaiCompanion .butterflai-flight-body {',
  '    background: var(--surface) !important;',
  '    border: 1px solid color-mix(in srgb, var(--fg) 26%, transparent) !important;',
  '    box-shadow: none !important;',
  '    backdrop-filter: none !important;',
  '    -webkit-backdrop-filter: none !important;',
  '  }',
  '  #paperussButterflaiCompanion .butterflai-pulse-badge,',
  '  #paperussButterflaiCompanion .butterflai-pulse-badge.hidden {',
  '    background: var(--accent) !important;',
  '    box-shadow: none !important;',
  '  }',
  '  #paperussButterflaiCompanion :is(.butterflai-speech-bubble, #butterflaiNotificationHub, .butterflai-notification-hub) {',
  '    background: var(--surface) !important;',
  '    border: 1px solid color-mix(in srgb, var(--fg) 26%, transparent) !important;',
  '    box-shadow: none !important;',
  '    backdrop-filter: none !important;',
  '    -webkit-backdrop-filter: none !important;',
  '  }',
  '',
  '  /* 3. The dashboard: solid paper, solid hero, no sheen, no lift. */',
  '  #apWorkspaceDashboard .ap-dash-top {',
  '    background: #fafaf6 !important;',
  '    backdrop-filter: none !important;',
  '    -webkit-backdrop-filter: none !important;',
  '  }',
  '  #apWorkspaceDashboard .ap-dash-welcome {',
  '    background: #2f5442 !important;',
  '    box-shadow: none !important;',
  '  }',
  '  #apWorkspaceDashboard .ap-dash-welcome::after { content: none !important; }',
  '  #apWorkspaceDashboard .ap-dash-sprout { text-shadow: none !important; }',
  '  #apWorkspaceDashboard :is(.ap-dash-card, .ap-dash-quick > button, .ap-dash-stats article) {',
  '    background: #fffdf8 !important;',
  '    border: 1px solid rgba(48, 69, 53, 0.18) !important;',
  '    box-shadow: none !important;',
  '  }',
  '  #apWorkspaceDashboard :is(.ap-dash-card, .ap-dash-quick > button):hover {',
  '    transform: none !important;',
  '    box-shadow: none !important;',
  '    border-color: rgba(49, 90, 69, 0.3) !important;',
  '  }',
  '  #apWorkspaceDashboard .ap-dash-music-card {',
  '    backdrop-filter: none !important;',
  '    -webkit-backdrop-filter: none !important;',
  '  }',
  '  #apWorkspaceDashboard .ap-dash-music-art { background: #eef1e7 !important; }',
  '  #apWorkspaceDashboard .ap-dash-play,',
  '  #apWorkspaceDashboard .ap-dash-player-controls .ap-dash-play,',
  '  #apWorkspaceDashboard .ap-dash-brandmark { box-shadow: none !important; }',
  '  #apWorkspaceDashboard :is(.ap-dash-brandmark, .ap-dash-action-icon) { background-image: none !important; }',
  '',
  '  /* 4. The dialogs: no scrim blur, no drop shadow, no gradient. The dialogs',
  '     the app builds in JavaScript carry their shadow inline, so the overlay',
  '     role is targeted as well. */',
  '  .modal-overlay {',
  '    backdrop-filter: none !important;',
  '    -webkit-backdrop-filter: none !important;',
  '  }',
  '  .modal-overlay :is(.modal, [role="dialog"]),',
  '  [id$="Overlay"] [role="dialog"] {',
  '    box-shadow: none !important;',
  '    background-image: none !important;',
  '  }',
  '',
  '  /* 5. The last floating panels: the notification and profile panels, the image',
  '     and table sheets, the table tools and the editor find panel. */',
  '  #notifPanel,',
  '  .profile-panel,',
  '  #imgSheet,',
  '  #tblSheet,',
  '  #tblTools,',
  '  #editorFindPanel {',
  '    background: var(--surface) !important;',
  '    border: 1px solid color-mix(in srgb, var(--fg) 26%, transparent) !important;',
  '    box-shadow: none !important;',
  '    backdrop-filter: none !important;',
  '    -webkit-backdrop-filter: none !important;',
  '  }',
  '}',
  ''
].join('\n');

const start = css.indexOf(MARK);
if (start >= 0) {
  fs.writeFileSync(file, css, 'latin1');
  console.log('P72 already present, nothing to do.');
  process.exit(0);
}

const p68 = css.indexOf('/* P68 - a flat ButterflAI sheet on a phone */');
if (p68 < 0) throw new Error('P68 block not found');
const tail = css.slice(p68);
for (const marker of ['/* P69 -', '/* P70 -', '/* P71 -']) {
  if (!tail.includes(marker)) throw new Error('missing ' + marker);
}
if (tail.split('/* P71 -').length > 2 || !/^\s*$/.test(tail.slice(tail.lastIndexOf('}') + 1).replace(/\/\*[\s\S]*?\*\//g, ''))) {
  throw new Error('unexpected content after the flat phone blocks');
}

css = css.slice(0, p68).replace(/\s*$/, '\n') + block;
fs.writeFileSync(file, css, 'latin1');
console.log('P72 written; P68 to P71 replaced.');
