const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Exercise the converter's pure planning/validation logic without a browser.
// The optional Chromium suite covers the DOM parser, dialog and actual deck.
const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8").replace(/\r/g, "");

function loadPlannerHelpers() {
  const start = bundle.indexOf("  function foliageChunkItems(");
  const end = bundle.indexOf("  function foliageShouldSectionSlide(", start);
  const validationStart = bundle.indexOf("  function foliageConversionProblem(");
  const validationEnd = bundle.indexOf("  function foliageGeneratedBodyLines(", validationStart);
  assert.ok(start >= 0 && end > start && validationStart >= 0 && validationEnd > validationStart);
  const clean = value => String(value || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  const context = vm.createContext({
    FOLIAGE_MAX_SLIDES: 100,
    foliageCleanText: clean,
    foliageWordCount: value => clean(value).split(/\s+/).filter(Boolean).length,
    foliageGeneratedBodyLines: items => (items || []).map(item => item.text || "").join("\n"),
    clamp(value, min, max) { value = Number(value); return Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : min; },
  });
  vm.runInContext(bundle.slice(start, end) + bundle.slice(validationStart, validationEnd), context);
  return context;
}

const item = (kind, text, extra = {}) => ({ kind, text, ...extra });

test("specialized layouts are chosen only when they can render every item and image", () => {
  const h = loadPlannerHelpers();
  const metric = [item("prose", "Revenue $500"), item("prose", "Growth 25%")];
  assert.equal(h.foliagePlanKind(metric, [], {}), "metrics");
  assert.equal(h.foliagePlanKind([...metric, item("prose", "A conclusion")], [], {}), "content");
  assert.equal(h.foliagePlanKind(metric, [{ mediaId: "image" }], {}), "content");
  assert.equal(h.foliagePlanKind(metric.map((x, i) => ({ ...x, kind: "bullet", marker: `${i + 1}. ` })), [], {}), "content");
  assert.equal(h.foliagePlanKind([item("quote", "Quote")], [], {}), "quote");
  assert.equal(h.foliagePlanKind([item("quote", "Quote")], [{ mediaId: "image" }], {}), "content");
  assert.equal(h.foliagePlanKind([item("table-row", "A"), item("prose", "After")], [], {}), "content");
  assert.equal(h.foliagePlanKind(Array.from({ length: 7 }, (_, i) => item("table-row", `Row ${i}`)), [], {}), "content");
  assert.equal(h.foliagePlanKind([item("caption", "$50"), item("caption", "$60")], [], {}), "content");
});

test("chunking keeps table rows, quotes and adjacent prose in order", () => {
  const h = loadPlannerHelpers();
  const source = [item("subhead", "Data"), ...Array.from({ length: 9 }, (_, i) => item("table-row", `Row ${i + 1}`)),
    item("prose", "After table"), item("quote", "Quote"), item("prose", "After quote")];
  const chunks = h.foliageChunkItems(source, 10, 240);
  assert.deepEqual(Array.from(chunks, chunk => Array.from(chunk, x => x.text)), [
    ["Data", "Row 1", "Row 2", "Row 3", "Row 4", "Row 5", "Row 6"],
    ["Row 7", "Row 8", "Row 9"], ["After table"], ["Quote"], ["After quote"],
  ]);
});

test("conversion rejects empty, oversized and overlong plans instead of truncating", () => {
  const h = loadPlannerHelpers();
  const slide = { kind: "content", title: "Slide", items: [item("prose", "Text")], images: [] };
  assert.match(h.foliageConversionProblem({ hasContent: false, slides: [slide] }), /no supported content/i);
  assert.equal(h.foliageConversionProblem({ hasContent: true, slides: Array(100).fill(slide) }), "");
  assert.match(h.foliageConversionProblem({ hasContent: true, slides: Array(101).fill(slide) }), /101 slides.*100/i);
  assert.match(h.foliageConversionProblem({ hasContent: true, slides: [{ ...slide, items: [item("prose", "x".repeat(12001))] }] }), /text-box limit/i);
  assert.match(h.foliageConversionProblem({ hasContent: true, slides: [{ ...slide, kind: "quote", items: [item("quote", "x".repeat(6001)), item("quote", "y".repeat(6001))] }] }), /text-box limit/i);
  assert.equal(h.foliageConversionProblem({ hasContent: true, slides: [{ ...slide, items: [item("prose", "x".repeat(12000))] }] }), "");
});

test("omission warnings distinguish unsupported content from selected exclusions", () => {
  const h = loadPlannerHelpers();
  const warnings = Array.from(h.foliageConversionWarnings(["image-without-media-id", "image-without-media-id", "image-excluded", "image-unavailable", "table", "widget"])).join(" ");
  assert.match(warnings, /2 external or pasted images/i);
  assert.match(warnings, /1 stored image omitted by Text only/i);
  assert.match(warnings, /1 unavailable stored image will be omitted by your choice/i);
  assert.match(warnings, /1 table omitted by Skip tables/i);
  assert.match(warnings, /1 widget or table of contents/i);
});

test("slide text-space estimates grow with content and shrink in narrow columns", () => {
  const h = loadPlannerHelpers();
  const short = "A concise point.";
  const long = "This paragraph has many words and will naturally wrap across several lines when it is placed into a slide text box.";
  assert.equal(h.foliageEstimateTextLines(short, 0.84, 22), 1);
  assert.ok(h.foliageEstimateTextLines(long, 0.84, 22) > h.foliageEstimateTextLines(short, 0.84, 22));
  assert.ok(h.foliageEstimateTextLines(long, 0.37, 22) > h.foliageEstimateTextLines(long, 0.84, 22));
  assert.ok(h.foliageEstimateTextLines(long, 0.84, 28) > h.foliageEstimateTextLines(long, 0.84, 18));
});

test("generated slide text boxes allocate height by estimated wrapped lines", () => {
  assert.match(bundle, /weights=src\.map\(it=>foliageEstimateTextLines\(it\.text,w,it\.kind==="subhead"\?Math\.min\(22,baseFont\):baseFont\)\)/);
});
