const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// ButterflAI knows the house player. "play music" used to reach the model,
// which answered with advice about streaming apps it cannot reach - while the
// Zen Sanctuary stream player sat right there in the same app. These tests
// load the real intent matcher and runner out of bundle-13 into a vm with a
// stubbed playlist, so the matching rules and the honesty of the replies are
// what gets pinned. Playback goes through the existing playlist API only, so
// paperuss_zen_track_idx keeps exactly one writer.

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

const PRESETS = [
  { id: "lofi-stream", title: "Lofi Study Beats 24/7", source: "Lofi Radio" },
  { id: "classical-kusc", title: "Classical Sanctuary", source: "KUSC Classical" },
  { id: "drone-zone", title: "Deep Space Ambient Drone", source: "SomaFM DroneZone" },
  { id: "cozy-jazz", title: "Cozy Coffeehouse Jazz", source: "Radio Swiss Jazz" },
  { id: "rain-lofi", title: "Downtempo Chill Lounge", source: "SomaFM Groove Salad" },
  { id: "n5md-ambient", title: "Emotional Ambient & Piano", source: "SomaFM n5MD" },
  { id: "christmas-lounge", title: "Christmas Lounge", source: "SomaFM Christmas Lounge" },
];

function load(playlist) {
  const start = BUNDLE.indexOf("  const MUSIC_STATION_KEYWORDS = [");
  assert.ok(start > 0, "music intent helpers not found");
  const end = BUNDLE.indexOf("function submitCurrentPrompt(){", start);
  assert.ok(end > start, "the dispatch must sit after the helpers");
  const src = BUNDLE.slice(start, end).replace(/\r/g, "");
  const ctx = { window: playlist === null ? {} : { paperussZenPlaylist: playlist } };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.INTENT = paperussMusicIntent; this.RUN = paperussRunMusicIntent;", ctx);
  return { INTENT: ctx.INTENT, RUN: ctx.RUN };
}

function stubPlaylist(overrides = {}) {
  const calls = { play: [], pause: 0, next: 0, prev: 0 };
  const pl = {
    presets: PRESETS,
    currentIndex: 2,
    currentTrack: null,
    isPlaying: false,
    getAllTracks() {
      return this.presets;
    },
    playTrack(t) {
      calls.play.push(t);
      this.currentTrack = t;
      this.isPlaying = true;
    },
    pause() {
      calls.pause++;
      this.isPlaying = false;
    },
    next() {
      calls.next++;
    },
    prev() {
      calls.prev++;
    },
  };
  return Object.assign(pl, overrides, { calls });
}

// ------------------------------------------------------------- matching ---

// Objects built inside the vm realm have a different prototype, so strict
// deepEqual would fail on identity rather than content (the prose.test.js
// pitfall). Compare through a JSON round trip.
const sameIntent = (got, action, query) => {
  assert.equal(got && got.action, action);
  assert.equal(got ? got.query : undefined, query);
};

test("plain play-music commands match, with punctuation tolerated", () => {
  const { INTENT } = load(stubPlaylist());
  sameIntent(INTENT("play music"), "play", "");
  sameIntent(INTENT("Play the music."), "play", "");
  sameIntent(INTENT("play music!"), "play", "");
  sameIntent(INTENT("please start some music"), "play", "");
  sameIntent(INTENT("resume the music"), "play", "");
});

test("questions stay with the model, never the mixer", () => {
  const { INTENT } = load(stubPlaylist());
  assert.equal(INTENT("can you play music?"), null);
  assert.equal(INTENT("how do I play music?"), null);
  assert.equal(INTENT("what music should I play?"), null);
  assert.equal(INTENT("play music?"), null, "a trailing question mark makes it a question");
});

test("stop and pause commands match on the object, not the verb alone", () => {
  const { INTENT } = load(stubPlaylist());
  sameIntent(INTENT("stop music"), "stop");
  sameIntent(INTENT("pause the music"), "stop");
  sameIntent(INTENT("stop the radio"), "stop");
  assert.equal(INTENT("stop"), null, "a bare verb is not a command");
  assert.equal(INTENT("play"), null);
});

test("named stations match through the generic play pattern", () => {
  const { INTENT } = load(stubPlaylist());
  sameIntent(INTENT("play jazz"), "play", "jazz");
  sameIntent(INTENT("play some lofi"), "play", "lofi");
  sameIntent(INTENT("play drone zone"), "play", "drone zone");
});

test("the /music slash form covers play, stop, skip, and station names", () => {
  const { INTENT } = load(stubPlaylist());
  sameIntent(INTENT("/music"), "play", "");
  sameIntent(INTENT("/MUSIC stop"), "stop");
  sameIntent(INTENT("/music jazz"), "play", "jazz");
  sameIntent(INTENT("/music next"), "next");
  sameIntent(INTENT("/music prev"), "prev");
});

// ---------------------------------------------------------------- running ---

test("a bare play command resumes the saved station", () => {
  const pl = stubPlaylist({ currentIndex: 4 });
  const { RUN } = load(pl);
  const reply = RUN({ action: "play", query: "" });
  assert.equal(pl.calls.play.length, 1);
  assert.equal(pl.calls.play[0].id, "rain-lofi");
  assert.match(reply, /Starting Downtempo Chill Lounge/);
});

test("a current track wins over the saved index when resuming", () => {
  const pl = stubPlaylist({ currentTrack: PRESETS[1] });
  const { RUN } = load(pl);
  RUN({ action: "play", query: "" });
  assert.equal(pl.calls.play[0].id, "classical-kusc");
});

test("station names resolve by keyword, longest match first", () => {
  const runWith = (query) => {
    const pl = stubPlaylist();
    load(pl).RUN({ action: "play", query });
    assert.equal(pl.calls.play.length, 1, "the runner must start exactly one track for " + query);
    return pl.calls.play[0].id;
  };
  assert.equal(runWith("jazz"), "cozy-jazz");
  assert.equal(runWith("christmas lounge"), "christmas-lounge", "the longer keyword must win over 'chill lounge'");
  assert.equal(runWith("chill lounge"), "rain-lofi");
  assert.equal(runWith("dronezone"), "drone-zone");
});

test("an unknown station name answers honestly and starts nothing", () => {
  const pl = stubPlaylist();
  const { RUN } = load(pl);
  const reply = RUN({ action: "play", query: "reggae" });
  assert.equal(pl.calls.play.length, 0);
  assert.match(reply, /do not know a station called "reggae"/);
  assert.match(reply, /Christmas Lounge/, "the reply lists what the house player actually carries");
});

test("stop pauses only when something is playing, and says so when nothing is", () => {
  const playing = stubPlaylist({ isPlaying: true });
  let reply = load(playing).RUN({ action: "stop" });
  assert.equal(playing.calls.pause, 1);
  assert.match(reply, /Paused/);
  const idle = stubPlaylist();
  reply = load(idle).RUN({ action: "stop" });
  assert.equal(idle.calls.pause, 0);
  assert.match(reply, /Nothing is playing/);
});

test("skip and previous go through the playlist API and name the new station", () => {
  const pl = stubPlaylist({ currentTrack: PRESETS[3] });
  const { RUN } = load(pl);
  const reply = RUN({ action: "next" });
  assert.equal(pl.calls.next, 1);
  assert.match(reply, /Now playing: Cozy Coffeehouse Jazz/);
  const pl2 = stubPlaylist({ currentTrack: PRESETS[0] });
  load(pl2).RUN({ action: "prev" });
  assert.equal(pl2.calls.prev, 1);
});

test("a build without the player says so instead of pretending", () => {
  const { RUN } = load(null);
  const reply = RUN({ action: "play", query: "" });
  assert.match(reply, /not available in this build/);
});

// ------------------------------------------------------------ wiring pins ---

test("the composer dispatches the intent before any model call", () => {
  assert.ok(BUNDLE.includes("const musicIntent = paperussMusicIntent(text);"));
  const dispatchAt = BUNDLE.indexOf("const musicIntent = paperussMusicIntent(text);");
  const citeAt = BUNDLE.indexOf('if (text.toLowerCase().startsWith("/cite")) {');
  assert.ok(dispatchAt > 0 && citeAt > dispatchAt, "the music intent must be checked before /cite and the model fallback");
  assert.ok(BUNDLE.includes('const musicReplyText = paperussRunMusicIntent(musicIntent);'));
  // The started-station reply carries its own mini player card.
  assert.ok(BUNDLE.includes('paperussMusicMiniCard(musicReplyTrack)'), "the reply carries a mini player card");
});

test("the empty state offers the capability as a starter chip", () => {
  assert.ok(BUNDLE.includes('data-starter-prompt="play music"'));
});

test("the intent layer never writes the saved track index itself", () => {
  const start = BUNDLE.indexOf("  const MUSIC_STATION_KEYWORDS = [");
  const end = BUNDLE.indexOf("function submitCurrentPrompt(){", start);
  const src = BUNDLE.slice(start, end);
  assert.ok(!src.includes("paperuss_zen_track_idx"), "playTrack remains the single writer of the saved index");
});