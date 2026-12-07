"use strict";
// The humanizer's two local halves: a detector for the patterns a reader can
// point at, and a profile of the writer's own voice. Both run with no model and
// no network, which is the point — the app must be useful with nothing set up.

const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8").replace(/\r/g, "");

function slice(from, to) {
  const i = BUNDLE.indexOf(from);
  const j = BUNDLE.indexOf(to, i);
  assert.ok(i > 0 && j > i, `could not slice ${from}`);
  return BUNDLE.slice(i, j);
}

const TELLS_SRC = slice("  const TELLS = (function () {", "  window._paperussTells = TELLS;");
const VOICE_SRC = slice("  function voiceSampleLimits()", "  window._paperussVoice =");
const CONTRACT_SRC = slice("  function humanizeContract(opts = {}) {", "  // Facts that a rewrite must not lose");

function load(src, suffix, extra = {}) {
  const ctx = { ...extra };
  vm.createContext(ctx);
  vm.runInContext(src + suffix, ctx);
  return ctx;
}

const T = load(TELLS_SRC, ";this.T = TELLS;").T;
const VOICE = load(VOICE_SRC, ";this.V = {profile: voiceSampleProfile, brief: voiceSampleBrief, limits: voiceSampleLimits};").V;
const V = VOICE;
// The contract reaches the voice brief through the published seam, the way the
// running app does; give the slice that seam.
const contract = load(CONTRACT_SRC, ";this.H = humanizeContract;", { window: { _paperussVoice: VOICE } }).H;

const AI_PROSE = "I'm thrilled to announce that shared drafts are finally here! It's not just a feature; it's a whole new way to collaborate. " +
  "Experts believe this will revolutionise the sector, marking a pivotal moment. At its core, what really matters is trust. " +
  "The team delve into a myriad of options, showcasing their robust and holistic approach. Let that sink in.";

const HUMAN_PROSE = "I spent five days in Lisbon last October. My hotel was up in Alfama, with a lot of stairs between it and everything else. " +
  "My legs felt every one of them, but the views from the top made up for it. The custard tarts at Pasteis de Belem are the famous ones. " +
  "I'd go back, in spring next time, and with better shoes.";

test("the tells that pass through a synonym ban are caught", () => {
  const res = T.analyse(AI_PROSE);
  const ids = res.findings.map((f) => f.id);
  for (const expected of ["not-x-but-y", "one-line-closer", "sounds-deep", "borrowed-authority", "inflation", "shallow-ing", "ai-words"]) {
    assert.ok(ids.includes(expected), `missed ${expected}; found ${ids.join(", ")}`);
  }
});

test("plain human prose raises nothing", () => {
  const res = T.analyse(HUMAN_PROSE);
  assert.equal(res.total, 0, JSON.stringify(res.findings.map((f) => f.id)));
});

test("a clean academic paragraph is not flagged for being academic", () => {
  const res = T.analyse("This study examined the relationship between technostress and teacher turnover intention. " +
    "Data were collected from 214 secondary teachers using a validated instrument. " +
    "The results suggest that work overload predicts turnover intention while peer support buffers the effect.");
  assert.equal(res.total, 0, JSON.stringify(res.findings.map((f) => f.id)));
});

test("every finding names the rule and quotes the sentence, never a score", () => {
  const res = T.analyse(AI_PROSE);
  assert.ok(res.total > 0);
  res.findings.forEach((f) => {
    assert.ok(f.label && f.hint, "a finding needs a label and something to do");
    assert.ok(f.text && f.text.length > 5, "a finding needs the text it came from");
    assert.ok(!/score|grade|percentage of AI/i.test(JSON.stringify(f)), "no finding may present itself as a score");
  });
  assert.ok(typeof res.perThousandWords === "number");
});

test("a weak pattern is only reported when another tell shares the passage", () => {
  // Two dashes alone: a careful writer may use them.
  const alone = T.analyse("The policy changed—quietly—last June. Nobody announced it.");
  assert.equal(alone.findings.filter((f) => f.id === "dash-everywhere").length, 0, "a lone weak pattern is not a finding");
  // The same dashes beside a strong tell: now it is part of a pattern.
  const together = T.analyse("The policy changed—quietly—last June. Let that sink in.");
  assert.ok(together.findings.some((f) => f.id === "dash-everywhere"), "a weak pattern beside a strong one is reported");
});

test("the detector says what it cannot tell you", () => {
  const none = T.notes(T.analyse(HUMAN_PROSE));
  assert.match(none[0].text, /not proof a person wrote it/);
});

test("the voice profile measures the sample instead of guessing about the writer", () => {
  const p = V.profile(HUMAN_PROSE);
  assert.ok(p);
  assert.equal(p.contractions > 0, true, "the sample uses contractions");
  assert.ok(p.averageSentence > 0 && p.longest >= p.shortest);
  assert.ok(!("personality" in p) && !("tone" in p), "no inferred character traits");
});

test("a sample too short to measure is refused rather than stretched", () => {
  assert.equal(V.profile("I write short."), null);
  assert.equal(V.brief("Too short."), "");
  const limits = V.limits();
  assert.ok(limits.minChars >= 100 && limits.minChars <= 300, "a profile needs enough text to mean anything, but two sentences should qualify");
});

test("the contract names the writer's measured shape when a sample exists", () => {
  const withSample = contract({ voiceSample: HUMAN_PROSE });
  assert.match(withSample, /measured from \d+ words of their writing/);
  assert.match(withSample, /Match this shape/);
  const without = contract({});
  assert.doesNotMatch(without, /measured from/);
});

test("the humanizer may never invent a detail to sound more human", () => {
  // The one rule that separates this from the skill it was modelled on.
  const c = contract({});
  assert.match(c, /Do NOT add any fact, figure, name, date or detail that is not already in the text/);
  assert.match(c, /make it shorter or clearer, never more detailed/);
  // And it names the tells rather than banning adjectives.
  for (const tell of ["Not X but Y", "one-line closers", "borrowed authority", "sales language"]) {
    assert.ok(c.includes(tell), `contract does not name: ${tell}`);
  }
  assert.match(c, /Output only the rewritten text/);
});

test("the humanizer does not promise to beat AI detection", () => {
  const c = contract({ tone: "academic" });
  assert.doesNotMatch(c, /undetectable|pass (?:an? )?(?:AI|detector)|avoid detection|beat the detector/i);
});

test("the settings store a voice sample and offer it without a model", () => {
  assert.match(BUNDLE, /name="voiceSample"/);
  assert.match(BUNDLE, /Stored on this device\. Only used when you humanise/);
  assert.match(BUNDLE, /voiceSample:String\(form\.elements\.voiceSample/);
});

test("the tell panel is wired into the meter and states its limit", () => {
  const ui = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
  assert.match(ui, /Signs of machine-written text/);
  assert.match(ui, /not a verdict on who wrote it/);
  assert.match(ui, /That is not proof a person wrote it/);
  assert.match(ui, /_paperussTells\?\.analyse/);
});

test("two sentences of the writer's own prose are enough to profile", () => {
  const sample = "I'm writing this in my own voice. I don't use long clauses when a short one carries the point. I'd rather be plain than impressive.";
  const p = V.profile(sample);
  assert.ok(p, "a short sample must still profile");
  assert.equal(p.contractions, 3, JSON.stringify(p));
  assert.equal(p.emDashes, 0);
  assert.match(V.brief(sample), /3 contractions/);
  assert.match(V.brief(sample), /if it does not, do not introduce them/);
});
