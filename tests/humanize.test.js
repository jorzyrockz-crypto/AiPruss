const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// The Humanize action used to be one paragraph of instructions with a list of
// banned words, no verification, and three ways to fight itself: Tone discarded
// the humanize instruction, the retry dropped the chosen modifiers, and the block
// targeting resolved headings and table cells to a node an inline span could not
// safely replace. These tests pin the fixes.

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");
const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

function sliceModule(startNeedle, endNeedle) {
  const start = BUNDLE.indexOf(startNeedle);
  const end = BUNDLE.indexOf(endNeedle, start);
  assert.ok(start > 0 && end > start, `could not locate ${startNeedle}`);
  return BUNDLE.slice(start, end);
}

// The contract, fact-token and verification helpers are top-level in the bundle
// closure; load them with a DOM stub good enough for DOMParser use.
const meterStart = BUNDLE.indexOf("window._paperussAiMeter = (function()");
const meterEnd = BUNDLE.indexOf("humanizeNextFlagged, summarize, equal, summarizeAndEqual };", meterStart);
const meterSource = BUNDLE.slice(
  meterStart,
  BUNDLE.indexOf("\n  })();", meterEnd) + "\n  })();".length
);

const helpersSource = sliceModule(
  "  function humanizeContract(opts = {}) {",
  "  const HUMANIZE_INLINE_TAGS = new Set("
);

// Reuse the meter's own countWords/analyze by loading the meter module too, so
// humanizeVerify is exercised against the real scorer rather than a copy.
function makeDocument(blocks = []) {
  return {
    createElement: () => ({ innerHTML: "", textContent: "", querySelectorAll: () => [], setAttribute() {}, getAttribute: () => null }),
    body: { classList: { contains: () => false }, querySelectorAll: () => blocks },
    querySelectorAll: () => [],
    querySelector: () => null,
    createRange: () => ({}),
  };
}

function loadHumanizeHelpers() {
  const window = { _paperussAiMeter: null };
  const document = makeDocument();
  // DOMParser replacement: parse a single <p> wrapper, which is all analyze needs
  // for these assertions.
  class DOMParserStub {
    parseFromString(html) {
      const text = String(html).replace(/<[^>]*>/g, "");
      const block = {
        tagName: "P",
        textContent: text,
        parentElement: null,
        closest: () => null,
        querySelector: () => null,
        remove() {},
      };
      return {
        body: {
          textContent: text,
          // Attribute selectors find nothing here; block selectors find the block.
          querySelectorAll: (selector) => (/\[data-ai-/.test(selector) ? [] : [block]),
        },
      };
    }
  }
  const src = meterSource + "\n" + helpersSource + "\nreturn { humanizeContract, humanizeFactTokens, humanizeVerify };";
  const fn = new Function("window", "document", "DOMParser", src);
  const api = fn(window, document, DOMParserStub);
  return { api, window };
}

const { api } = loadHumanizeHelpers();

// ------------------------------------------------------------------ contract ---
test("the contract asks for structural moves, not a banned-word list", () => {
  const text = api.humanizeContract();
  // The old prompt's core failure: substituting synonyms satisfied it.
  assert.match(text, /standard deviation/i, "the rhythm requirement must be measurable");
  assert.match(text, /label-and-colon|label and colon/i, "the colon-lead tell must be named");
  assert.match(text, /three-item list/i);
  assert.match(text, /em dash/i);
  assert.doesNotMatch(text, /never use ['"]furthermore['"]/, "ordinary formal connectives must not be banned outright");
  assert.match(text, /at most one per 200 words/, "formality should be bounded, not forbidden");
});

test("the contract always protects facts", () => {
  for (const opts of [{}, { tone: "academic" }, { length: "shorter" }]) {
    assert.match(api.humanizeContract(opts), /every fact, number, date, name, quotation and citation/i);
  }
});

test("tone and length are modifiers on the contract", () => {
  const academic = api.humanizeContract({ tone: "academic" });
  assert.match(academic, /scholarly register/i);
  assert.match(academic, /wins over the rhythm instruction/, "a conflict between register and rhythm must be resolved explicitly");
  assert.match(api.humanizeContract({ length: "shorter" }), /cut the word count by roughly a third/);
  assert.match(api.humanizeContract({ length: "same" }), /match the original word count/);
  // An unknown tone must not be silently dropped.
  assert.match(api.humanizeContract({ tone: "snarky" }), /snarky register/);
});

// -------------------------------------------------------------- fact tokens ---
test("fact tokens capture numbers, quotes, links and DOIs", () => {
  const tokens = api.humanizeFactTokens('We shipped 412 units in 2026, up 18%, per "the quarterly note" — see https://example.com/a and doi:10.1000/xyz123.');
  for (const expected of ["412", "2026", "18%", "the quarterly note", "https://example.com/a", "doi:10.1000/xyz123"]) {
    assert.ok(tokens.includes(expected), `missing fact token: ${expected} (got ${tokens.join(" | ")})`);
  }
});

// -------------------------------------------------------------- verification ---
test("a rewrite that keeps every fact and clears the meter passes", () => {
  const original = "In today's fast-paced landscape, it is important to note that organizations must leverage robust strategies to foster collaboration.";
  const rewritten = "Teams collaborate better when the tooling is simple. We cut the review queue from nine days to two because nobody had to learn a new system.";
  const verdict = api.humanizeVerify(original, rewritten);
  assert.equal(verdict.ok, true, `unexpected failure: ${verdict.reasons.join("; ")}`);
  assert.equal(verdict.lost.length, 0);
});

test("a rewrite that loses a number is rejected and names it", () => {
  const original = "We shipped 412 units in 2026 and the defect rate fell to 2.4%.";
  const rewritten = "We shipped a lot of units and the defect rate fell.";
  const verdict = api.humanizeVerify(original, rewritten);
  assert.equal(verdict.ok, false);
  assert.ok(verdict.lost.includes("412"), `expected 412 to be reported lost, got ${verdict.lost.join(",")}`);
  assert.match(verdict.reasons.join(" "), /lost \d+ fact/);
});

test("a rewrite that still trips the meter says so", () => {
  const original = "It is important to note that this comprehensive framework leverages seamless integration for organizations.";
  // Synonym-swapped but still clichéd and uniform.
  const rewritten = "It is important to note that this holistic framework leverages robust integration for organizations.";
  const verdict = api.humanizeVerify(original, rewritten);
  assert.equal(verdict.ok, false);
  assert.ok(verdict.afterPct >= 20, `expected a still-high score, got ${verdict.afterPct}`);
});

test("an empty rewrite is never silently accepted", () => {
  const verdict = api.humanizeVerify("Some original text with 7 units.", "   ");
  assert.equal(verdict.ok, false);
  assert.match(verdict.reasons.join(" "), /empty/);
});

test("'same length' is enforced against the original", () => {
  const original = "The quick brown fox jumps over the lazy dog and keeps running through the field until dusk.";
  const short = "The fox ran.";
  const verdict = api.humanizeVerify(original, short, { length: "same" });
  assert.equal(verdict.ok, false);
  assert.match(verdict.reasons.join(" "), /length moved/);
});

// ----------------------------------------------------------- wiring checks ---
test("the retry keeps the tone and length the user chose", () => {
  const retry = sliceModule('approvalBar.querySelector(".approval-retry-btn").onclick', 'approvalBar.querySelector(".approval-revert-btn")');
  assert.match(retry, /tone: window\._paperussHumanizeTone/, "a retry must not silently drop the register");
  assert.match(retry, /length: window\._paperussHumanizeLength/);
});

test("verification is attached to the approval bar", () => {
  const area = sliceModule("if (actionId === \"humanize\" && typeof humanizeVerify", "const getLiveWrapper = () =>");
  assert.match(area, /humanizeVerify\(originalText, cleanText/);
  assert.match(area, /data-humanize-ok/);
  assert.match(area, /needs-work/);
});

test("code blocks are refused rather than mangled", () => {
  // The bug: closest("p, li, blockquote") resolved a <pre> to itself, and an
  // inline span was inserted inside it.
  assert.match(BUNDLE, /HUMANIZE_REFUSED_TAGS = new Set\(\["pre", "code"/);
  const guard = sliceModule("  function humanizeTargetMode(el) {", "  function humanizeTargetFor(node) {");
  assert.match(guard, /Code is left alone/);
  assert.match(BUNDLE, /const blockTarget = humanizeTargetFor\(target\);/, "humanizeNextFlagged must use the shared target resolver");
  assert.doesNotMatch(BUNDLE, /target\.closest\("p, li, blockquote"\) \|\| target/, "the old narrow selector must be gone");
});

test("tone and length chips are humanize modifiers, not separate actions", () => {
  assert.match(BUNDLE, /data-humanize-tone="academic"/);
  assert.match(BUNDLE, /data-humanize-length="same"/);
  const handler = sliceModule('const toneChip = e.target.closest("[data-humanize-tone]")', 'const promptBtn = e.target.closest("[data-floating-prompt]")');
  assert.match(handler, /runAction\("humanize"/, "choosing a register must run humanize, not a bare ask");
  assert.match(handler, /tone: window\._paperussHumanizeTone/);
});

test("the destination provider is disclosed before text leaves", () => {
  assert.match(BUNDLE, /function announceHumanizeDestination\(\)/);
  assert.match(BUNDLE, /Sending the selected text to \$\{label\}/);
  assert.match(BUNDLE, /No AI provider is configured/, "demo mode must explain itself instead of doing nothing");
});

test("the meter offers a whole-leaf pass that reuses the ranked evidence", () => {
  assert.match(EDITOR, /id="aiMeterHumanizeAllBtn"/);
  assert.match(EDITOR, /_paperussHumanizeQueue = queue\.slice\(0, 20\)/);
  assert.match(BUNDLE, /(?:window|aiWindow\(\))\._paperussHumanizeNextInQueue = function/);
});
