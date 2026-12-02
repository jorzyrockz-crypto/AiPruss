const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function classList() {
  const values = new Set();
  return {
    add(...names) { names.forEach(name => values.add(name)); },
    remove(...names) { names.forEach(name => values.delete(name)); },
    contains(name) { return values.has(name); },
    toggle(name, force = !values.has(name)) {
      if (force) values.add(name); else values.delete(name);
      return force;
    },
  };
}

function splitHarness({ viewport = 1440, stored = null } = {}) {
  const start = bundle.indexOf("  const BUTTERFLAI_SPLIT_BREAKPOINT = ");
  const end = bundle.indexOf("  let butterflaiDrawerReturnFocus = ", start);
  assert.ok(start >= 0 && end > start, "could not locate the split layout controller");
  const callbacks = new Map();
  const styleValues = new Map();
  const storage = new Map();
  if (stored !== null) storage.set("paperuss.ai.splitWidth.v1", stored);
  const frames = [];
  const document = {
    activeElement: null,
    body: {
      classList: classList(),
      style: {
        cursor: "crosshair",
        userSelect: "text",
        setProperty(name, value) { styleValues.set(name, value); },
        removeProperty(name) { styleValues.delete(name); },
      },
    },
    getElementById() { return null; },
  };
  function element() {
    const attributes = new Map();
    const listeners = new Map();
    return {
      classList: classList(), dataset: {}, innerHTML: "", tabIndex: -1,
      addEventListener(type, fn) { listeners.set(type, fn); },
      emit(type, details = {}) {
        let prevented = false;
        const event = { type, preventDefault() { prevented = true; }, ...details };
        listeners.get(type)?.(event);
        return prevented;
      },
      setAttribute(name, value) { attributes.set(name, String(value)); },
      getAttribute(name) { return attributes.has(name) ? attributes.get(name) : null; },
      focus() { document.activeElement = this; },
      getBoundingClientRect() { return { width: Number.parseFloat(styleValues.get("--paperuss-ai-split-width")) || 420 }; },
      setPointerCapture(id) { this.capture = id; },
      hasPointerCapture(id) { return this.capture === id; },
      releasePointerCapture() { this.capture = null; },
    };
  }
  const button = element();
  const resizer = element();
  const drawer = element();
  drawer.querySelector = selector => selector === "[data-ai-expand]" ? button : resizer;
  const window = {
    innerWidth: viewport,
    localStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null; },
      setItem(key, value) { storage.set(key, value); },
    },
    addEventListener(type, fn) {
      if (!callbacks.has(type)) callbacks.set(type, []);
      callbacks.get(type).push(fn);
    },
    dispatchEvent(event) { for (const fn of callbacks.get(event.type) || []) fn(event); },
  };
  const context = vm.createContext({
    window, document, refreshIcons() {},
    Event: class { constructor(type) { this.type = type; } },
    requestAnimationFrame(fn) { frames.push(fn); return frames.length; },
  });
  vm.runInContext(bundle.slice(start, end), context);
  const controller = context.initButterflaiSplitControls(drawer);
  return {
    context, window, document, drawer, button, resizer, controller, storage, styleValues,
    open() { drawer.classList.add("open"); document.body.classList.add("paperuss-ai-open"); controller.sync(); },
    expand() { button.emit("click"); },
    emitWindow(type, details = {}) { window.dispatchEvent({ type, preventDefault() {}, ...details }); },
    flushFrames() { while (frames.length) frames.shift()(); },
    width() { return Number.parseFloat(styleValues.get("--paperuss-ai-split-width")); },
  };
}

test("split widths preserve a usable workspace and respect hard bounds", () => {
  const h = splitHarness();
  const bounds = h.context.butterflaiSplitBounds;
  const clamp = h.context.butterflaiClampSplitWidth;
  assert.equal(bounds(1440).max, 850);
  assert.equal(bounds(1024).max, 504);
  assert.equal(bounds(961).max, 441);
  assert.equal(clamp(900, 1024), 504);
  assert.equal(clamp(100, 1440), 320);
  assert.equal(clamp(NaN, 1440), 420);
});

test("floating and split modes update the workspace and accessible controls independently", () => {
  const h = splitHarness();
  h.open();
  assert.equal(h.document.body.classList.contains("paperuss-ai-split-view"), false);
  assert.equal(h.button.getAttribute("aria-pressed"), "false");
  assert.equal(h.resizer.tabIndex, -1);
  h.expand();
  assert.equal(h.document.body.classList.contains("paperuss-ai-split-view"), true);
  assert.equal(h.width(), 420);
  assert.equal(h.button.getAttribute("aria-pressed"), "true");
  assert.equal(h.button.getAttribute("aria-label"), "Exit split view");
  assert.equal(h.resizer.getAttribute("aria-hidden"), "false");
  assert.equal(h.resizer.getAttribute("aria-valuenow"), "420");
  assert.equal(h.resizer.tabIndex, 0);
  h.expand();
  assert.equal(h.document.body.classList.contains("paperuss-ai-split-view"), false);
  assert.equal(h.styleValues.has("--paperuss-ai-split-width"), false);
  assert.equal(h.resizer.getAttribute("aria-hidden"), "true");
  assert.equal(h.button.getAttribute("aria-pressed"), "false");
});

test("keyboard and pointer resizing clamp, save, and clean up correctly", () => {
  const h = splitHarness({ viewport: 1024 });
  h.open(); h.expand();
  assert.equal(h.resizer.emit("keydown", { key: "Home" }), true);
  assert.equal(h.width(), 320);
  h.resizer.emit("keydown", { key: "ArrowLeft" });
  h.resizer.emit("keydown", { key: "ArrowLeft", shiftKey: true });
  assert.equal(h.width(), 370);
  h.resizer.emit("keydown", { key: "End" });
  assert.equal(h.width(), 504);
  assert.equal(h.storage.get("paperuss.ai.splitWidth.v1"), "504");
  assert.equal(h.resizer.getAttribute("aria-valuemax"), "504");
  h.resizer.emit("dblclick");
  assert.equal(h.width(), 420);
  h.resizer.emit("pointerdown", { button: 0, isPrimary: true, pointerId: 7, clientX: 600 });
  assert.equal(h.document.body.style.cursor, "col-resize");
  assert.equal(h.document.body.style.userSelect, "none");
  h.emitWindow("pointermove", { pointerId: 8, clientX: 400 });
  assert.equal(h.width(), 420, "a different pointer must not resize the drawer");
  h.emitWindow("pointermove", { pointerId: 7, clientX: 400 });
  assert.equal(h.width(), 504);
  h.emitWindow("pointercancel", { pointerId: 7 });
  assert.equal(h.document.body.style.cursor, "crosshair");
  assert.equal(h.document.body.style.userSelect, "text");
  assert.equal(h.resizer.classList.contains("active"), false);
  assert.equal(h.storage.get("paperuss.ai.splitWidth.v1"), "504");
  h.flushFrames();
});

test("narrow screens use an overlay and restore the preferred width when space returns", () => {
  const h = splitHarness({ stored: "760" });
  h.open(); h.expand();
  assert.equal(h.width(), 760);
  h.resizer.focus();
  h.window.innerWidth = 1024;
  h.emitWindow("resize");
  assert.equal(h.width(), 504);
  assert.equal(h.storage.get("paperuss.ai.splitWidth.v1"), "760", "temporary clamping must not overwrite the preference");
  h.window.innerWidth = 820;
  h.emitWindow("resize");
  assert.equal(h.document.body.classList.contains("paperuss-ai-split-view"), false);
  assert.equal(h.styleValues.has("--paperuss-ai-split-width"), false);
  assert.equal(h.resizer.tabIndex, -1);
  assert.equal(h.document.activeElement, h.button);
  assert.equal(h.button.getAttribute("aria-label"), "Restore floating view");
  assert.equal(h.button.getAttribute("aria-pressed"), "true");
  h.window.innerWidth = 1440;
  h.emitWindow("resize");
  assert.equal(h.document.body.classList.contains("paperuss-ai-split-view"), true);
  assert.equal(h.width(), 760);
  h.flushFrames();
});

test("invalid saved widths fall back to the default", () => {
  for (const stored of ["invalid", "", "0", "10000", "Infinity"]) {
    const h = splitHarness({ stored });
    h.open(); h.expand();
    assert.equal(h.width(), 420, `invalid stored width: ${stored}`);
  }
});

test("opening the drawer does not silently apply a normal response to selected text", () => {
  assert.match(bundle, /!isInline && options\.applyToSelection === true && !options\.skipAutoApply/);
  assert.match(bundle, /role="separator"[^>]*aria-orientation="vertical"/);
  assert.match(bundle, /data-ai-expand[^>]*aria-pressed="false"/);
});

test("crossing the overlay breakpoint cancels a live drag and restores styles", () => {
  const h = splitHarness();
  h.open(); h.expand();
  h.resizer.emit("pointerdown", { button: 0, isPrimary: true, pointerId: 5, clientX: 1000 });
  h.emitWindow("pointermove", { pointerId: 5, clientX: 900 });
  assert.equal(h.width(), 520);
  h.window.innerWidth = 820;
  h.emitWindow("resize");
  assert.equal(h.document.body.classList.contains("paperuss-ai-split-view"), false);
  assert.equal(h.resizer.classList.contains("active"), false);
  assert.equal(h.document.body.style.cursor, "crosshair");
  assert.equal(h.document.body.style.userSelect, "text");
  assert.equal(h.storage.get("paperuss.ai.splitWidth.v1"), "520");
  h.window.innerWidth = 1440;
  h.emitWindow("resize");
  assert.equal(h.width(), 520);
});
