const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Notifications, unified. The app shipped three disconnected surfaces: a real
// toast renderer, a self-recursive wrapper that shadowed it (every toast call
// recursed to a stack overflow and re-threw), and a notification center that
// updates and what's-new never used. These tests pin the unification: one toast
// implementation with dedupe, center-routed update notices, and a once-per-
// release what's-new gate driven by the same center.

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

// ------------------------------------------------------------ toast layer ---

function makeEl(tag) {
  const el = {
    tagName: tag,
    className: "",
    style: {},
    dataset: {},
    attrs: {},
    children: [],
    textContent: "",
    _listeners: {},
    setAttribute(k, v) {
      this.attrs[k] = v;
    },
    getAttribute(k) {
      return this.attrs[k];
    },
    appendChild(ch) {
      this.children.push(ch);
      ch._parent = this;
      return ch;
    },
    remove() {
      this._removed = true;
      if (this._parent) this._parent.children = this._parent.children.filter((c) => c !== this);
    },
    addEventListener(ev, fn) {
      (this._listeners[ev] = this._listeners[ev] || []).push(fn);
    },
    querySelector(sel) {
      if (sel === ".toast-message") return this.children.find((c) => c.className === "toast-message") || null;
      if (sel === ".toast-action") return this.children.find((c) => c.className === "toast-action") || null;
      return null;
    },
    querySelectorAll(sel) {
      if (sel !== ".toast") return [];
      return this.children.filter((c) => String(c.className).split(/\s+/).includes("toast"));
    },
  };
  el.classList = {
    contains: (c) => String(el.className).split(/\s+/).includes(c),
    add: (c) => {
      if (!el.classList.contains(c)) el.className = (el.className + " " + c).trim();
    },
    remove: (c) => {
      el.className = String(el.className).split(/\s+/).filter((x) => x && x !== c).join(" ");
    },
  };
  return el;
}

function loadToast() {
  const start = BUNDLE.indexOf("function toast(msg, action, options = {})");
  assert.ok(start > 0, "the real toast renderer must exist");
  const end = BUNDLE.indexOf("function toastError", start);
  assert.ok(end > start, "toastError must follow the renderer");
  const src = BUNDLE.slice(start, end).replace(/\r/g, "");
  const container = makeEl("div");
  const timers = { set: 0, clear: 0 };
  const ctx = {
    document: {
      getElementById: (id) => (id === "toast-container" ? container : null),
      createElement: (tag) => makeEl(tag),
    },
    appSettings: { notifToasts: true },
    inferToastTone: () => "info",
    setTimeout: (fn, ms) => {
      timers.set++;
      return timers.set;
    },
    clearTimeout: () => {
      timers.clear++;
    },
  };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.TOAST = toast;", ctx);
  return { toast: ctx.TOAST, container, timers };
}

test("there is exactly one toast implementation and the recursive wrapper is gone", () => {
  const defs = BUNDLE.match(/function toast\(/g) || [];
  assert.equal(defs.length, 1, "a second definition shadows the first and breaks every call");
  assert.ok(!BUNDLE.includes("function toast(m) {"), "the self-recursive wrapper must stay deleted");
  assert.ok(BUNDLE.includes("window.toast = (...args) => toast(...args);"), "window.toast must still expose the real one");
});

test("an identical message refreshes the visible toast instead of stacking", () => {
  const { toast, container, timers } = loadToast();
  const first = toast("Saved", null, {});
  assert.equal(container.children.length, 1);
  const setAfterFirst = timers.set;
  const again = toast("Saved", null, {});
  assert.equal(container.children.length, 1, "no duplicate toast");
  assert.equal(again, first, "the refresh returns the visible toast");
  assert.ok(timers.set > setAfterFirst, "the re-armed timer is a new setTimeout");
});

test("the same text in a different tone still stacks (they are different notices)", () => {
  const { toast, container } = loadToast();
  toast("Saved", null, {});
  toast("Saved", null, { tone: "warning" });
  assert.equal(container.children.length, 2);
});

test("the action button runs the action and clears the auto-dismiss timer", () => {
  const { toast, timers } = loadToast();
  let acted = false;
  const t = toast("Deleted 3 notes", () => {
    acted = true;
  }, { actionLabel: "Undo" });
  const btn = t.querySelector(".toast-action");
  assert.ok(btn, "an action toast carries its button");
  assert.equal(btn.textContent, "Undo");
  const clearBefore = timers.clear;
  btn.onclick();
  assert.equal(acted, true);
  assert.ok(timers.clear > clearBefore, "clicking cancels the auto-dismiss");
});

// ------------------------------------------------------- center behavior ---

function loadCenter() {
  const start = BUNDLE.indexOf("function notificationCategoryEnabled");
  assert.ok(start > 0, "notification center not found");
  const end = BUNDLE.indexOf("function markNotificationRead", start);
  assert.ok(end > start);
  const src = BUNDLE.slice(start, end).replace(/\r/g, "");
  const state = { saved: 0, badge: 0, panel: 0, uid: 0 };
  const ctx = {
    appNotifications: [],
    appSettings: { notifGroupSimilar: true },
    notificationCategory: (n) => (n && n.category) || "system",
    uid: () => "nid-" + ++state.uid,
    saveNotifications: () => state.saved++,
    updateNotifBadge: () => state.badge++,
    renderNotifPanel: () => state.panel++,
  };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.ADD = addNotification; this.NORM = normalizeNotification;", ctx);
  return { ctx, state, ADD: ctx.ADD, NORM: ctx.NORM };
}

test("similar notifications group and count instead of piling up", () => {
  const { ctx, ADD } = loadCenter();
  ADD({ category: "sync", title: "Sync finished", text: "first" });
  assert.equal(ctx.appNotifications.length, 1);
  ADD({ category: "sync", title: "Sync finished", text: "second" });
  assert.equal(ctx.appNotifications.length, 1, "grouped within the five-minute window");
  assert.equal(ctx.appNotifications[0].count, 2);
  assert.equal(ctx.appNotifications[0].read, false, "a new arrival re-opens the group");
  ADD({ category: "sync", title: "Sync failed", text: "other" });
  assert.equal(ctx.appNotifications.length, 2);
});

test("a group older than the window starts a new entry", () => {
  const { ctx, ADD } = loadCenter();
  ADD({ category: "sync", title: "Sync finished" });
  ctx.appNotifications[0].time -= 400000;
  ADD({ category: "sync", title: "Sync finished" });
  assert.equal(ctx.appNotifications.length, 2);
});

test("a disabled category is respected, and force overrides it", () => {
  const { ctx, ADD } = loadCenter();
  ctx.appSettings.notifSystem = false;
  assert.equal(ADD({ category: "system", title: "quiet" }), null);
  assert.equal(ctx.appNotifications.length, 0);
  const forced = ADD({ category: "system", title: "update ready", force: true });
  assert.ok(forced, "an update notice must not be silenced by the category toggle");
  assert.equal(ctx.appNotifications.length, 1);
});

// ---------------------------------------------------------- update + news ---

function loadWhatsNew() {
  const start = BUNDLE.indexOf('const PAPERUSS_APP_VERSION = "60.2.0";');
  assert.ok(start > 0, "the changelog block must exist");
  const end = BUNDLE.indexOf("function showPwaUpdateReady", start);
  assert.ok(end > start);
  const src = BUNDLE.slice(start, end).replace(/\r/g, "");
  const store = new Map();
  const captured = { notif: [], toast: [], panel: 0 };
  const ctx = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
    addNotification: (n) => captured.notif.push(n),
    toast: (...args) => captured.toast.push(args),
    setNotifPanelOpen: () => captured.panel++,
  };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.MAYBE = paperussMaybeShowWhatsNew; this.MARK = paperussMarkWhatsNewSeen; this.LOG = PAPERUSS_CHANGELOG; this.KEY = PAPERUSS_SEEN_VERSION_KEY; this.VERSION = PAPERUSS_APP_VERSION;", ctx);
  return { ctx, store, captured, MAYBE: ctx.MAYBE, MARK: ctx.MARK, LOG: ctx.LOG, KEY: ctx.KEY, VERSION: ctx.VERSION };
}

test("the first run of a version shows what's new through the center, without marking it seen", () => {
  const { captured, store, KEY, VERSION, MAYBE, MARK } = loadWhatsNew();
  const entry = MAYBE();
  assert.ok(entry, "a fresh install sees the changelog");
  assert.equal(entry.version, VERSION);
  assert.equal(captured.notif.length, 1);
  assert.equal(captured.notif[0].title, "What's new in " + VERSION);
  assert.equal(captured.notif[0].force, true);
  assert.equal(captured.notif[0].groupKey, "whats-new-" + VERSION);
  assert.equal(captured.toast.length, 1);
  assert.equal(captured.toast[0][2].actionLabel, "See what's new");
  assert.equal(typeof captured.toast[0][1], "function", "the toast carries an action");
  assert.equal(store.get(KEY), undefined, "displaying is not reading");
  MARK();
  assert.equal(store.get(KEY), VERSION, "opening the center marks the release seen");
});

test("the notice re-asks every boot until the center is opened, then stays quiet", () => {
  const { captured, MAYBE, MARK } = loadWhatsNew();
  MAYBE();
  MAYBE();
  assert.equal(captured.notif.length, 2, "a dismissed toast is not a read");
  MARK();
  assert.equal(MAYBE(), null);
  assert.equal(captured.notif.length, 2, "no notice after the center has been opened");
});

test("the changelog is honest: every entry carries a date, headline, and items", () => {
  const { LOG } = loadWhatsNew();
  assert.ok(Array.isArray(LOG) && LOG.length > 0);
  LOG.forEach((entry) => {
    assert.match(entry.version, /^\d+\.\d+\.\d+$/);
    assert.ok(entry.date && entry.headline && Array.isArray(entry.items) && entry.items.length);
  });
});

test("update notices and offline warnings route through the center", () => {
  const updateAt = BUNDLE.indexOf("function showPwaUpdateReady");
  const updateBody = BUNDLE.slice(updateAt, BUNDLE.indexOf("function pwaOfflineSetupWarning", updateAt));
  assert.ok(updateBody.includes("addNotification({"), "update-ready lands in the center");
  assert.ok(updateBody.includes('groupKey: "pwa-update-ready"'));
  assert.ok(updateBody.includes("paperussApplyPwaUpdateNow()"), "the toast action reloads onto the update");
  assert.ok(updateBody.includes('actionLabel: "Reload now"'));
  assert.ok(updateBody.includes("close all AiPruss tabs and reopen"), "the classic flow is still offered in words");
  const warnAt = BUNDLE.indexOf("function pwaOfflineSetupWarning");
  const warnBody = BUNDLE.slice(warnAt, BUNDLE.indexOf("function watchPwaWorker", warnAt));
  assert.ok(warnBody.includes("addNotification({"), "offline warnings land in the center");
  assert.ok(warnBody.includes('groupKey: "pwa-offline-warning"'));
});

test("opening the notification center marks the release seen", () => {
  const at = BUNDLE.indexOf("function setNotifPanelOpen");
  assert.ok(at > 0, "the center opener must exist");
  const body = BUNDLE.slice(at, at + 700);
  assert.match(body, /if\(open\)paperussMarkWhatsNewSeen\(\);/);
});

test("the what's-new gate runs once at boot, after settings load", () => {
  const calls = BUNDLE.match(/paperussMaybeShowWhatsNew\(\)/g) || [];
  assert.equal(calls.length, 2, "definition plus one boot step");
  const bootAt = BUNDLE.indexOf("await v4563BootStep('showWhatsNew'");
  const settingsAt = BUNDLE.indexOf("await v4563BootStep('loadSettings'");
  assert.ok(bootAt > settingsAt, "the gate runs after settings are restored");
});
test("the update can be applied without closing tabs, opt-in only", () => {
  const at = BUNDLE.indexOf("function paperussApplyPwaUpdateNow");
  assert.ok(at > 0, "the apply-now helper must exist");
  const body = BUNDLE.slice(at, BUNDLE.indexOf("function showPwaUpdateReady", at));
  assert.ok(body.includes('postMessage({ type: "PAPERUSS_APPLY_UPDATE" })'), "it messages the waiting worker");
  assert.ok(body.includes("window.location.reload()"), "and reloads onto the new shell");
  assert.ok(body.includes("close all AiPruss tabs and reopen instead"), "no waiting worker falls back to the classic flow");
  const menuAt = BUNDLE.indexOf("const menuPwaUpdate = panel.querySelector");
  assert.ok(menuAt > 0, "the menu entry must exist");
  const menuBody = BUNDLE.slice(menuAt, menuAt + 300);
  assert.ok(menuBody.includes("paperussApplyPwaUpdateNow()"), "the menu button applies the update");
  assert.ok(!menuBody.includes("close all AiPruss tabs and reopen to use the update"), "the old guidance toast is gone");
});

// --------------------------------------------- what's new, clicked in center ---

function loadWhatsNewCenter() {
  const start = BUNDLE.indexOf('const PAPERUSS_APP_VERSION = "60.2.0";');
  assert.ok(start > 0, "the changelog block must exist");
  const end = BUNDLE.indexOf("function showPwaUpdateReady", start);
  assert.ok(end > start);
  const src = BUNDLE.slice(start, end).replace(/\r/g, "");

  // The real panel delegation line, verbatim, wired to the same context so a
  // click on a whats-new notice runs the real dialog code.
  const clickAt = BUNDLE.indexOf("panel.onclick=e=>{");
  assert.ok(clickAt > 0, "the panel delegation must exist");
  const clickSrc = BUNDLE.slice(clickAt, BUNDLE.indexOf("\n", clickAt)).replace(/\r/g, "");

  const store = new Map();
  const captured = { notif: [], toast: [], read: [], docAdd: [], docRemove: [] };
  const body = makeEl("body");
  const ctx = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
    esc: (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
    addNotification: (n) => {
      // normalizeNotification assigns ids; the stub must too, or the panel
      // delegation cannot find the notice it is clicking.
      const item = Object.assign({ id: "wn-" + (captured.notif.length + 1) }, n);
      captured.notif.push(item);
      return item;
    },
    toast: (...args) => captured.toast.push(args),
    setNotifPanelOpen: () => {},
    panel: {},
    appNotifications: [],
    markNotificationRead: (id, read) => {
      captured.read.push([id, read]);
      const n = ctx.appNotifications.find((x) => String(x.id) === String(id));
      if (n) n.read = !!read;
    },
    dismissNotification: () => { captured.read.push(["DISMISS"]); },
    window: { open: () => { captured.opened = (captured.opened || 0) + 1; } },
    location: {},
    document: {
      body,
      getElementById: (id) => body.children.find((c) => c.id === id) || null,
      createElement: (tag) => {
        const el = makeEl(tag);
        // The dialog looks its buttons up by id inside the overlay it just
        // built; hand back stable stubs so the listeners are real.
        el.querySelector = (sel) => {
          el._qs = el._qs || {};
          if (!el._qs[sel]) el._qs[sel] = makeEl("button");
          return el._qs[sel];
        };
        return el;
      },
      addEventListener: (ev, fn, cap) => captured.docAdd.push([ev, fn, cap]),
      removeEventListener: (ev, fn) => captured.docRemove.push([ev, fn]),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(src + "\n" + clickSrc + "\nthis.MAYBE = paperussMaybeShowWhatsNew; this.SHOW = paperussShowWhatsNewDialog; this.FIRE = panel.onclick; this.VERSION = PAPERUSS_APP_VERSION; this.KEY = PAPERUSS_SEEN_VERSION_KEY;", ctx);
  return { ctx, captured, store, body, MAYBE: ctx.MAYBE, SHOW: ctx.SHOW, FIRE: ctx.FIRE, VERSION: ctx.VERSION, KEY: ctx.KEY };
}

function clickRow(h, dataset, extra = {}) {
  const map = Object.assign({
    "[data-notif-dismiss]": null,
    "[data-notif-action]": dataset.action ? { dataset: { notifAction: dataset.action, notifUrl: dataset.url || "" } } : null,
    "[data-notif-read]": dataset.read ? { dataset: { notifRead: dataset.read } } : null,
    "button,select": null,
  }, extra);
  h.FIRE({ stopPropagation: () => {}, target: { closest: (sel) => (sel in map ? map[sel] : null) } });
}

test("clicking the whats-new notice in the center opens the release notes, for real", () => {
  const h = loadWhatsNewCenter();
  const entry = h.MAYBE();
  assert.ok(entry, "a fresh version notifies");
  const notif = h.captured.notif[0];
  assert.equal(typeof notif.action, "function", "the notice carries the dialog as its action");
  assert.equal(notif.actionLabel, "See what's new");

  // Simulate the click on the action row, exactly as the panel delegates it.
  h.ctx.appNotifications.push(notif);
  clickRow(h, { action: notif.id });
  assert.deepEqual(h.captured.read, [[notif.id, true]], "the click marks the notice read");
  const overlay = h.body.children.find((c) => c.id === "paperussWhatsNewOverlay");
  assert.ok(overlay, "the release-notes overlay is on the page");
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    assert.ok(overlay.innerHTML.includes("What's new in " + entry.version), "the overlay names the version");
  assert.ok(overlay.innerHTML.includes(esc(entry.headline)), "the headline is rendered");
  entry.items.forEach((item) => {
    assert.ok(overlay.innerHTML.includes(esc(item)), "an item is rendered: " + item.slice(0, 40));
  });
  assert.equal(h.store.get(h.KEY), h.VERSION, "seeing the notes marks the release read");
});

test("the whats-new dialog closes by Escape, backdrop, and both buttons", () => {
  const h = loadWhatsNewCenter();
  h.MAYBE();
  h.ctx.appNotifications.push(h.captured.notif[0]);
  h.SHOW();
  let overlay = h.body.children.find((c) => c.id === "paperussWhatsNewOverlay");
  assert.ok(overlay, "SHOW opens the overlay");

  // Escape: the keydown listener the dialog registered must close it.
  const key = h.captured.docAdd.find(([ev]) => ev === "keydown");
  assert.ok(key, "a keydown listener is registered");
  key[1]({ key: "Escape", stopPropagation: () => {} });
  assert.ok(!h.body.children.includes(overlay), "Escape closes the overlay");

  // Backdrop click.
  h.SHOW();
  overlay = h.body.children.find((c) => c.id === "paperussWhatsNewOverlay");
  const backdrop = overlay._listeners.click.find((fn) => fn);
  assert.ok(backdrop, "a click listener is registered on the overlay");
  backdrop({ target: overlay });
  assert.ok(!h.body.children.includes(overlay), "a backdrop click closes the overlay");

  // Close button and Got it button.
  h.SHOW();
  overlay = h.body.children.find((c) => c.id === "paperussWhatsNewOverlay");
  overlay._qs["#paperussWhatsNewClose"]._listeners.click[0]();
  assert.ok(!h.body.children.includes(overlay), "the Esc button closes the overlay");
  h.SHOW();
  overlay = h.body.children.find((c) => c.id === "paperussWhatsNewOverlay");
  overlay._qs["#paperussWhatsNewGotIt"]._listeners.click[0]();
  assert.ok(!h.body.children.includes(overlay), "Got it closes the overlay");
});

test("tapping the whole notice row also opens the notes, and URL notices still navigate", () => {
  const h = loadWhatsNewCenter();
  h.MAYBE();
  const notif = h.captured.notif[0];
  h.ctx.appNotifications.push(notif);
  clickRow(h, { read: notif.id });
  assert.ok(h.body.children.some((c) => c.id === "paperussWhatsNewOverlay"), "a row tap runs the function action");

  // A url notice keeps the classic window.open path and never touches the dialog.
  h.ctx.appNotifications.push({ id: "u1", url: "https://example.com/release", action: null });
  clickRow(h, { action: "u1", url: "https://example.com/release" });
  assert.equal(h.captured.opened, 1, "the url action opened a window");
  assert.equal(h.body.children.filter((c) => c.id === "paperussWhatsNewOverlay").length, 1, "no extra dialog for a url notice");
});

test("the center renders and normalizes function actions with their label", () => {
  // normalizeNotification keeps a function action and a string label.
  const normAt = BUNDLE.indexOf("function normalizeNotification");
  const normBody = BUNDLE.slice(normAt, BUNDLE.indexOf("function addNotification", normAt));
  assert.ok(normBody.includes("action:notif.action||null"), "the action survives normalization");
  assert.ok(normBody.includes('actionLabel:typeof notif.actionLabel==="string"?notif.actionLabel:""'), "the label survives normalization");
  // renderNotifItem labels a function action button instead of stringifying it.
  const renderAt = BUNDLE.indexOf("function renderNotifItem");
  const renderBody = BUNDLE.slice(renderAt, BUNDLE.indexOf("function renderNotifPanel", renderAt) > 0 ? BUNDLE.indexOf("function renderNotifPanel", renderAt) : renderAt + 4000);
  assert.ok(renderBody.includes('typeof n.action==="function"?esc(n.actionLabel||"Details"):esc(n.action)'), "a function action renders as its label");
  // And both delegation branches run function actions instead of dead-ending.
  assert.ok(BUNDLE.includes('else{const target=appNotifications.find(x=>String(x.id)===String(id));if(target&&typeof target.action==="function"){try{target.action()}catch(_){}}}return}'), "the action-row branch runs function actions");
  assert.ok(BUNDLE.includes('markNotificationRead(rid,true);const target=appNotifications.find(x=>String(x.id)===String(rid));if(target&&typeof target.action==="function"){try{target.action()}catch(_){}}'), "the row-tap branch runs function actions");
});
