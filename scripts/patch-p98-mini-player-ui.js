/* P98 - Zen mini player UI refresh.

   Restyles the minimised Zen audio player as a compact white media card:
   accent art tile, clear title, dark circular play/pause with an accent glow,
   ringed expand button and quiet close. The markup gains an art wrapper and a
   controls group; updateUI keeps the title and play/pause icon in sync.

   Idempotent, latin1. Rewrites only its own CSS block and single-line JS
   replacements, preserving line endings. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");

let css = fs.readFileSync(cssFile, "latin1");
let js = fs.readFileSync(jsFile, "latin1");

const MARK = "/* P98 - ZEN MINI PLAYER REFRESH";
const block = `/* P98 - ZEN MINI PLAYER REFRESH
   The minimised Zen audio player reads as one compact media card: a white
   sheet, accent art tile, clear title, dark play/pause circle with a soft
   accent glow, a ringed expand control and a quiet close. */
html[data-theme] body .paperuss-mini-player {
  width: fit-content !important;
  max-width: min(410px, calc(100vw - 24px)) !important;
  height: 60px !important;
  box-sizing: border-box !important;
  padding: 0 10px 0 11px !important;
  gap: 9px !important;
  border-radius: 18px !important;
  border: 1px solid color-mix(in srgb, var(--border, #cbd5e1) 82%, transparent) !important;
  background: var(--surface, #ffffff) !important;
  box-shadow: 0 10px 26px -12px color-mix(in srgb, var(--fg, #0f172a) 24%, transparent), 0 2px 5px color-mix(in srgb, var(--fg, #0f172a) 6%, transparent) !important;
  color: var(--fg, #0f172a) !important;
  font-family: var(--ed-body, Inter, ui-sans-serif, system-ui, sans-serif) !important;
  overflow: hidden !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-art {
  flex: 0 0 auto !important;
  width: 38px !important;
  height: 38px !important;
  display: grid !important;
  place-items: center !important;
  border-radius: 12px !important;
  background: color-mix(in srgb, var(--zen-accent, var(--accent, #be123c)) 13%, var(--surface, #ffffff)) !important;
  color: var(--zen-accent, var(--accent, #be123c)) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-art svg,
html[data-theme] body .paperuss-mini-player .paperuss-mini-art i {
  width: 17px !important;
  height: 17px !important;
  flex: 0 0 auto !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-player-title {
  flex: 0 1 auto !important;
  min-width: 0 !important;
  max-width: clamp(120px, 22vw, 175px) !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  white-space: nowrap !important;
  font-family: inherit !important;
  font-size: 14px !important;
  font-weight: 600 !important;
  line-height: 1.25 !important;
  letter-spacing: -0.005em !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-player-controls {
  flex: 0 0 auto !important;
  display: inline-flex !important;
  align-items: center !important;
  gap: 2px !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn {
  flex: 0 0 auto !important;
  width: 30px !important;
  height: 30px !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border: 1px solid transparent !important;
  border-radius: 50% !important;
  background: transparent !important;
  color: var(--fg, #0f172a) !important;
  box-shadow: none !important;
  transition: background-color .16s cubic-bezier(.22, 1, .36, 1), color .16s cubic-bezier(.22, 1, .36, 1), border-color .16s cubic-bezier(.22, 1, .36, 1), box-shadow .16s cubic-bezier(.22, 1, .36, 1), transform .16s cubic-bezier(.22, 1, .36, 1) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn svg,
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn i {
  width: 15px !important;
  height: 15px !important;
  flex: 0 0 auto !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="prev"],
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="next"] {
  width: 26px !important;
  height: 32px !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="prev"] svg,
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="prev"] i,
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="next"] svg,
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="next"] i {
  width: 12px !important;
  height: 12px !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn:hover {
  background: color-mix(in srgb, var(--fg, #0f172a) 6%, transparent) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="play"] {
  width: 38px !important;
  height: 38px !important;
  margin: 0 2px !important;
  border-color: transparent !important;
  background: var(--fg, #0f172a) !important;
  color: var(--surface, #ffffff) !important;
  box-shadow: 0 10px 20px -5px color-mix(in srgb, var(--zen-accent, var(--accent, #be123c)) 48%, transparent) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="play"] svg,
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="play"] i {
  width: 14px !important;
  height: 14px !important;
  fill: currentColor !important;
  stroke-width: 1.6 !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="play"]:hover {
  background: color-mix(in srgb, var(--fg, #0f172a) 88%, var(--zen-accent, var(--accent, #be123c))) !important;
  color: var(--surface, #ffffff) !important;
  transform: translateY(-1px) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="play"]:active {
  transform: scale(.96) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="expand"] {
  width: 32px !important;
  height: 32px !important;
  border-color: color-mix(in srgb, var(--border, #cbd5e1) 86%, transparent) !important;
  color: var(--fg-secondary, #475569) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="expand"]:hover {
  border-color: var(--zen-accent, var(--accent, #be123c)) !important;
  color: var(--zen-accent, var(--accent, #be123c)) !important;
  background: color-mix(in srgb, var(--zen-accent, var(--accent, #be123c)) 9%, transparent) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="close"] {
  color: var(--fg-muted, #64748b) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="close"]:hover {
  background: color-mix(in srgb, var(--fg, #0f172a) 6%, transparent) !important;
  color: var(--fg, #0f172a) !important;
}
html[data-theme] body .paperuss-mini-player .paperuss-mini-btn:focus-visible {
  outline: none !important;
  border-color: var(--zen-accent, var(--accent, #be123c)) !important;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--zen-accent, var(--accent, #be123c)) 24%, transparent) !important;
}
@media (max-width: 480px) {
  html[data-theme] body .paperuss-mini-player {
    height: 54px !important;
    padding: 0 8px 0 9px !important;
    gap: 7px !important;
    border-radius: 16px !important;
  }
  html[data-theme] body .paperuss-mini-player .paperuss-mini-art {
    width: 34px !important;
    height: 34px !important;
    border-radius: 10px !important;
  }
  html[data-theme] body .paperuss-mini-player .paperuss-mini-art svg,
  html[data-theme] body .paperuss-mini-player .paperuss-mini-art i {
    width: 16px !important;
    height: 16px !important;
  }
  html[data-theme] body .paperuss-mini-player .paperuss-mini-player-title {
    max-width: clamp(90px, 36vw, 150px) !important;
    font-size: 13px !important;
  }
  html[data-theme] body .paperuss-mini-player .paperuss-mini-player-controls {
    gap: 1px !important;
  }
  html[data-theme] body .paperuss-mini-player .paperuss-mini-btn {
    width: 27px !important;
    height: 28px !important;
  }
  html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="prev"],
  html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="next"] {
    width: 22px !important;
    height: 28px !important;
  }
  html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="play"] {
    width: 34px !important;
    height: 34px !important;
    margin: 0 1px !important;
  }
  html[data-theme] body .paperuss-mini-player .paperuss-mini-btn[data-mp="expand"] {
    width: 29px !important;
    height: 29px !important;
  }
  html[data-theme] body .paperuss-mini-player .paperuss-mini-btn svg,
  html[data-theme] body .paperuss-mini-player .paperuss-mini-btn i {
    width: 13px !important;
    height: 13px !important;
  }
}
@media (prefers-reduced-motion: reduce) {
  html[data-theme] body .paperuss-mini-player,
  html[data-theme] body .paperuss-mini-player * {
    transition: none !important;
    animation: none !important;
  }
}`;

const prev = css.indexOf(MARK);
if (prev >= 0) {
  const next = css.indexOf("\n/* ", prev + MARK.length);
  const before = css.slice(0, prev).replace(/\s*$/, "");
  const after = next >= 0 ? css.slice(next).replace(/^\s+/, "").replace(/\s*$/, "\n") : "\n";
  css = before + "\n\n" + block + "\n\n" + after;
} else {
  css = css.replace(/\s*$/, "\n\n") + block + "\n";
}
fs.writeFileSync(cssFile, css, "latin1");

const jsEdits = [
  [
    '\'<i data-lucide="music" style="width:13px;height:13px;color:var(--zen-accent,var(--accent,#517153));flex-shrink:0;"></i>\' +',
    '\'<span class="paperuss-mini-art" aria-hidden="true"><i data-lucide="music"></i></span>\' +'
  ],
  [
    '\'<button type="button" class="paperuss-mini-btn" data-mp="prev" title="Previous"><i data-lucide="skip-back"></i></button>\' +',
    '\'<span class="paperuss-mini-player-controls" role="group" aria-label="Audio player controls"><button type="button" class="paperuss-mini-btn" data-mp="prev" aria-label="Previous" title="Previous"><i data-lucide="skip-back"></i></button>\' +'
  ],
  [
    '\'<button type="button" class="paperuss-mini-btn" data-mp="play" title="Play / Pause"><i data-lucide="play"></i></button>\' +',
    '\'<button type="button" class="paperuss-mini-btn" data-mp="play" aria-label="Play / Pause" title="Play / Pause"><i data-lucide="play"></i></button>\' +'
  ],
  [
    '\'<button type="button" class="paperuss-mini-btn" data-mp="next" title="Next"><i data-lucide="skip-forward"></i></button>\' +',
    '\'<button type="button" class="paperuss-mini-btn" data-mp="next" aria-label="Next" title="Next"><i data-lucide="skip-forward"></i></button>\' +'
  ],
  [
    '\'<button type="button" class="paperuss-mini-btn" data-mp="expand" title="Expand Player"><i data-lucide="maximize-2"></i></button>\' +',
    '\'<button type="button" class="paperuss-mini-btn" data-mp="expand" aria-label="Expand player" title="Expand player"><i data-lucide="maximize-2"></i></button>\' +'
  ],
  [
    '\'<button type="button" class="paperuss-mini-btn" data-mp="close" title="Close"><i data-lucide="x"></i></button>\';',
    '\'<button type="button" class="paperuss-mini-btn" data-mp="close" aria-label="Close" title="Close"><i data-lucide="x"></i></button></span>\';'
  ],
  [
    '              mp.classList.add("show");',
    '              mp.classList.add("show"); window.paperussZenPlaylist?.updateUI?.();'
  ],
  [
    '      this.applyStationAccent();',
    '      const miniPlayer = document.getElementById("paperussMiniPlayer"); if (miniPlayer) { const miniTitle = miniPlayer.querySelector("#paperussMiniPlayerTitle"); if (miniTitle && this.currentTrack) miniTitle.textContent = this.currentTrack.title; const miniPlay = miniPlayer.querySelector(\'[data-mp="play"]\'); if (miniPlay) { const miniIcon = this.isPlaying ? "pause" : "play"; const miniCur = miniPlay.querySelector("i, svg"); if (!miniCur || miniCur.getAttribute("data-lucide") !== miniIcon) miniPlay.innerHTML = \'<i data-lucide="\' + miniIcon + \'"></i>\'; const miniLabel = this.isPlaying ? "Pause" : "Play"; miniPlay.setAttribute("aria-label", miniLabel); miniPlay.title = miniLabel; miniPlay.classList.toggle("is-playing", !!this.isPlaying); } } this.applyStationAccent();'
  ]
];

for (const [oldText, newText] of jsEdits) {
  if (js.includes(newText)) continue;
  const hits = js.split(oldText).length - 1;
  if (hits !== 1) {
    throw new Error(`P98 expected one JS anchor, found ${hits}: ${oldText.slice(0, 70)}`);
  }
  js = js.replace(oldText, newText);
}
fs.writeFileSync(jsFile, js, "latin1");
console.log("P98 applied: Zen mini player UI refresh");
