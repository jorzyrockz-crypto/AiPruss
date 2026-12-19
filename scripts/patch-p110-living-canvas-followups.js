/* P110 - Living Canvas follow-ups.

   1. Pause the loop when the canvas is not visible (hidden tab, hidden canvas,
      effect off).
   2. Follow prefers-reduced-motion: draw one still frame, no loop.
   3. Size the canvas to devicePixelRatio (capped at 2) and scale the context.
   4. Intensity choice Light / Normal / Rich (count + alpha scale).
   5. Tune colours and alpha for a light desk vs a dark desk.
   6. Frame cap 30 fps (20 fps and half count in low-power mode).
   7. Optional auto-season effect by date.
   8. Resize keeps particle spread and is debounced.
   9. Effect registry PAPERUSS_CANVAS_FX.
   10. Mouse push on Christmas/Holiday snow and New Year/Birthday confetti.

   Idempotent, latin1. Keeps the existing line endings. */
const fs = require("fs");
const path = require("path");

const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");
const js = fs.readFileSync(jsFile, "latin1");
const EOL = js.includes("\r\r\n") ? "\r\r\n" : js.includes("\r\n") ? "\r\n" : "\n";
const join = (lines) => lines.join(EOL);

if (js.includes("P110 - Living Canvas engine")) {
  console.log("P110 already current: 0 edit(s)");
  process.exit(0);
}

function replaceRangeIn(src, regionStart, regionEnd, startMarker, endMarker, replacement, label) {
  const ra = src.indexOf(regionStart);
  if (ra < 0) throw new Error("P110 missing region start " + label);
  const rb = src.indexOf(regionEnd, ra + regionStart.length);
  if (rb < 0) throw new Error("P110 missing region end " + label);
  const a = src.indexOf(startMarker, ra);
  if (a < 0 || a >= rb) throw new Error("P110 missing start " + label);
  const again = src.indexOf(startMarker, a + 1);
  if (again >= 0 && again < rb) throw new Error("P110 start not unique " + label);
  const b = src.indexOf(endMarker, a);
  if (b < 0 || b > rb) throw new Error("P110 missing end " + label);
  return src.slice(0, a) + replacement + src.slice(b + endMarker.length);
}

function mustReplace(src, oldStr, newStr, label) {
  const n = src.split(oldStr).length - 1;
  if (n !== 1) throw new Error("P110 expected one " + label + " block, got " + n);
  return src.replace(oldStr, newStr);
}

/* ---- new engine head ---- */
const headNew = join([
  "  // P110 - Living Canvas engine: visibility pause, reduced motion, HiDPI,",
  "  // intensity, theme tuning, frame cap, auto season, mouse push.",
  "  const PAPERUSS_CANVAS_FX = {",
  "    sakura: {}, leaves: {}, cyberpunk: {}, stars: {}, hearth: {}, abyss: {},",
  "    papyrus: {}, rain: {}, redwood: {}, christmas: {}, newyear: {},",
  "    birthday: {}, valentines: {}, holiday: {}",
  "  };",
  "  const paperussZenCanvas = {",
  '    effect: localStorage.getItem("paperuss_zen_canvas_fx") || "off",',
  '    intensity: localStorage.getItem("paperuss_zen_canvas_intensity") || "normal",',
  '    autoSeason: localStorage.getItem("paperuss_zen_canvas_auto") === "true",',
  "    canvas: null,",
  "    ctx: null,",
  "    animId: null,",
  "    particles: [],",
  "    mouseX: -1000,",
  "    mouseY: -1000,",
  "    dpr: 1,",
  "    lowPower: false,",
  "    lightDesk: false,",
  "    _vw: 0,",
  "    _vh: 0,",
  "    _reduceMotion: false,",
  "    _alphaScale: 1,",
  "",
  "    trackMouse(e) {",
  "      this.mouseX = e.clientX;",
  "      this.mouseY = e.clientY;",
  "    },",
  "",
  "    maxDpr() {",
  "      return Math.min(window.devicePixelRatio || 1, 2);",
  "    },",
  "",
  "    _isLightDesk() {",
  "      try {",
  '        const editor = document.getElementById("editor");',
  "        const el = editor || document.body;",
  '        const bg = getComputedStyle(el).backgroundColor || "";',
  "        let m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);",
  "        if (m && (m[4] === undefined || parseFloat(m[4]) > 0.5)) {",
  "          return (0.2126 * +m[1] + 0.7152 * +m[2] + 0.0722 * +m[3]) / 255 > 0.55;",
  "        }",
  '        const bodyBg = getComputedStyle(document.body).backgroundColor || "";',
  "        m = bodyBg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/);",
  "        if (m) return (0.2126 * +m[1] + 0.7152 * +m[2] + 0.0722 * +m[3]) / 255 > 0.55;",
  "      } catch (_) {}",
  "      return false;",
  "    },",
  "",
  "    _detectEnv() {",
  '      this._reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);',
  "      this.lowPower = !!((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2) || Math.min(window.innerWidth, window.innerHeight) <= 600);",
  "      const light = this._isLightDesk();",
  "      if (light !== this.lightDesk) {",
  "        this.lightDesk = light;",
  "        if (this.canvas && this.particles.length) this.createParticles();",
  "      }",
  "    },",
  "",
  "    seasonalEffect(date) {",
  "      const d = date || new Date();",
  "      const m = d.getMonth() + 1;",
  "      const day = d.getDate();",
  '      if (m === 2 && day <= 14) return "valentines";',
  '      if (m === 12 && day <= 26) return "christmas";',
  '      if ((m === 12 && day >= 27) || (m === 1 && day === 1)) return "newyear";',
  '      return "";',
  "    },",
  "",
  "    displayFx() {",
  "      if (this.autoSeason) {",
  "        const s = this.seasonalEffect();",
  "        if (s) return s;",
  "      }",
  "      return this.effect;",
  "    },",
  "",
  "    currentFx() {",
  "      const shown = this.displayFx();",
  '      if (shown !== "off") return shown;',
  "      return paperussZenAtmosphere.theme;",
  "    },",
  "",
  "    _isCanvasShown() {",
  "      if (!this.canvas) return false;",
  "      try {",
  "        const cs = getComputedStyle(this.canvas);",
  '        if (cs.display === "none" || cs.visibility === "hidden") return false;',
  "        return this.canvas.getClientRects().length > 0;",
  "      } catch (_) { return true; }",
  "    },",
  "",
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
  "    },",
  "",
  "    resumeIfNeeded() {",
  "      if (!this.canvas) return;",
  "      this._detectEnv();",
  '      const shown = this.displayFx() !== "off" && this._isCanvasShown();',
  "      if (!shown) {",
  "        if (this.animId) { cancelAnimationFrame(this.animId); this.animId = null; }",
  "        return;",
  "      }",
  "      if (this._reduceMotion) {",
  "        if (this.animId) { cancelAnimationFrame(this.animId); this.animId = null; }",
  "        this.renderFrame();",
  "        return;",
  "      }",
  "      if (!this.animId) this.startLoop();",
  "    },",
  "",
  "    _applyNow() {",
  '      if (this.displayFx() === "off" || !this._isCanvasShown()) {',
  "        this.stopLoop();",
  "        return;",
  "      }",
  "      this.resumeIfNeeded();",
  "    },",
  "",
  "    init() {",
  "      if (this._zenInitDone) return;",
  "      this._zenInitDone = true;",
  '      this.canvas = document.getElementById("zenLivingCanvas"); const zenHost = document.getElementById("editor") || document.body; if (this.canvas && this.canvas.parentElement !== zenHost) zenHost.appendChild(this.canvas);',
  "      if (!this.canvas) return;",
  '      this.ctx = this.canvas.getContext("2d");',
  "      this._detectEnv();",
  "      this.resize(true);",
  '      window.addEventListener("mousemove", (e) => this.trackMouse(e), { passive: true });',
  "      let resizeTimer = 0;",
  '      window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { this._detectEnv(); this.resize(); }, 120); });',
  '      const rmq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;',
  '      if (rmq && rmq.addEventListener) rmq.addEventListener("change", () => this.resumeIfNeeded());',
  "      this._ensureWatcher();",
  "      this.setEffect(this.effect, true);",
  "      this._applyNow();",
  "    },",
  "",
  "    resize(initial) {",
  "      if (!this.canvas) return;",
  "      const dpr = this.maxDpr();",
  "      const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);",
  "      const oldW = this._vw || 0, oldH = this._vh || 0;",
  "      this.dpr = dpr;",
  "      this._vw = w;",
  "      this._vh = h;",
  "      this.canvas.width = Math.round(w * dpr);",
  "      this.canvas.height = Math.round(h * dpr);",
  "      this.lightDesk = this._isLightDesk();",
  '      if (!initial && oldW > 0 && oldH > 0 && this.particles.length && this.displayFx() !== "off") {',
  "        const sx = w / oldW, sy = h / oldH;",
  "        this.particles.forEach(p => {",
  '          if (typeof p.x === "number") p.x *= sx;',
  '          if (typeof p.y === "number") p.y *= sy;',
  "        });",
  "      } else {",
  "        this.createParticles();",
  "      }",
  "      if (!initial) this._applyNow();",
  "    },",
  "",
  "    setEffect(fx, silent) {",
  "      if (!this.canvas) this.init();",
  '      if (!PAPERUSS_CANVAS_FX[fx] && fx !== "off") fx = "off";',
  "      this.effect = fx;",
  '      localStorage.setItem("paperuss_zen_canvas_fx", fx);',
  "      this.lightDesk = this._isLightDesk();",
  "      this.createParticles();",
  "      this.updateUI();",
  '      if (!silent && typeof toast === "function") toast(`Living Backdrop: ${this.displayFx().toUpperCase()}`);',
  "      this._applyNow();",
  "    },",
  "",
  "    setIntensity(level) {",
  '      if (level !== "light" && level !== "normal" && level !== "rich") level = "normal";',
  "      this.intensity = level;",
  '      localStorage.setItem("paperuss_zen_canvas_intensity", level);',
  "      this.lightDesk = this._isLightDesk();",
  "      this.createParticles();",
  "      this.updateUI();",
  "      this._applyNow();",
  "      if (typeof toast === \"function\") toast(`Backdrop Intensity: ${level.toUpperCase()}`);",
  "    },",
  "",
  "    setAutoSeason(on) {",
  "      this.autoSeason = !!on;",
  '      localStorage.setItem("paperuss_zen_canvas_auto", this.autoSeason ? "true" : "false");',
  "      this.lightDesk = this._isLightDesk();",
  "      this.createParticles();",
  "      this.updateUI();",
  "      this._applyNow();",
  '      if (typeof toast === "function") toast(`Auto Season: ${this.autoSeason ? "ON" : "OFF"}`);',
  "    },",
  "",
  "    createParticles() {",
  "      if (!this.canvas) return;",
  "      this.particles = [];",
  "      const dpr = this.dpr || 1;",
  "      const w = this.canvas.width / dpr;",
  "      const h = this.canvas.height / dpr;",
  "      this.lightDesk = this._isLightDesk();",
  "",
  "      const activeFx = this.currentFx();"
]);

/* ---- createParticles tail: intensity / low-power count and alpha ---- */
const tailOld = join([
  "            color: colors[i % colors.length]",
  "          });",
  "        }",
  "      }",
  "    },",
  "",
  "    startLoop() {"
]);
const tailNew = join([
  "            color: colors[i % colors.length]",
  "          });",
  "        }",
  "      }",
  '      const level = this.intensity === "light" ? 0.55 : this.intensity === "rich" ? 1.5 : 1;',
  "      const factor = level * (this.lowPower ? 0.5 : 1);",
  "      const baseCount = this.particles.length;",
  "      if (baseCount && factor < 1) {",
  "        this.particles.length = Math.max(4, Math.round(baseCount * factor));",
  "      } else if (baseCount && factor > 1) {",
  "        const target = Math.round(baseCount * factor);",
  "        while (this.particles.length < target) {",
  "          const src = this.particles[Math.floor(Math.random() * baseCount)];",
  "          const copy = Object.assign({}, src);",
  '          if (typeof copy.x === "number") copy.x = Math.random() * w;',
  '          if (typeof copy.y === "number") copy.y = Math.random() * h;',
  "          this.particles.push(copy);",
  "        }",
  "      }",
  '      this._alphaScale = this.intensity === "light" ? 0.72 : 1;',
  "    },",
  "",
  "    startLoop() {"
]);

/* ---- startLoop / stopLoop / renderFrame header ---- */
const loopNew = join([
  "    startLoop() {",
  "      if (this.animId) cancelAnimationFrame(this.animId);",
  "      this.animId = null;",
  '      if (this._reduceMotion || this.displayFx() === "off" || !this._isCanvasShown()) return;',
  "      this._ensureWatcher();",
  "      let lastFrameTime = 0;",
  "      const loop = (time) => {",
  '        if (this.displayFx() === "off" || this._reduceMotion) { this.animId = null; return; }',
  "        if (document.hidden || !this._isCanvasShown()) { this.animId = null; return; }",
  "        const nowPerf = performance.now();",
  "        const isBusy = (nowPerf - (window.__paperussLastKeystrokeAt || 0)) < 260 || (nowPerf - (window.__paperussLastScrollAt || 0)) < 160;",
  "        const cap = this.lowPower ? 50 : 33;",
  "        const minInterval = isBusy ? Math.max(85, cap) : cap;",
  "        if (time - lastFrameTime >= minInterval) {",
  "          lastFrameTime = time;",
  "          this.renderFrame();",
  "        }",
  "        this.animId = requestAnimationFrame(loop);",
  "      };",
  "      this.animId = requestAnimationFrame(loop);",
  "    },",
  "",
  "    stopLoop() {",
  "      if (this.animId) cancelAnimationFrame(this.animId);",
  "      this.animId = null;",
  "      if (this.ctx && this.canvas) {",
  "        this.ctx.save();",
  "        this.ctx.setTransform(1, 0, 0, 1, 0, 0);",
  "        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);",
  "        this.ctx.restore();",
  "      }",
  "    },",
  "",
  "    renderFrame() {",
  "      if (!this.ctx || !this.canvas) return;",
  "      const ctx = this.ctx;",
  "      const dpr = this.dpr || 1;",
  "      const w = this.canvas.width / dpr;",
  "      const h = this.canvas.height / dpr;",
  "      ctx.setTransform(1, 0, 0, 1, 0, 0);",
  "      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);",
  "      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);",
  "      ctx.globalAlpha = this._alphaScale || 1;",
  "",
  "      const activeFx = this.currentFx();"
]);

/* ---- updateUI ---- */
const uiNew = join([
  "    updateUI() {",
  "      const shown = this.displayFx();",
  '      const lbl = document.getElementById("zenCanvasLabel");',
  '      if (lbl) lbl.textContent = (this.autoSeason && this.seasonalEffect() ? shown + " (AUTO)" : shown).toUpperCase();',
  '      document.querySelectorAll("[data-zen-canvas]").forEach(b => {',
  '        b.classList.toggle("active", b.dataset.zenCanvas === shown);',
  "      });",
  '      document.querySelectorAll("[data-zen-canvas-intensity]").forEach(b => {',
  '        b.classList.toggle("active", b.dataset.zenCanvasIntensity === this.intensity);',
  "      });",
  '      document.querySelectorAll("[data-zen-canvas-auto]").forEach(b => {',
  '        b.classList.toggle("active", (b.dataset.zenCanvasAuto === "on") === !!this.autoSeason);',
  "      });",
  "    }",
  "  };",
  "  window.paperussZenCanvas = paperussZenCanvas;"
]);

let next = js;

/* 1. createParticles tail */
next = mustReplace(next, tailOld, tailNew, "createParticles tail");

/* 2. head */
next = replaceRangeIn(
  next,
  "  const paperussZenCanvas = {",
  "    updateUI() {",
  "  const paperussZenCanvas = {",
  '      const activeFx = this.effect !== "off" ? this.effect : paperussZenAtmosphere.theme;',
  headNew,
  "canvas head"
);

/* 3. loop + render header */
next = replaceRangeIn(
  next,
  "    createParticles() {",
  "    updateUI() {",
  "    startLoop() {",
  '      const activeFx = this.effect !== "off" ? this.effect : paperussZenAtmosphere.theme;',
  loopNew,
  "loop and render header"
);

/* 4. updateUI */
next = replaceRangeIn(
  next,
  "  const paperussZenCanvas = {",
  "  window.paperussZenCanvas = paperussZenCanvas;",
  "    updateUI() {",
  "  window.paperussZenCanvas = paperussZenCanvas;",
  uiNew,
  "updateUI"
);

/* ---- theme tuning, mouse push, season palette ---- */

/* Christmas spawn palette */
next = mustReplace(next, join([
  '      } else if (activeFx === "christmas") {',
  '        const flakeColors = ["255, 255, 255", "224, 242, 254", "254, 240, 199"];',
  "        for (let i = 0; i < 60; i++) {",
  "          const star = i < 14;",
  "          const near = !star && i < 24;",
  '          const starColors = ["251, 191, 36", "248, 113, 113", "191, 219, 254"];'
]), join([
  '      } else if (activeFx === "christmas") {',
  "        const light = this.lightDesk;",
  '        const flakeColors = light ? ["100, 116, 139", "125, 211, 252", "245, 158, 11"] : ["255, 255, 255", "224, 242, 254", "254, 240, 199"];',
  "        for (let i = 0; i < 60; i++) {",
  "          const star = i < 14;",
  "          const near = !star && i < 24;",
  '          const starColors = light ? ["180, 83, 9", "225, 29, 72", "37, 99, 235"] : ["251, 191, 36", "248, 113, 113", "191, 219, 254"];'
]), "christmas spawn palette");

/* Starfield spawn palette */
next = mustReplace(
  next,
  '              color: Math.random() < 0.7 ? "255, 255, 255" : (Math.random() < 0.5 ? "191, 219, 254" : "254, 240, 199")',
  '              color: this.lightDesk ? (Math.random() < 0.7 ? "30, 41, 59" : (Math.random() < 0.5 ? "37, 99, 235" : "180, 83, 9")) : (Math.random() < 0.7 ? "255, 255, 255" : (Math.random() < 0.5 ? "191, 219, 254" : "254, 240, 199"))',
  "starfield spawn palette"
);

/* Starfield sky tint */
next = mustReplace(next, join([
  '        if (activeFx === "stars") {',
  "          const sky = ctx.createLinearGradient(0, 0, w, h);",
  '          sky.addColorStop(0, "rgba(30, 58, 138, 0.10)");',
  '          sky.addColorStop(0.5, "rgba(76, 29, 149, 0.06)");',
  '          sky.addColorStop(1, "rgba(15, 23, 42, 0.08)");',
  "          ctx.fillStyle = sky;",
  "          ctx.fillRect(0, 0, w, h);",
  "        }"
]), join([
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
]), "starfield sky tint");

/* New Year spawn palette */
next = mustReplace(
  next,
  '        const colors = ["251, 191, 36", "255, 255, 255", "248, 113, 113", "96, 165, 250", "244, 114, 182"];',
  '        const colors = this.lightDesk ? ["217, 119, 6", "71, 85, 105", "225, 29, 72", "37, 99, 235", "219, 39, 119"] : ["251, 191, 36", "255, 255, 255", "248, 113, 113", "96, 165, 250", "244, 114, 182"];',
  "newyear spawn palette"
);

/* New Year render palette */
next = mustReplace(
  next,
  '        const nyColors = ["251, 191, 36", "255, 255, 255", "248, 113, 113", "96, 165, 250", "244, 114, 182"];',
  '        const nyColors = this.lightDesk ? ["217, 119, 6", "71, 85, 105", "225, 29, 72", "37, 99, 235", "219, 39, 119"] : ["251, 191, 36", "255, 255, 255", "248, 113, 113", "96, 165, 250", "244, 114, 182"];',
  "newyear render palette"
);

/* New Year confetti mouse push */
next = mustReplace(next, join([
  "          if (p.confetti) {",
  "            p.y += p.speedY;",
  "            p.x += p.speedX + Math.sin(p.y * 0.02) * 0.3;",
  "            p.angle += p.rot;",
  "            if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }"
]), join([
  "          if (p.confetti) {",
  "            p.y += p.speedY;",
  "            p.x += p.speedX + Math.sin(p.y * 0.02) * 0.3;",
  "            p.angle += p.rot;",
  "            const pdx = p.x - this.mouseX, pdy = p.y - this.mouseY;",
  "            const pdist = Math.sqrt(pdx * pdx + pdy * pdy);",
  "            if (pdist < 70 && pdist > 0) { p.x += (pdx / pdist) * 2.2; p.y += (pdy / pdist) * 1.2; }",
  "            if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }"
]), "newyear confetti push");

/* Birthday confetti mouse push */
next = mustReplace(next, join([
  "            p.y += p.speedY;",
  "            p.x += p.speedX + Math.sin(p.y * 0.025) * 0.4;",
  "            p.angle += p.rot;",
  "            if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }"
]), join([
  "            p.y += p.speedY;",
  "            p.x += p.speedX + Math.sin(p.y * 0.025) * 0.4;",
  "            p.angle += p.rot;",
  "            const bdx = p.x - this.mouseX, bdy = p.y - this.mouseY;",
  "            const bdist = Math.sqrt(bdx * bdx + bdy * bdy);",
  "            if (bdist < 70 && bdist > 0) { p.x += (bdx / bdist) * 2.2; p.y += (bdy / bdist) * 1.2; }",
  "            if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }"
]), "birthday confetti push");

/* Holiday spawn palette */
next = mustReplace(
  next,
  '        const colors = ["245, 158, 11", "253, 224, 71", "255, 255, 255"];',
  '        const colors = this.lightDesk ? ["217, 119, 6", "202, 138, 4", "180, 83, 9"] : ["245, 158, 11", "253, 224, 71", "255, 255, 255"];',
  "holiday spawn palette"
);

/* Holiday waves */
next = mustReplace(next, join([
  "        this.holidayWaveT = (this.holidayWaveT || 0) + 0.006;",
  "        for (let wi = 0; wi < 4; wi++) {",
  "          const baseY = h * (0.16 + wi * 0.22);",
  "          const amp = 10 + wi * 5;",
  "          const waveAlpha = 0.09 + wi * 0.02;",
  '          ctx.strokeStyle = `rgba(${wi % 2 ? "245, 158, 11" : "255, 255, 255"}, ${waveAlpha})`;'
]), join([
  "        this.holidayWaveT = (this.holidayWaveT || 0) + 0.006;",
  "        for (let wi = 0; wi < 4; wi++) {",
  "          const baseY = h * (0.16 + wi * 0.22);",
  "          const amp = 10 + wi * 5;",
  "          const waveAlpha = (0.09 + wi * 0.02) * (this.lightDesk ? 1.3 : 1);",
  '          ctx.strokeStyle = `rgba(${wi % 2 ? "245, 158, 11" : (this.lightDesk ? "120, 113, 108" : "255, 255, 255")}, ${waveAlpha})`;'
]), "holiday waves");

/* Holiday snow mouse push */
next = mustReplace(next, join([
  "          if (p.snow) {",
  "            p.y += p.speedY;",
  "            p.angle += 0.01;",
  "            if (p.y > h + 6) p.y = -6;",
  "            const x = p.x + Math.sin(p.angle) * p.swing;"
]), join([
  "          if (p.snow) {",
  "            p.y += p.speedY;",
  "            p.angle += 0.01;",
  "            const sdx = p.x - this.mouseX, sdy = p.y - this.mouseY;",
  "            const sdist = Math.sqrt(sdx * sdx + sdy * sdy);",
  "            if (sdist < 70 && sdist > 0) { p.x += (sdx / sdist) * 2.2; p.y += (sdy / sdist) * 1.1; }",
  "            if (p.y > h + 6) p.y = -6;",
  "            const x = p.x + Math.sin(p.angle) * p.swing;"
]), "holiday snow push");

/* Christmas star core and flake push */
next = mustReplace(
  next,
  "            ctx.fillStyle = `rgba(255, 255, 255, ${glow})`;",
  '            ctx.fillStyle = `rgba(${this.lightDesk ? p.color : "255, 255, 255"}, ${glow})`;',
  "christmas star core"
);
next = mustReplace(next, join([
  "          } else {",
  "            p.y += p.speedY;",
  "            p.angle += p.near ? 0.02 : 0.012;",
  "            if (p.y > h + 10) p.y = -10;",
  "            const x = p.x + Math.sin(p.angle) * p.swing;"
]), join([
  "          } else {",
  "            p.y += p.speedY;",
  "            p.angle += p.near ? 0.02 : 0.012;",
  "            const cdx = p.x - this.mouseX, cdy = p.y - this.mouseY;",
  "            const cdist = Math.sqrt(cdx * cdx + cdy * cdy);",
  "            if (cdist < 70 && cdist > 0) { p.x += (cdx / cdist) * 2.2; p.y += (cdy / cdist) * 1.1; }",
  "            if (p.y > h + 10) p.y = -10;",
  "            const x = p.x + Math.sin(p.angle) * p.swing;"
]), "christmas flake push");

/* Hearth glow strength on a light desk */
next = mustReplace(
  next,
  '          grad.addColorStop(0, "rgba(245, 158, 11, 0.12)");',
  '          const glowA = this.lightDesk ? 0.18 : 0.12;' + EOL + "          grad.addColorStop(0, `rgba(245, 158, 11, ${glowA})`);",
  "hearth glow"
);

/* Rain / Redwood colour on a light desk */
next = mustReplace(
  next,
  '        ctx.strokeStyle = activeFx === "redwood" ? "rgba(134, 239, 172, 0.3)" : "rgba(148, 163, 184, 0.4)";',
  '        ctx.strokeStyle = this.lightDesk ? (activeFx === "redwood" ? "rgba(22, 163, 74, 0.42)" : "rgba(71, 85, 105, 0.42)") : (activeFx === "redwood" ? "rgba(134, 239, 172, 0.3)" : "rgba(148, 163, 184, 0.4)");',
  "rain colour"
);

/* ---- settings pills: intensity + auto season row ---- */
next = mustReplace(next, join([
  '            <button class="zen-choice-pill" data-zen-canvas="off" onclick="paperussZenCanvas.setEffect(\'off\')">None</button>',
  "          </div>",
  "        </div>"
]), join([
  '            <button class="zen-choice-pill" data-zen-canvas="off" onclick="paperussZenCanvas.setEffect(\'off\')">None</button>',
  "          </div>",
  '          <div class="zen-pills-row" style="margin-top:2px">',
  '            <button class="zen-choice-pill" data-zen-canvas-intensity="light" onclick="paperussZenCanvas.setIntensity(\'light\')">Light</button>',
  '            <button class="zen-choice-pill" data-zen-canvas-intensity="normal" onclick="paperussZenCanvas.setIntensity(\'normal\')">Normal</button>',
  '            <button class="zen-choice-pill" data-zen-canvas-intensity="rich" onclick="paperussZenCanvas.setIntensity(\'rich\')">Rich</button>',
  '            <button class="zen-choice-pill" data-zen-canvas-auto="on" onclick="paperussZenCanvas.setAutoSeason(true)">Auto season</button>',
  '            <button class="zen-choice-pill" data-zen-canvas-auto="off" onclick="paperussZenCanvas.setAutoSeason(false)">Manual</button>',
  "          </div>",
  "        </div>"
]), "canvas settings row");

fs.writeFileSync(jsFile, next, "latin1");
console.log("P110 rewritten: living canvas follow-ups.");
