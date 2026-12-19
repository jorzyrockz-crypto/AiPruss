/* P112 - backdrop performance and stability while editing.

   The Living Backdrop (paperussZenCanvas) ran at full rate and forced layout
   reads on every frame even while the user typed. This patch:
   1. Caches the canvas visibility check (max one layout read per second) and
      invalidates the cache on real view or theme changes.
   2. Filters the editor MutationObserver to class changes that can hide or show
      the canvas, and coalesces bursts with a 140 ms timer.
   3. Slows the backdrop to ~4 fps while typing and ~7 fps while scrolling.
   4. Measures frame cost and backs off when frames are expensive.
   5. Caps the canvas backing store near 3.2 megapixels (1.8 in low power).
   6. Caches the Starfield sky and Hearth glow gradients.
   7. Treats any input event (paste, IME, dictation) as typing time.

   Idempotent, latin1. Keeps the existing line endings. */
const fs = require("fs");
const path = require("path");

const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");
const js = fs.readFileSync(jsFile, "latin1");
const EOL = js.includes("\r\r\n") ? "\r\r\n" : js.includes("\r\n") ? "\r\n" : "\n";
const join = (lines) => lines.join(EOL);

if (js.includes("P112 - backdrop performance")) {
  console.log("P112 already current: 0 edit(s)");
  process.exit(0);
}

function mustReplace(src, oldStr, newStr, label) {
  const n = src.split(oldStr).length - 1;
  if (n !== 1) throw new Error("P112 expected one " + label + " block, got " + n);
  return src.replace(oldStr, newStr);
}

let next = js;

/* 1. Cached visibility check. */
next = mustReplace(next, join([
  "    _isCanvasShown() {",
  "      if (!this.canvas) return false;",
  "      try {",
  "        const cs = getComputedStyle(this.canvas);",
  '        if (cs.display === "none" || cs.visibility === "hidden") return false;',
  "        return this.canvas.getClientRects().length > 0;",
  "      } catch (_) { return true; }",
  "    },"
]), join([
  "    // P112 - backdrop performance: visibility is measured at most once per second.",
  "    _isCanvasShown() {",
  "      if (!this.canvas) return false;",
  '      const now = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();',
  "      if (this._shownCache !== null && this._shownCache !== undefined && (now - (this._shownAt || 0)) < 1000) return this._shownCache;",
  "      try {",
  "        const cs = getComputedStyle(this.canvas);",
  '        if (cs.display === "none" || cs.visibility === "hidden") { this._shownCache = false; this._shownAt = now; return false; }',
  "        this._shownCache = this.canvas.getClientRects().length > 0;",
  "        this._shownAt = now;",
  "        return this._shownCache;",
  "      } catch (_) { return true; }",
  "    },"
]), "isCanvasShown");

/* 2. Filtered and coalesced MutationObserver. */
next = mustReplace(next, join([
  "    _ensureWatcher() {",
  "      if (this._watchBound) return;",
  "      this._watchBound = true;",
  "      const schedule = () => {",
  "        if (this._resumeQueued) return;",
  "        this._resumeQueued = true;",
  "        requestAnimationFrame(() => { this._resumeQueued = false; this.resumeIfNeeded(); });",
  "      };",
  '      document.addEventListener("visibilitychange", () => this.resumeIfNeeded());',
  '      window.addEventListener("pageshow", () => this.resumeIfNeeded());',
  "      try {",
  "        const mo = new MutationObserver(schedule);",
  '        const editor = document.getElementById("editor");',
  '        if (editor) mo.observe(editor, { attributes: true, subtree: true, attributeFilter: ["class", "data-canopy-web-mode"] });',
  '        mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "data-workspace-canvas-theme", "style"] });',
  '        if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["class", "data-zen-theme", "data-workspace-theme", "style"] });',
  "        this._mo = mo;",
  "      } catch (_) {}",
  "    },"
]), join([
  "    _ensureWatcher() {",
  "      if (this._watchBound) return;",
  "      this._watchBound = true;",
  "      // P112 - backdrop performance: coalesce bursts and ignore class changes",
  "      // that cannot hide or show the canvas (typing toggles many of them).",
  "      let resumeTimer = 0;",
  "      const schedule = () => {",
  "        if (resumeTimer) return;",
  "        resumeTimer = setTimeout(() => { resumeTimer = 0; this.resumeIfNeeded(); }, 140);",
  "      };",
  '      document.addEventListener("visibilitychange", () => this.resumeIfNeeded());',
  '      window.addEventListener("pageshow", () => this.resumeIfNeeded());',
  "      try {",
  '        const editor = document.getElementById("editor");',
  "        const editorRelevant = (records) => records.some((r) => {",
  "          const t = r.target;",
  "          if (!t || !t.classList) return false;",
  '          if (t === editor || t.id === "editor") return true;',
  '          if (t.classList.contains("editor-content")) return true;',
  '          return r.attributeName === "data-canopy-web-mode";',
  "        });",
  "        if (editor) {",
  "          const mo = new MutationObserver((records) => { if (editorRelevant(records)) schedule(); });",
  '          mo.observe(editor, { attributes: true, subtree: true, attributeFilter: ["class", "data-canopy-web-mode"] });',
  "          this._mo = mo;",
  "        }",
  "        const themeMo = new MutationObserver(schedule);",
  '        themeMo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "data-workspace-canvas-theme", "style"] });',
  '        if (document.body) themeMo.observe(document.body, { attributes: true, attributeFilter: ["class", "data-zen-theme", "data-workspace-theme", "style"] });',
  "        this._themeMo = themeMo;",
  "      } catch (_) {}",
  "    },"
]), "ensureWatcher");

/* 3. Invalidate the visibility cache on real checks. */
next = mustReplace(next, join([
  "    resumeIfNeeded() {",
  "      if (!this.canvas) return;",
  "      this._detectEnv();"
]), join([
  "    resumeIfNeeded() {",
  "      if (!this.canvas) return;",
  "      this._shownCache = null;",
  "      this._detectEnv();"
]), "resumeIfNeeded");

next = mustReplace(next, join([
  "    _applyNow() {",
  '      if (this.displayFx() === "off" || !this._isCanvasShown()) {'
]), join([
  "    _applyNow() {",
  "      this._shownCache = null;",
  '      if (this.displayFx() === "off" || !this._isCanvasShown()) {'
]), "applyNow");

/* 4. Absolute-positioned Zen controls anchor does not belong here; skip. */

/* 5. Typing input hook. */
next = mustReplace(next, join([
  '      if (rmq && rmq.addEventListener) rmq.addEventListener("change", () => this.resumeIfNeeded());',
  "      this._ensureWatcher();"
]), join([
  '      if (rmq && rmq.addEventListener) rmq.addEventListener("change", () => this.resumeIfNeeded());',
  "      // P112 - any input (paste, IME, dictation) counts as typing time.",
  "      if (!this._inputHooked) {",
  "        this._inputHooked = true;",
  '        document.addEventListener("input", () => { window.__paperussLastKeystrokeAt = performance.now(); }, { passive: true, capture: true });',
  "      }",
  "      this._ensureWatcher();"
]), "init input hook");

/* 6. Backing store pixel budget. */
next = mustReplace(next, join([
  "    resize(initial) {",
  "      if (!this.canvas) return;",
  "      const dpr = this.maxDpr();",
  "      const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);"
]), join([
  "    resize(initial) {",
  "      if (!this.canvas) return;",
  "      const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);",
  "      // P112 - cap the backing store near 3.2 megapixels (1.8 in low power)",
  "      // so large or dense screens cannot make each frame expensive.",
  "      const pixelBudget = this.lowPower ? 1800000 : 3200000;",
  "      const dpr = Math.max(0.5, Math.min(this.maxDpr(), Math.sqrt(pixelBudget / (w * h))));"
]), "resize dpr budget");

/* 7. Adaptive frame pacing and typing slow-down. */
next = mustReplace(next, join([
  "        const nowPerf = performance.now();",
  "        const isBusy = (nowPerf - (window.__paperussLastKeystrokeAt || 0)) < 260 || (nowPerf - (window.__paperussLastScrollAt || 0)) < 160;",
  "        const cap = this.lowPower ? 50 : 33;",
  "        const minInterval = isBusy ? Math.max(85, cap) : cap;",
  "        if (time - lastFrameTime >= minInterval) {",
  "          lastFrameTime = time;",
  "          this.renderFrame();",
  "        }",
  "        this.animId = requestAnimationFrame(loop);"
]), join([
  "        const nowPerf = performance.now();",
  "        const typing = (nowPerf - (window.__paperussLastKeystrokeAt || 0)) < 420;",
  "        const isBusy = typing || (nowPerf - (window.__paperussLastScrollAt || 0)) < 180;",
  "        const cap = this.lowPower ? 50 : 33;",
  "        // P112 - slow the backdrop while typing or scrolling, and back off",
  "        // when a frame is expensive, so the editor stays responsive.",
  "        const costInterval = Math.min(250, Math.round((this._frameCost || 0) * 2.5));",
  "        const activeInterval = typing ? 240 : (isBusy ? 150 : cap);",
  "        const minInterval = Math.max(activeInterval, costInterval);",
  "        if (time - lastFrameTime >= minInterval) {",
  "          lastFrameTime = time;",
  "          const frameStart = performance.now();",
  "          this.renderFrame();",
  "          const frameCost = performance.now() - frameStart;",
  "          this._frameCost = (this._frameCost || frameCost) * 0.8 + frameCost * 0.2;",
  "        }",
  "        this.animId = requestAnimationFrame(loop);"
]), "frame pacing");

/* 8. Cache the Starfield sky gradient. */
next = mustReplace(next, join([
  '        if (activeFx === "stars") {',
  "          const sky = ctx.createLinearGradient(0, 0, w, h);",
  "          if (this.lightDesk) {",
  '            sky.addColorStop(0, "rgba(30, 58, 138, 0.035)");',
  '            sky.addColorStop(0.5, "rgba(76, 29, 149, 0.02)");',
  '            sky.addColorStop(1, "rgba(15, 23, 42, 0.03)");',
  "          } else {",
  '            sky.addColorStop(0, "rgba(30, 58, 138, 0.10)");',
  '            sky.addColorStop(0.5, "rgba(76, 29, 149, 0.06)");',
  '            sky.addColorStop(1, "rgba(15, 23, 42, 0.08)");',
  "          }",
  "          ctx.fillStyle = sky;",
  "          ctx.fillRect(0, 0, w, h);",
  "        }"
]), join([
  '        if (activeFx === "stars") {',
  '          const skyKey = "stars:" + w + "x" + h + ":" + (this.lightDesk ? "light" : "dark");',
  "          if (!this._gradCache) this._gradCache = {};",
  "          if (this._gradCache.skyKey !== skyKey) {",
  "            const sky = ctx.createLinearGradient(0, 0, w, h);",
  "            if (this.lightDesk) {",
  '              sky.addColorStop(0, "rgba(30, 58, 138, 0.035)");',
  '              sky.addColorStop(0.5, "rgba(76, 29, 149, 0.02)");',
  '              sky.addColorStop(1, "rgba(15, 23, 42, 0.03)");',
  "            } else {",
  '              sky.addColorStop(0, "rgba(30, 58, 138, 0.10)");',
  '              sky.addColorStop(0.5, "rgba(76, 29, 149, 0.06)");',
  '              sky.addColorStop(1, "rgba(15, 23, 42, 0.08)");',
  "            }",
  "            this._gradCache.sky = sky;",
  "            this._gradCache.skyKey = skyKey;",
  "          }",
  "          ctx.fillStyle = this._gradCache.sky;",
  "          ctx.fillRect(0, 0, w, h);",
  "        }"
]), "stars sky cache");

/* 9. Cache the Hearth glow gradients. */
next = mustReplace(next, join([
  '      } else if (activeFx === "hearth") {',
  "        [w * 0.1, w * 0.9].forEach(cx => {",
  "          const grad = ctx.createRadialGradient(cx, h, h*0.2, cx, h, h*0.55);",
  "          const glowA = this.lightDesk ? 0.18 : 0.12;",
  '          grad.addColorStop(0, `rgba(245, 158, 11, ${glowA})`);',
  '          grad.addColorStop(1, "transparent");',
  "          ctx.fillStyle = grad;",
  "          ctx.fillRect(0, 0, w, h);",
  "        });"
]), join([
  '      } else if (activeFx === "hearth") {',
  '        const glowKey = "hearth:" + w + "x" + h + ":" + (this.lightDesk ? "light" : "dark");',
  "        if (!this._gradCache) this._gradCache = {};",
  "        if (this._gradCache.glowKey !== glowKey) {",
  "          const glowA = this.lightDesk ? 0.18 : 0.12;",
  "          const makeGlow = (cx) => {",
  "            const grad = ctx.createRadialGradient(cx, h, h * 0.2, cx, h, h * 0.55);",
  '            grad.addColorStop(0, `rgba(245, 158, 11, ${glowA})`);',
  '            grad.addColorStop(1, "transparent");',
  "            return grad;",
  "          };",
  "          this._gradCache.glowLeft = makeGlow(w * 0.1);",
  "          this._gradCache.glowRight = makeGlow(w * 0.9);",
  "          this._gradCache.glowKey = glowKey;",
  "        }",
  "        ctx.fillStyle = this._gradCache.glowLeft;",
  "        ctx.fillRect(0, 0, w, h);",
  "        ctx.fillStyle = this._gradCache.glowRight;",
  "        ctx.fillRect(0, 0, w, h);"
]), "hearth glow cache");

fs.writeFileSync(jsFile, next, "latin1");
console.log("P112 rewritten: backdrop performance and stability.");
