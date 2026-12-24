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
    const dismissed = /data-ai-heuristic="dismissed"/.test(attrs);
    const humanized = /data-ai-humanized="1"/.test(inner);
    const text = inner.replace(/<[^>]*>/g, "");
    blocks.push({ tagName: tag, text, tracked, humanized, dismissed, level: attrLevel || (tracked ? "wrapper" : null) });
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
    closest(selector) {
      if (/data-ai-heuristic="dismissed"/.test(selector) && el.owner?.dismissed) return el;
      return null;
    },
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
        const owner = { tracked: block.tracked, humanized: block.humanized, dismissed: block.dismissed, removed: false };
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
          if (/data-ai-heuristic="dismissed"/.test(selector)) {
            return entries.filter(e => e.owner.dismissed && !e.owner.removed).map(e => e.el);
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

test("Humanize all queues ButterflAI provenance passages even when style evidence is empty", () => {
  const text = "The vendor laughed at me when I asked about the price.";
  const res = meter.analyze(`<p><span data-ai-origin="butterflai">${text}</span></p>`);
  assert.equal(res.aiTrackedWords, 11);
  assert.equal(res.evidence.length, 0, "tracked-only text has no style evidence");
  assert.deepEqual(Array.from(res.trackedPassages, (p) => p.text), [text], "the meter must expose tracked passages");
  const editor = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
  const start = editor.indexOf("    function meterHumanizeQueue(res) {");
  const end = editor.indexOf("    // Show what made a block look machine-written.", start);
  assert.ok(start > 0 && end > start, "could not locate meterHumanizeQueue");
  const queueFor = new Function(editor.slice(start, end) + "\nreturn meterHumanizeQueue;")();
  assert.deepEqual(Array.from(queueFor(res)), [text], "a tracked-only passage must reach the Humanize all queue");
  assert.deepEqual(
    Array.from(queueFor({ trackedPassages: ["Tracked only."], evidence: [{ text: "Tracked only." }, { text: "Styled passage." }] })),
    ["Tracked only.", "Styled passage."],
    "tracked passages come first, then style evidence, without duplicates"
  );
  assert.match(editor, /const queue = meterHumanizeQueue\(res\);/);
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

// ------------------------------------------------------------- calibration ---
// The bands live in tests/calibration/ai-meter-corpus.json so the targets can be
// changed without touching code, and so a reviewer can see exactly which samples
// a threshold has to satisfy.
test("the meter meets its stated calibration bands", () => {
  const corpus = JSON.parse(fs.readFileSync(path.join(__dirname, "calibration", "ai-meter-corpus.json"), "utf8"));
  const humanMax = corpus.bands["human-max"];
  const aiMin = corpus.bands["ai-min"];
  const failures = [];
  const rows = [];
  for (const sample of corpus.samples) {
    const res = meter.analyze(`<p>${sample.text}</p>`);
    rows.push(`${sample.id}: ${res.combinedPct}%`);
    if (sample.label === "human" && res.combinedPct > humanMax) {
      failures.push(`${sample.id} (human) scored ${res.combinedPct}%, above the ${humanMax}% ceiling — ${sample.note}`);
    }
    if (sample.label === "ai" && res.combinedPct < aiMin && sample.id !== "ai-mixed-single") {
      failures.push(`${sample.id} (ai) scored only ${res.combinedPct}%, below the ${aiMin}% floor — ${sample.note}`);
    }
  }
  assert.deepEqual(failures, [], `calibration failures:\n${failures.join("\n")}\n\nall scores:\n${rows.join("\n")}`);
});

test("a single generated sentence scores proportionally, not like a whole page", () => {
  // 15 words of boilerplate inside ~44 words of human prose. The old scorer
  // reported 94% because it multiplied the block score by the block length.
  const corpus = JSON.parse(fs.readFileSync(path.join(__dirname, "calibration", "ai-meter-corpus.json"), "utf8"));
  const sample = corpus.samples.find(s => s.id === "ai-mixed-single");
  const res = meter.analyze(`<p>${sample.text}</p>`);
  const words = sample.text.trim().split(/\s+/).length;
  assert.ok(res.combinedPct >= 15 && res.combinedPct <= 55,
    `a mixed paragraph scored ${res.combinedPct}%; it should sit between 15 and 55 (${res.aiHeuristicWords} of ${words} words flagged)`);
});

// ---------------------------------------------------- dismissal + resetting ---
test("a dismissed passage stays out of the estimate and is counted", () => {
  const boiler = "In today's fast-paced landscape, it is important to note that we must leverage comprehensive solutions.";
  const plain = "The garden needs water. The fence needs paint. The shed roof leaks when it rains.";
  const html = `<p>${boiler}</p><p>${plain}</p>`;
  const before = meter.analyze(html);
  assert.ok(before.combinedPct > 0);
  // Simulate the marker the "Not AI" button now writes.
  const dismissed = `<p data-ai-heuristic="dismissed">${boiler}</p><p>${plain}</p>`;
  const after = meter.analyze(dismissed);
  assert.equal(after.aiHeuristicWords, 0, "a dismissed passage must not be counted again");
  assert.equal(after.combinedPct, 0);
  assert.equal(after.dismissedBlocks, 1, "the UI needs to know something was dismissed");
});

test("dismissal survives the storage sanitizer", () => {
  // The marker is recomputed by the meter, so it only works if saving keeps it.
  const editor = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
  const allowed = /var ALLOWED_DATA_ATTRS = \/\* @__PURE__ \*\/ new Set\(\[([\s\S]*?)\]\);/.exec(editor);
  assert.ok(allowed, "could not find the attribute allowlist");
  assert.match(allowed[1], /"data-ai-heuristic"/, "a dismissal would be stripped on save and recomputed on load");
});

test("reset asks first, clears both markers, and offers an exact undo", () => {
  const editor = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
  assert.match(editor, /function resetAiProvenance\(/, "reset must go through the shared helper");
  const reset = editor.slice(editor.indexOf("function resetAiProvenance("), editor.indexOf("function dismissAiEvidence("));
  assert.match(reset, /const before = getDocumentBodyHtml\(note\);/, "undo needs the exact previous document");
  assert.match(reset, /apply\(before\);/, "undo must restore that exact document");
  assert.match(reset, /data-ai-heuristic="dismissed"/, "reset must also clear dismissals, or the button is half a lie");
  assert.match(reset, /actionLabel: "Undo"/, "a destructive reset must be undoable");
  assert.match(editor, /confirmDialog\(\s*"Reset AI provenance\?"/, "provenance must not be discarded without a confirmation");
});

// --------------------------------------------- reset / dismiss behaviourally ---
// The two helpers are exercised against a small document store rather than
// asserted by shape, because the point of both is what happens to the stored
// HTML — and resetting is the one action that can destroy real information.
function loadMeterHelpers() {
  const editor = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");
  const start = editor.indexOf("    function resetAiProvenance(note, refresh) {");
  const end = editor.indexOf("    // The meter reports two different things");
  assert.ok(start > 0 && end > start, "could not locate the meter provenance helpers");
  const source = editor.slice(start, end);
  const make = (initialHtml) => {
    const store = { html: initialHtml, toasts: [], note: { id: "n1" } };
    const ctx = {
      document: undefined,
      getDocumentBodyHtml: () => store.html,
      setDocumentBodyHtml: (_note, next) => { store.html = next; },
      save() {},
      renderEditor() {},
      toast: (msg, action, opts) => store.toasts.push({ msg, action, opts }),
    };
    // jsdom is not a dependency here either; the helpers only need createElement,
    // querySelectorAll and attributes, which the fixture parser already models via
    // a minimal document built from the same block list.
    ctx.document = makeDocument();
    const runner = new Function(
      "document", "getDocumentBodyHtml", "setDocumentBodyHtml", "save", "renderEditor", "toast", "refresh",
      source + "\nreturn { resetAiProvenance, dismissAiEvidence };"
    );
    const api = runner(ctx.document, ctx.getDocumentBodyHtml, ctx.setDocumentBodyHtml, ctx.save, ctx.renderEditor, ctx.toast, () => {});
    return { store, api };
  };
  return make;
}

// A tiny document store: enough DOM for createElement("div").innerHTML = html,
// attribute get/set/remove, and querySelectorAll over the block tags these
// helpers touch. Deliberately not a general parser.
function makeDocument() {
  const BLOCKS = "p, li, blockquote, h1, h2, h3, h4, h5, h6, td, th, figcaption, pre";
  function makeEl(tagName, attrs = {}, text = "") {
    const own = new Map(Object.entries(attrs));
    const el = {
      tagName: tagName.toUpperCase(),
      textContent: text,
      children: [],
      getAttribute: (k) => (own.has(k) ? own.get(k) : null),
      setAttribute: (k, v) => own.set(k, String(v)),
      removeAttribute: (k) => own.delete(k),
      hasAttribute: (k) => own.has(k),
      get outerHTML() {
        const a = [...own.entries()].map(([k, v]) => ` ${k}="${String(v).replace(/"/g, "&quot;")}"`).join("");
        return `<${tagName}${a}>${text}</${tagName}>`;
      },
    };
    return el;
  }
  function createElement(tag) {
    const holder = { _blocks: [] };
    const el = makeEl(tag);
    Object.defineProperty(el, "innerHTML", {
      get() { return holder._blocks.map((b) => b.outerHTML).join(""); },
      set(html) {
        holder._blocks = [];
        const re = /<([a-z][a-z0-9]*)((?:\s+[a-z-]+="[^"]*")*)\s*>([\s\S]*?)<\/\1>/gi;
        let m;
        while ((m = re.exec(html))) {
          const attrs = {};
          for (const a of m[2].matchAll(/([a-z-]+)="([^"]*)"/g)) attrs[a[1]] = a[2];
          holder._blocks.push(makeEl(m[1], attrs, m[3].replace(/<[^>]*>/g, "")));
        }
      },
    });
    el.querySelectorAll = (selector) => {
      const wanted = selector.split(",").map((s) => s.trim().toLowerCase());
      const matchAttr = /\[data-ai-origin\]/.test(selector) ? (b) => b.hasAttribute("data-ai-origin") : null;
      const matchDismissed = /\[data-ai-heuristic="dismissed"\]/.test(selector) ? (b) => b.getAttribute("data-ai-heuristic") === "dismissed" : null;
      return holder._blocks.filter((b) => {
        if (matchAttr) return matchAttr(b);
        if (matchDismissed) return matchDismissed(b);
        return wanted.includes(b.tagName.toLowerCase());
      });
    };
    return el;
  }
  return { createElement };
}

test("reset clears provenance and dismissals but never the text", () => {
  const make = loadMeterHelpers();
  const start = '<p><span data-ai-origin="butterflai">Model sentence.</span></p><p data-ai-heuristic="dismissed">Old dismissal.</p><p>Human words.</p>';
  const { store, api } = make(start);
  assert.equal(api.resetAiProvenance(store.note, () => {}), true);
  assert.equal(store.html.includes('data-ai-origin="butterflai"'), false, "provenance must be cleared");
  assert.equal(store.html.includes('data-ai-heuristic="dismissed"'), false, "dismissals must be cleared too");
  assert.ok(store.html.includes("Model sentence.") && store.html.includes("Human words."), "the text itself must be untouched");
});

test("reset offers an undo that restores the document exactly", () => {
  const make = loadMeterHelpers();
  const start = '<p><span data-ai-origin="butterflai">Model sentence.</span></p><p data-ai-heuristic="dismissed">Old dismissal.</p><p>Human words.</p>';
  const { store, api } = make(start);
  api.resetAiProvenance(store.note, () => {});
  const entry = store.toasts.find((t) => typeof t.action === "function");
  assert.ok(entry, "a destructive reset must offer Undo");
  entry.action();
  assert.equal(store.html, start, "undo must restore the previous document byte for byte");
});

test("reset on a clean leaf says so instead of pretending", () => {
  const make = loadMeterHelpers();
  const { store, api } = make("<p>Only human words here, nothing marked.</p>");
  assert.equal(api.resetAiProvenance(store.note, () => {}), false);
  assert.match(store.toasts.at(-1).msg, /Nothing to reset/);
});

test("dismissing a passage marks the block it actually belongs to", () => {
  const make = loadMeterHelpers();
  const text = "In today's fast-paced landscape, it is important to note that we leverage robust strategies.";
  const { store, api } = make(`<p>An ordinary first paragraph.</p><p>${text}</p>`);
  assert.equal(api.dismissAiEvidence(store.note, text, () => {}), true);
  assert.match(store.html, /data-ai-heuristic="dismissed"/);
  assert.equal(api.dismissAiEvidence(store.note, "text that is not in the leaf", () => {}), false, "an unmatched snippet must be rejected, not guessed");
});
