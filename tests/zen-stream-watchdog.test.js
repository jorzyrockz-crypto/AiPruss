const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// The Zen stream watchdog.
//
// A dead stream host can accept the TCP connection and then send nothing:
// no error event, no audio - the player hung at "loading" forever, because
// the only recovery path was the audio element's native "error" event.
// The fix arms a timer when a stream starts (and again when the alternate
// endpoint is tried): if no data has arrived by then, it dispatches a
// synthetic "error" so the existing handler runs its exact recovery path
// (alternate once, then skip). These tests run the real helper methods out
// of bundle-10 in a vm with stubbed timers, and pin the wiring statically.

const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

function loadWatchdog(overrides = {}) {
  const start = EDITOR.indexOf("    _armStreamWatchdog(track, el) {");
  assert.ok(start > 0, "the watchdog helpers must exist");
  const end = EDITOR.indexOf("    getAllTracks() {", start);
  assert.ok(end > start, "the helpers must sit directly before getAllTracks");
  const src = EDITOR.slice(start, end);
  const timers = new Map();
  const cleared = [];
  let nextId = 1;
  const ctx = {
    console: { warn: () => {} },
    setTimeout: (fn, ms) => { const id = nextId++; timers.set(id, { fn, ms }); return id; },
    clearTimeout: (id) => { cleared.push(id); timers.delete(id); },
    Event: class Event { constructor(type) { this.type = type; } },
  };
  vm.createContext(ctx);
  vm.runInContext("this.PLAYER = {\n" + src + "\n};", ctx);
  const player = Object.assign(ctx.PLAYER, {
    currentTrack: null,
    audioEl: null,
    isPlaying: false,
    playbackState: "idle",
    _streamWatchdogTimer: null,
    _streamWatchdogMs: 15000,
  }, overrides);
  return { player, timers, cleared };
}

function scenario(overrides = {}) {
  const h = loadWatchdog(overrides);
  const dispatched = [];
  const track = { id: "drone-zone", url: "https://ice5.somafm.com/dronezone-128-mp3", type: "stream" };
  const el = { readyState: 0, dispatchEvent: (e) => dispatched.push(e) };
  Object.assign(h.player, { currentTrack: track, audioEl: el, isPlaying: true, playbackState: "loading" });
  h.player._armStreamWatchdog(track, el);
  return { ...h, track, el, dispatched };
}

function fire(h) {
  assert.equal(h.timers.size, 1, "exactly one watchdog timer must be pending");
  const entry = [...h.timers.values()][0];
  h.timers.clear();
  entry.fn();
}

// ------------------------------------------------------ the happy recovery ---

test("a silent stream dispatches a synthetic error after the timeout", () => {
  const h = scenario();
  const entry = [...h.timers.values()][0];
  assert.equal(entry.ms, 15000, "the watchdog waits 15 seconds for data");
  assert.equal(h.dispatched.length, 0, "nothing fires before the timeout");
  fire(h);
  assert.equal(h.dispatched.length, 1);
  assert.equal(h.dispatched[0].type, "error", "the synthetic event must be the native error the handler listens for");
  assert.equal(h.player._streamWatchdogTimer, null, "the timer is consumed when it fires");
});

test("the custom window is respected", () => {
  const h = scenario({ _streamWatchdogMs: 5000 });
  h.player._armStreamWatchdog(h.player.currentTrack, h.player.audioEl);
  const entry = [...h.timers.values()][0];
  assert.equal(entry.ms, 5000);
});

// ------------------------------------------------------------- the guards ---

test("a switched track, paused player, or flowing element disarms the recovery", () => {
  const variants = [
    ["track switched", (s) => { s.player.currentTrack = { id: "other" }; }],
    ["element replaced", (s) => { s.player.audioEl = { readyState: 0, dispatchEvent: () => {} }; }],
    ["not playing", (s) => { s.player.isPlaying = false; }],
    ["data is flowing", (s) => { s.el.readyState = 3; }],
    ["element gone", (s) => { s.player.audioEl = null; }],
  ];
  for (const [label, mutate] of variants) {
    const s = scenario();
    mutate(s);
    fire(s);
    assert.equal(s.dispatched.length, 0, "no synthetic error when " + label);
  }
});

test("arming twice leaves a single timer", () => {
  const h = scenario();
  const firstId = [...h.timers.keys()][0];
  h.player._armStreamWatchdog(h.track, h.el);
  assert.equal(h.timers.size, 1, "the stale timer must be cleared, not stacked");
  assert.ok(h.cleared.includes(firstId));
});

test("disarm clears the pending timer", () => {
  const h = scenario();
  h.player._disarmStreamWatchdog();
  assert.equal(h.player._streamWatchdogTimer, null);
  assert.equal(h.timers.size, 0);
  assert.equal(h.cleared.length, 1);
});

// ------------------------------------------------------- the static wiring ---

test("playTrack arms the watchdog when a stream starts", () => {
  assert.match(EDITOR, /this\.audioEl\.play\(\)\.catch\(e => console\.warn\("Stream play err:", e\)\);[\r\n]+        this\.isPlaying = true;[\r\n]+        this\._armStreamWatchdog\(track, this\.audioEl\);/);
});

test("the alternate retry re-arms the watchdog", () => {
  assert.match(EDITOR, /el\.play\(\)\.catch\(\(\) => \{\}\);[\r\n]+                  this\._armStreamWatchdog\(track, el\);/);
});

test("init disarms on the data-flowing events, registered before the error listener", () => {
  const canplay = EDITOR.indexOf('addEventListener("canplay"');
  const playing = EDITOR.indexOf('addEventListener("playing"');
  const err = EDITOR.indexOf('this.audioEl.addEventListener("error"');
  assert.ok(canplay > 0 && playing > canplay && err > playing,
    "canplay and playing must disarm, and both listeners must be registered");
  assert.match(EDITOR, /addEventListener\("canplay", \(\) => this\._disarmStreamWatchdog\(\)\);/);
  assert.match(EDITOR, /addEventListener\("playing", \(\) => this\._disarmStreamWatchdog\(\)\);/);
});

test("the watchdog reuses the error path instead of duplicating recovery", () => {
  const start = EDITOR.indexOf("    _armStreamWatchdog(track, el) {");
  const end = EDITOR.indexOf("    getAllTracks() {", start);
  const body = EDITOR.slice(start, end);
  assert.ok(body.includes('el.dispatchEvent(new Event("error"))'), "recovery is one synthetic error away");
  assert.ok(body.includes("if (this._streamWatchdogTimer) clearTimeout(this._streamWatchdogTimer);"));
  assert.ok(body.includes("this.currentTrack !== track || this.audioEl !== el"),
    "the stale-attempt guard must mirror the alternate retry's");
  assert.ok(body.includes("readyState >= 3"));
  assert.ok(body.includes("this._streamWatchdogMs || 15000"));
  assert.ok(!body.includes("altUrl"), "alternate/skip logic stays owned by the error handler");
});

test("the player state ships the watchdog fields", () => {
  assert.match(EDITOR, /_altRetryUrl: null,\n    _streamWatchdogTimer: null,\n    _streamWatchdogMs: 15000,/);
});
