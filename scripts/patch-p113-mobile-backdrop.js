/* P113 - living backdrop on the mobile editor.

   The phone editor is a fixed full-screen sheet with opaque surfaces, so the
   living canvas behind it was never seen. This patch:
   1. On phone widths (<= 640px) clears the editor desk and the Mobile View
      text surface so the canvas shows behind the page. A4 page cards stay
      opaque and above the canvas. The canvas shows only in the open phone
      editor and follows the visible viewport height.
   2. Sizes the canvas from visualViewport height and resizes when the phone
      URL bar or keyboard changes the visible area.
   3. Treats phone widths as low power, pauses frames while the virtual keyboard
      is open, and counts touch drags as busy time like scroll.
   4. Resumes the backdrop right after phone editor and phone view switches.

   Idempotent, latin1. Keeps the existing line endings. */
const fs = require("fs");
const path = require("path");

const cssFile = path.join(__dirname, "..", "assets", "paperuss-docs.css");
const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");

const START = "/* P113 - LIVING BACKDROP ON THE MOBILE EDITOR";
const END = "/* END P113 */";

const block = `${START}
   The phone editor is a fixed full-screen sheet with opaque surfaces, so the
   living canvas behind it was never seen. On phone widths the editor desk goes
   clear, the Mobile View text surface goes clear, and the A4 page cards stay
   opaque. The canvas follows the visible viewport height. */
@media (max-width: 640px) {
  /* 1. Show the canvas only inside the open phone editor. */
  #editor #zenLivingCanvas {
    top: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    height: 100dvh !important;
    opacity: .7 !important;
  }
  html body #editor:not(.mobile-show) #zenLivingCanvas,
  html body #editor.mobile-show:is(.foliage-mode, .pdf-smart-mode) #zenLivingCanvas,
  html body #editor.mobile-show[data-canopy-web-mode="web"] #zenLivingCanvas {
    display: none !important;
  }
  /* 2. Clear the phone editor desk so the backdrop shows behind the page. */
  html body #editor.mobile-show,
  html body.paperuss-zen-mode[data-zen-theme] #editor.mobile-show,
  html[data-workspace-canvas-theme] body #editor.mobile-show,
  html[data-workspace-canvas-theme] body[data-workspace-theme] #editor.mobile-show,
  html[data-workspace-canvas-theme] body.paperuss-zen-mode[data-zen-theme] #editor.mobile-show {
    background: transparent !important;
  }
  html body #editor.mobile-show :is(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer, .editor-content),
  html body.paperuss-zen-mode[data-zen-theme] #editor.mobile-show :is(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer, .editor-content),
  html[data-workspace-canvas-theme] body #editor.mobile-show :is(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer, .editor-content),
  html[data-workspace-canvas-theme] body[data-workspace-theme] #editor.mobile-show :is(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer, .editor-content),
  html[data-workspace-canvas-theme] body.paperuss-zen-mode[data-zen-theme] #editor.mobile-show :is(#editorContent, #editorScrollContainer, #deskBackdropArea, #pagesContainer, .editor-content) {
    background: transparent !important;
  }
  /* 3. Mobile View: the flowing text surface goes clear too. */
  html body #editor.mobile-show.phone-flow-view #noteBody,
  html body.paperuss-zen-mode[data-zen-theme] #editor.mobile-show.phone-flow-view #noteBody,
  html[data-workspace-canvas-theme] body #editor.mobile-show.phone-flow-view #noteBody,
  html[data-workspace-canvas-theme] body[data-workspace-theme] #editor.mobile-show.phone-flow-view #noteBody,
  html[data-workspace-canvas-theme] body.paperuss-zen-mode[data-zen-theme] #editor.mobile-show.phone-flow-view #noteBody {
    background: transparent !important;
  }
  /* 4. Page Sheet cards stay on paper above the backdrop. */
  html body #editor.mobile-show #pagesContainer :is(.print-page-card, .page-sheet) {
    z-index: 1 !important;
  }
}
${END}`;

let css = fs.readFileSync(cssFile, "latin1");
if (css.includes(START)) {
  const at = css.indexOf(START);
  const end = css.indexOf(END, at + START.length);
  if (end < 0) throw new Error("P113 start marker found without end marker");
  const nextCss = css.slice(0, at) + block + css.slice(end + END.length);
  if (nextCss === css) {
    console.log("P113 CSS already current: 0 edit(s)");
  } else {
    fs.writeFileSync(cssFile, nextCss, "latin1");
    console.log("P113 CSS rewritten.");
  }
} else {
  const nextCss = css.replace(/\s*$/, "\n\n") + block + "\n";
  fs.writeFileSync(cssFile, nextCss, "latin1");
  console.log("P113 CSS appended.");
}

const js = fs.readFileSync(jsFile, "latin1");
if (js.includes("P113 - ")) {
  console.log("P113 JS already current: 0 edit(s)");
  process.exit(0);
}
const EOL = js.includes("\r\r\n") ? "\r\r\n" : js.includes("\r\n") ? "\r\n" : "\n";

function mustReplace(src, oldStr, newStr, label) {
  const n = src.split(oldStr).length - 1;
  if (n !== 1) throw new Error("P113 expected one " + label + " block, got " + n);
  return src.replace(oldStr, newStr);
}

let next = js;

/* 1. Low power includes phone width. */
next = mustReplace(
  next,
  "Math.min(window.innerWidth, window.innerHeight) <= 600);",
  "Math.min(window.innerWidth, window.innerHeight) <= 600 || window.innerWidth <= 640);",
  "lowPower phone width"
);

/* 2. visualViewport resize and scroll follow the visible phone area. */
next = mustReplace(next,
  "      let resizeTimer = 0;" + EOL +
  '      window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { this._detectEnv(); this.resize(); }, 120); });',
  "      let resizeTimer = 0;" + EOL +
  "      const scheduleResize = () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { this._detectEnv(); this.resize(); }, 120); };" + EOL +
  '      window.addEventListener("resize", scheduleResize);' + EOL +
  "      if (window.visualViewport) {" + EOL +
  '        window.visualViewport.addEventListener("resize", scheduleResize);' + EOL +
  '        window.visualViewport.addEventListener("scroll", scheduleResize);' + EOL +
  "      }",
  "visualViewport resize"
);

/* 3. Touch drags count as busy time like scroll. */
next = mustReplace(next,
  '        document.addEventListener("input", () => { window.__paperussLastKeystrokeAt = performance.now(); }, { passive: true, capture: true });' + EOL +
  "      }" + EOL +
  "      this._ensureWatcher();",
  '        document.addEventListener("input", () => { window.__paperussLastKeystrokeAt = performance.now(); }, { passive: true, capture: true });' + EOL +
  "      }" + EOL +
  "      // P113 - a thumb drag on a long note counts as busy time, like scroll." + EOL +
  "      if (!this._touchHooked) {" + EOL +
  "        this._touchHooked = true;" + EOL +
  "        const markTouch = () => { const t = performance.now(); window.__paperussLastTouchAt = t; window.__paperussLastScrollAt = t; };" + EOL +
  '        window.addEventListener("touchstart", markTouch, { passive: true, capture: true });' + EOL +
  '        window.addEventListener("touchmove", markTouch, { passive: true, capture: true });' + EOL +
  "      }" + EOL +
  "      this._ensureWatcher();",
  "touch busy hook"
);

/* 4. Canvas height follows visualViewport height. */
next = mustReplace(next,
  "    resize(initial) {" + EOL +
  "      if (!this.canvas) return;" + EOL +
  "      const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);",
  "    resize(initial) {" + EOL +
  "      if (!this.canvas) return;" + EOL +
  "      // P113 - the phone URL bar and keyboard shrink the visible height." + EOL +
  "      const vv = window.visualViewport;" + EOL +
  "      const w = Math.max(1, window.innerWidth), h = Math.max(1, Math.round((vv && vv.height) || window.innerHeight));",
  "resize visualViewport height"
);

/* 5. Freeze frames while the phone keyboard is open. */
next = mustReplace(next,
  '        if (document.hidden || !this._isCanvasShown()) { this.animId = null; return; }' + EOL +
  "        const nowPerf = performance.now();",
  '        if (document.hidden || !this._isCanvasShown()) { this.animId = null; return; }' + EOL +
  "        // P113 - the phone keyboard covers the lower screen; freeze the backdrop." + EOL +
  '        if (document.body && document.body.classList.contains("virtual-keyboard-open")) { this.animId = requestAnimationFrame(loop); return; }' + EOL +
  "        const nowPerf = performance.now();",
  "keyboard pause"
);

/* 6. Apply the backdrop state right after phone editor and view switches. */
const apply = 'try { if (window.paperussZenCanvas && typeof window.paperussZenCanvas._applyNow === "function") window.paperussZenCanvas._applyNow(); } catch (_) {}';
next = mustReplace(next,
  '    if (header) header.classList.add("mobile-editor-visible");',
  '    if (header) header.classList.add("mobile-editor-visible");' + EOL + "    " + apply,
  "showMobileEditor backdrop"
);
next = mustReplace(next,
  '    if (header) header.classList.remove("mobile-editor-visible");',
  '    if (header) header.classList.remove("mobile-editor-visible");' + EOL + "    " + apply,
  "showMobileList backdrop"
);
next = mustReplace(next,
  '    try { window.dispatchEvent(new CustomEvent("paperuss:phone-view", { detail: { view: next } })); } catch (_) {}',
  "    " + apply + EOL +
  '    try { window.dispatchEvent(new CustomEvent("paperuss:phone-view", { detail: { view: next } })); } catch (_) {}',
  "setPhoneEditorView backdrop"
);

fs.writeFileSync(jsFile, next, "latin1");
console.log("P113 rewritten: mobile editor backdrop.");
