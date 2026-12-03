const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// The AI Generated Meter mixes two very different claims: ButterflAI provenance,
// which the app knows for a fact, and a stylistic guess. The guesses used to be
// scored against whole blocks, so one cliché in a 228-word paragraph reported
// 93% AI, and a human essay containing "Furthermore" plus an em dash reported
// 75%. These tests pin the behaviour that fixed it.
//
// Like the rest of this suite, there is no dependency and no build step, so the
// meter runs against a small DOM stub scoped to what it actually touches:
// parseFromString, body.textContent, querySelectorAll over a flat block list,
// closest() by class, and remove(). Every fixture below is a flat list of
// sibling blocks, which is the only shape the stub needs to model.

const BUNDLE = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

const escapeHtml = s => String(s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const BLOCK_TAGS = new Set(["p", "li", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "td", "th", "figcaption", "pre"]);

// Parse the fixture shape the tests use: a flat list of
//   <tag level="weak">text</tag>
//   <tag level="strong"><span data-ai-origin="butterflai">text</span></tag>
//   <tag level="human"><span data-ai-humanized="1">text</span></tag>
// Blocks are siblings, so querySelectorAll returns them in document order and
// "an ancestor owns these words" never applies.
function parseFixture(html) {
  const blocks = [];
  const blockRe = /<([a-z][a-z0-9]*)((?:\s+[a-z-]+="[^"]*")*)\s*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = blockRe.exec(html))) {
    const tag = m[1].toUpperCase();
    if (!BLOCK_TAGS.has(tag.toLowerCase())) continue;
    const attrs = m[2] || "";
    const inner = m[3] || "";
    const attrLevel = /level="(\w+)"/.exec(attrs)?.[1] || null;
    const tracked = /data-ai-origin="butterflai"/.test(inner);
    const humanized = /data-ai-humanized="1"/.test(inner);
    const text = inner.replace(/<[^>]*>/g, "");
    blocks.push({ tagName: tag, text, tracked, humanized, level: attrLevel || (tracked ? "wrapper" : null) });
  }
  const allText = blocks.map(b => b.text).join(" ");
  return { bodyText: allText, blocks };
}

// An element for a block. When the block's inner HTML carries a provenance
// span, `querySelector` finds that span as a *descendant* (never the element
// itself, which is what real DOM does) and `remove()` on the span takes its
// words out of the document.
function makeElement(block) {
  const el = {
    tagName: block.tagName,
    textContent: block.text,
    parentElement: null,
    // The block element never carries the provenance attribute itself — its
    // inner span does — so closest() on the block finds nothing, exactly as in a
    // real document. Getting this wrong makes the "an ancestor owns these words"
    // guard swallow every tracked span.
    closest() { return null; },
    querySelector(selector) {
      if (!el.owner) return null;
      const owner = el.owner;
      if (/data-ai-humanized="1"/.test(selector) && owner.humanized) return el.span;
      if (/data-ai-origin="butterflai"/.test(selector) && owner.tracked) return el.span;
      return null;
    },
    removed: false,
    remove() {
      el.removed = true;
      if (el.owner) el.owner.removed = true;
    },
  };
  return el;
}

function makeSpan(block) {
  const span = {
    tagName: "SPAN",
    textContent: block.text,
    parentElement: null,
    closest(selector) {
      const owner = span.owner;
      if (/data-ai-humanized="1"/.test(selector) && owner.humanized) return span;
      if (/data-ai-origin="butterflai"/.test(selector) && owner.tracked) return span;
      return null;
    },
    querySelector() { return null; },
    removed: false,
    remove() {
      span.removed = true;
      span.owner.removed = true;
    },
  };
  return span;
}

function makeDomParser() {
  return class {
    parseFromString(html) {
      const parsed = parseFixture(html);
      const entries = parsed.blocks.map((block) => {
        const owner = { tracked: block.tracked, humanized: block.humanized, removed: false };
        const el = makeElement(block);
        const span = makeSpan(block);
        el.owner = owner;
        span.owner = owner;
        span.parentElement = el;
        el.span = span;
        return { block, el, span, owner };
      });
      const body = {
        get textContent() {
          return entries.filter(e => !e.owner.removed).map(e => e.block.text).join(" ");
        },
        querySelectorAll(selector) {
          if (/data-ai-origin="butterflai"/.test(selector)) {
            return entries.filter(e => e.owner.tracked && !e.owner.removed).map(e => e.span);
          }
          if (/data-ai-humanized="1"/.test(selector)) {
            return entries.filter(e => e.owner.humanized && !e.owner.removed).map(e => e.span);
          }
          const wanted = selector.split(",").map(x => x.trim().toLowerCase());
          return entries
            .filter(e => !e.owner.removed)
            .filter(e => wanted.includes(e.block.tagName.toLowerCase()))
            .map(e => e.el);
        },
      };
      return { body };
    }
  };
}

function loadMeter() {
  const start = BUNDLE.indexOf("window._paperussAiMeter = (function()");
  const endMarker = "humanizeNextFlagged, summarize, equal, summarizeAndEqual };";
  const end = BUNDLE.indexOf(endMarker, start);
  assert.ok(start > 0 && end > start, "could not locate the AI meter module");
  const closeAt = BUNDLE.indexOf("\n  })();", end);
  assert.ok(closeAt > end, "could not locate the end of the AI meter module");
  const source = BUNDLE.slice(start, closeAt + "\n  })();".length);
  const window = { _paperussAiMeter: null };
  const deadDocument = {
    body: { classList: { contains: () => false } },
    querySelectorAll: () => [],
    querySelector: () => null,
    createRange: () => ({}),
  };
  new Function("window", "document", "DOMParser", source)(window, deadDocument, makeDomParser());
  const meter = window._paperussAiMeter;
  assert.ok(meter && typeof meter.analyze === "function", "meter did not expose analyze()");
  return meter;
}

const meter = loadMeter();
const p = t => `<p>${t}</p>`;

// ------------------------------------------------------------- human corpus ---
// Deliberately includes the constructions that used to trip the meter: formal
// connectives, em dashes, colon leads, and short simple sentences of the kind
// non-native English writers produce.
const HUMAN = {
  market: p("I went to the market this morning and bought too many oranges. The vendor laughed at me. I carried them home in a bag that broke halfway."),
  update: p("We shipped the new billing flow on Tuesday. Two customers reported a rounding error in the invoice total, so we rolled it back the same evening and spent Wednesday fixing the parser. The fix is live now and the numbers reconcile."),
  engineering: p("The migration script kept timing out at about forty thousand rows. I cut the batch size to five thousand and it completed in nine minutes. No data was lost, but the staging database needs a refresh before the next run."),
  moreoverAndDash: p("Furthermore, the committee met twice — once in March and again in June — and could not agree on the budget. They postponed the vote until the autumn meeting, which nobody expects to settle it either."),
  colonLead: p("Recipe notes: I use twice the garlic and half the salt. The oven runs hot, so I drop the temperature by twenty degrees."),
  singleDash: p("I finally finished the report — it took three weekends. My neighbour kept asking about the fence, which I still have not fixed."),
  // Short, simple, second-language style: low lexical variety, no errors.
  esl: p("I like my new job very much. The people are kind. The office is near my house so I walk there every day. I am learning new things each week and I feel happy."),
  esl2: p("My sister lives in the city. She works in a bank. She takes the bus to work every morning and comes home in the evening. On Sunday we cook together at my mother's house."),
};

// --------------------------------------------------------- generated corpus ---
const AI = {
  linkedin: p("In today's fast-paced landscape, it is important to note that organizations must leverage robust and comprehensive strategies to foster seamless collaboration. Furthermore, a holistic approach underscores the pivotal role of nuanced leadership. Moreover, this multifaceted paradigm elevates team performance."),
  academic: p("This study delves into the intricate relationship between urban density and transit use. The findings underscore the crucial role of multimodal infrastructure in shaping commute patterns. Consequently, the results provide a testament to the importance of holistic planning."),
  single: p("It is important to note that this comprehensive framework leverages seamless integration."),
  product: p("Our comprehensive solution empowers teams to streamline workflows and foster seamless collaboration across departments. It is a testament to our commitment to delivering robust, multifaceted value at scale."),
};

test("no human sample is flagged as mostly AI", () => {
  for (const [name, html] of Object.entries(HUMAN)) {
    const res = meter.analyze(html);
    assert.ok(res.combinedPct < 20, `${name} reported ${res.combinedPct}% AI; human writing must not read as mostly AI`);
  }
});

test("a lone em dash or colon lead is not evidence on its own", () => {
  for (const name of ["moreoverAndDash", "colonLead", "singleDash"]) {
    const res = meter.analyze(HUMAN[name]);
    assert.equal(res.combinedPct, 0, `${name} should not be flagged at all`);
  }
});

test("generated boilerplate is still caught", () => {
  for (const [name, html] of Object.entries(AI)) {
    const res = meter.analyze(html);
    assert.ok(res.combinedPct >= 60, `${name} reported only ${res.combinedPct}% AI; the detector must not be so lax it misses boilerplate`);
  }
});

test("one AI sentence cannot claim a human paragraph", () => {
  const human = "The vendor laughed at me when I asked about the price of oranges. I carried them home in a bag that broke halfway, which was a mess, and I still have not bought a new one. ";
  let previous = 101;
  for (const reps of [1, 3, 6]) {
    const body = human.repeat(reps) + "It is important to note that comprehensive planning plays a crucial role.";
    const res = meter.analyze(p(body));
    assert.ok(res.combinedPct <= 40, `${(body.match(/\S+/g) || []).length}-word paragraph reported ${res.combinedPct}%`);
    assert.ok(res.combinedPct <= previous, "longer paragraphs must not score higher for the same single sentence");
    previous = res.combinedPct;
  }
});

test("headings, cells and captions are scored like paragraphs", () => {
  const boiler = "It is important to note that this comprehensive framework leverages seamless integration.";
  const containers = {
    p: `<p>${boiler}</p>`,
    h2: `<h2>${boiler}</h2>`,
    td: `<td>${boiler}</td>`,
    figcaption: `<figcaption>${boiler}</figcaption>`,
    pre: `<pre>${boiler}</pre>`,
  };
  for (const [name, html] of Object.entries(containers)) {
    assert.ok(meter.analyze(html).combinedPct >= 60, `<${name}> was not scored`);
  }
});

test("a same-length edit in the middle of a document is not served from cache", () => {
  const filler = "This sentence is ordinary filler prose about a garden and the weather today. ";
  const helper = "<p>" + filler.repeat(6);
  const tail = filler.repeat(6) + "</p>";
  const before = helper + "My neighbour planted tomatoes here." + tail;
  const after = helper + "My neighbour planted potatoes here." + tail;
  assert.equal(before.length, after.length, "fixture must be same-length");
  const a = meter.analyze(before);
  const b = meter.analyze(after);
  assert.notEqual(JSON.stringify(a), JSON.stringify(b), "a mid-document edit of the same length returned a stale result");
});

test("appending an AI sentence invalidates the cache", () => {
  const base = p("The quick brown fox jumps over the lazy dog and keeps running through the field.");
  meter.analyze(base);
  const injected = p("The quick brown fox jumps over the lazy dog and keeps running through the field. It is important to note that this comprehensive approach is crucial.");
  assert.ok(meter.analyze(injected).combinedPct > 0, "appending an AI sentence was not detected");
});

test("every flagged passage carries inspectable evidence", () => {
  const res = meter.analyze(AI.academic);
  assert.ok(Array.isArray(res.evidence) && res.evidence.length > 0, "the score is an accusation with nothing to inspect");
  for (const item of res.evidence) {
    assert.ok(item.text && item.text.length > 0, "evidence row has no quoted text");
    assert.ok(Array.isArray(item.signals) && item.signals.length > 0, "evidence row has no signal");
    assert.ok(item.words > 0 && item.words <= item.blockWords, "evidence word counts are inconsistent");
  }
});

test("the word parts always reconcile with the total", () => {
  for (const html of [...Object.values(HUMAN), ...Object.values(AI)]) {
    const res = meter.analyze(html);
    assert.equal(res.aiTrackedWords + res.aiHeuristicWords + res.humanWords, res.totalWords,
      "tracked + estimated + human must equal the total");
    assert.ok(res.combinedPct <= 100 && res.combinedPct >= 0);
  }
});

test("ButterflAI provenance is counted exactly and never double-counted", () => {
  const res = meter.analyze('<p><span data-ai-origin="butterflai">The vendor laughed at me when I asked about the price.</span></p>');
  assert.equal(res.aiTrackedWords, 11);
  assert.equal(res.trackedPct, 100);
  assert.equal(res.aiHeuristicWords, 0, "tracked words must not be counted a second time by the heuristic");
});

test("humanized text is excluded from the estimate", () => {
  const html = `<p><span data-ai-humanized="1">In today's fast-paced landscape, it is important to note that we must leverage comprehensive solutions.</span></p>`;
  assert.equal(meter.analyze(html).combinedPct, 0, "a passage the user humanized is no longer an estimate");
});

test("summarize/equal distinguishes a cosmetic change from a textual one", () => {
  const a = "<p>One ordinary sentence about the weather today.</p><p>A second ordinary sentence about a garden.</p>";
  const sameText = "<p>One ordinary sentence about the weather today.</p><p>A second ordinary sentence about a garden.</p>";
  const changed = "<p>One ordinary sentence about the weather today.</p><p>A second ordinary sentence about a bus.</p>";
  assert.equal(meter.summarizeAndEqual(a, sameText), true);
  assert.equal(meter.summarizeAndEqual(a, changed), false, "a text change must be detected");
});

// --------------------------------------------------------- UI wording guard ---
test("the module never claims 'High AI' for a stylistic guess", () => {
  // The wording lives in bundle-10; assert the intent at the source so the
  // overconfident verdict string cannot come back.
  const editor = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
  assert.doesNotMatch(editor, /"High AI"/, "heuristic-only evidence must not be labelled as high-confidence AI");
  assert.match(editor, /function meterVerdictLabel\(/, "the verdict must go through the provenance-aware labeller");
  assert.match(editor, /style is a guess, not proof/, "the estimate must say it is an estimate");
  assert.match(editor, /function meterEvidenceHtml\(/, "the modal must list its evidence");
});

// ------------------------------------------------------ line-ending guard ---
// These bundles carry a mixed terminator convention (mostly CR CR LF, with some
// plain LF lines) that is part of the stored content. A whole-file rewrite
// silently converts it and turns a 60-line change into a 77,000-line diff, which
// is how this was nearly lost once already.
test("the meter's files keep their committed line terminators", () => {
  const { execFileSync } = require("node:child_process");
  for (const file of ["assets/bundle-13.js", "assets/bundle-10.js", "assets/paperuss-docs.css", "PapeRuss-v60.1.0-tablet-edition.html"]) {
    const onDisk = fs.readFileSync(path.join(__dirname, "..", file));
    let committed;
    try {
      committed = execFileSync("git", ["show", "HEAD:" + file], { cwd: path.join(__dirname, ".."), maxBuffer: 1 << 28 });
    } catch {
      continue; // no git history to compare against
    }
    const count = (buf, needle) => buf.toString("latin1").split(needle).length - 1;
    const committedCr = count(committed, "\r\r\n");
    if (committedCr < 100) continue; // file does not use that convention
    const onDiskCr = count(onDisk, "\r\r\n");
    assert.ok(onDiskCr >= committedCr * 0.9,
      `${file} lost its CR CR LF terminators (${committedCr} committed, ${onDiskCr} on disk) — a whole-file rewrite would bury the real change`);
  }
});
