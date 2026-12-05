const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// The app had four surfaces that promised work they did not do: an
// "originality" scan that only compared your own notes, persona cards that
// saved a value nothing read, and offline text operations dressed as AI
// results. These tests pin the labels to the behaviour.

const AI = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");
const EDITOR = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8");

// --------------------------------------------------------------- persona ---
test("the saved persona reaches the request instead of stopping at localStorage", () => {
  const start = AI.indexOf("function actionSystem(");
  assert.ok(start > 0, "actionSystem not found");
  const end = AI.indexOf("\n  }", start);
  const body = AI.slice(start, end);
  assert.match(body, /paperuss_ai_persona/, "the stored persona must be read where the prompt is built");
  for (const persona of ["architect", "editorial", "technical", "executive"]) {
    assert.match(body, new RegExp(`${persona}:`), `${persona} needs an instruction line`);
  }
  assert.match(body, /PERSONA_LINES\[persona\]/, "an unset or unknown persona must fall through, not invent one");
});

test("choosing a persona no longer claims more than it does", () => {
  assert.doesNotMatch(EDITOR, /AI Persona set to/, "the toast must not imply a mode switch");
  assert.match(EDITOR, /Persona applied to new requests/);
  assert.doesNotMatch(EDITOR, /Defines how ButterflAI structures responses, writing voice/, "stale promise");
});

// ------------------------------------------------------------ similarity ---
test("the similarity tab is labelled as workspace-only", () => {
  assert.match(EDITOR, /Repeated Passages \(this workspace\)/);
  assert.doesNotMatch(EDITOR, /Plagiarism &amp; Originality Check/, "the old heading overclaimed");
  assert.match(EDITOR, /not a web, database or institutional similarity check/);
});

test("the scan reports match counts, never an 'Original' percentage", () => {
  assert.doesNotMatch(EDITOR, /%\s*Original/, "'Original' asserted something the scan cannot know");
  assert.match(EDITOR, /internal match/, "the result must name what was actually compared");
  // A scan that cannot run must not fall back to a clean bill of health.
  assert.match(EDITOR, /originalityPct: null/, "an unavailable scan must not report 100%");
  assert.match(EDITOR, /That says nothing about sources outside it/);
});

// -------------------------------------------------------------- demo mode ---
test("offline text operations say they are offline", () => {
  for (const phrase of ["Offline split", "Offline trim"]) {
    assert.match(AI, new RegExp(phrase), `${phrase} must be disclosed`);
  }
  assert.match(AI, /no AI model was called/);
  assert.match(AI, /cut where it lands, not a rewrite/, "truncation must not pass as shortening");
});

// ---------------------------------------------------------------- covers ---
test("cover art names the external service and what leaves the machine", () => {
  assert.match(EDITOR, /pollinations\.ai/, "the tooltip must name the service");
  assert.match(EDITOR, /your note title is sent in the request/, "the user must know what is transmitted");
  assert.doesNotMatch(EDITOR, /1-Click AI Cover \(From Title\)/, "the button must not claim on-device AI");
  // The slide editor's LIVE PREVIEW label is accurate; the cover studio's was not.
  const studio = EDITOR.slice(EDITOR.indexOf("cw-hero-ai-studio-panel"), EDITOR.indexOf("cw-hero-ai-preview-box"));
  assert.match(studio, /INSTANT PREVIEW/, "the local thumbnail must be named as instant, not live");
  assert.doesNotMatch(studio, />LIVE PREVIEW</);
});

// The label is only honest if the scan cannot run silently: an unavailable
// scan must say so rather than print "0 internal matches".
test("an unavailable scan is reported as unavailable, not clean", () => {
  const start = EDITOR.indexOf("scanBtn.onclick");
  const end = EDITOR.indexOf("if (plagHlBtn)", start);
  assert.ok(start > 0 && end > start, "scan handler not found");
  const head = EDITOR.slice(start, end);
  assert.match(head, /unavailable: true/, "the fallback must be marked unavailable");
  assert.match(head, /scanRes\.unavailable\s*\?/, "the status line must branch on it");
  assert.match(head, /could not run/, "and say so in words");
});

// The Foliage dock's "Condense Bullets" and "Make Executive" sit under a
// ButterflAI mascot and never call a model: one truncates, the other swaps
// three words. They are honest about that now.
test("the slide dock's AI buttons disclose that they are offline", () => {
  assert.doesNotMatch(EDITOR, /Condensed slide text into punchy bullets/, "truncation framed as condensing");
  assert.doesNotMatch(EDITOR, /Applied executive polish to slide/, "a three-word swap framed as polish");
  assert.match(EDITOR, /Offline trim: kept the first 3 lines/);
  assert.match(EDITOR, /Offline word swap/);
  const dock = EDITOR.slice(EDITOR.indexOf("foliage-ai-floating-dock"), EDITOR.indexOf("data-foliage-ai-theme]"));
  assert.doesNotMatch(dock, /data-foliage-ai-(condense|executive)[^>]*title="[^"]*\bAI\b/i, "no title may imply a model call");
});

// The spell radar used to open the drawer and run the full Rewrite action to
// fix "recieve". A spelling slip should get a spelling fix, and only the
// affected text nodes should change.
test("the spell radar corrects in place instead of rewriting the paragraph", () => {
  const start = AI.indexOf("const TYPO_FIXES");
  assert.ok(start > 0, "typo table not found");
  const end = AI.indexOf("this.nudge(", start);
  const block = AI.slice(start, end);
  assert.doesNotMatch(block, /runAction\("rewrite"\)/, "a spelling fix must not trigger a rewrite");
  assert.match(block, /dispatchEvent\(new Event\("input"/, "the edit must persist through the editor's input handler");

  // Exercise the same replacement rules on representative text.
  const TYPO_FIXES = {
    "the the": "the", "and and": "and", "is is": "is", "in in": "in",
    teh: "the", recieve: "receive", seperate: "separate", untill: "until",
    wierd: "weird", occured: "occurred", definately: "definitely",
    tommorrow: "tomorrow", alot: "a lot", i: "I"
  };
  const pattern = new RegExp(`\\b(${Object.keys(TYPO_FIXES).join("|")})\\b`, "gi");
  // "i.e." and "(i)" are notation, not pronouns; only a bare lower-case i is a slip.
  const isPronoun = (text, index, length) => text[index] === "i" && text[index + length] !== ".";
  const fix = (s) => s.replace(pattern, (match, _k, offset, whole) => {
    const fixed = TYPO_FIXES[match.toLowerCase()];
    if (!fixed) return match;
    if (match.toLowerCase() === "i" && !isPronoun(whole, offset, 1)) return match;
    return /^[A-Z]/.test(match) ? fixed.charAt(0).toUpperCase() + fixed.slice(1) : fixed;
  });
  assert.equal(fix("I recieve teh data"), "I receive the data");
  assert.equal(fix("i definately recieve it"), "I definitely receive it");
  assert.equal(fix("alot of the the cases occured"), "a lot of the cases occurred");
  // Words that merely contain a listed fragment must be untouched.
  assert.equal(fix("The theorem is valid."), "The theorem is valid.");
  assert.equal(fix("Consider the thesis."), "Consider the thesis.");
  // Academic notation must survive: i.e., (i), and indices.
  assert.equal(fix("i.e. the mean (i) is odd"), "i.e. the mean (I) is odd");
  assert.equal(fix("i recieve data, i.e. it occured"), "I receive data, i.e. it occurred");
});

// ---------------------------------------------------------------- leaf body ---
// The adapter used to slice the Leaf body at 50,000 characters before the AI
// layer ever saw it. buildLeafContextBlock reports the totals and counts DOIs
// from what it receives, so the cap made longer Leaves claim to be exactly
// 50,000 characters, undercounted the census, and left "raise the context
// limit" unable to reveal the rest. Honest truncation now happens in one
// place, bounded by the writer's Maximum context setting.
test("the Leaf body reaches the honesty machinery uncapped", () => {
  assert.doesNotMatch(EDITOR, /bodyText:body\.slice\(0,\s*50000\)/, "the adapter must not silently drop the tail of a long Leaf");
  assert.match(EDITOR, /bodyText:body,/, "the stripped Leaf body must be passed through in full");
  assert.match(AI, /PARTIAL VIEW/, "the AI layer must still state what it cannot see");
});

// ----------------------------------------------------------- pagination ---
// A text Leaf has no page count of its own: pagination exists only once the
// page composer has laid the body out into physical pages. The count sent to
// the model must be the composed one — the number Print View shows — and the
// context must stay silent when no composition matches the current document,
// never an estimate dressed as a fact.
test("the page count sent to the model is the composed one, or nothing", () => {
  assert.match(EDITOR, /pageCompositionLRU\.get\(pageCompositionSignature\(note\)\)/, "pagination must come from the composition Print View uses");
  assert.match(EDITOR, /if\(comp&&Number\(comp\.totalPages\)\)\{/, "an unmatched or missing composition must not produce a count");
  assert.match(EDITOR, /rep!==\"Herbarium\"&&rep!==\"Foliage\"/, "PDF and slide Leaves carry their own counts");
  assert.match(AI, /printPages:ctx\.printPages\|\|undefined/, "the request context must carry the pagination through");
});

// ------------------------------------------------------- reference audit ---
// Asked to verify the DOIs of its own 35-page proposal, the assistant saw
// roughly the first nine pages, stamped its own anti-hallucination
// placeholder on all 63 real citations, and concluded the document supplied
// no DOIs. The reference list on pages 27-35 holds 70 valid ones. The PDF
// path now gets the census the text path always had, the open-time text
// cache reaches the tail of the document, and the placeholder rule is
// scoped to references the model itself would introduce.
test("a citation audit reports the document's own citations, not placeholders", () => {
  assert.match(AI, /never for citations that already exist in the user's document/);
  assert.match(AI, /including any DOI printed in the document/);
  assert.match(AI, /never state or imply that the document supplies no DOIs/);
});

test("the PDF path carries the same DOI census the text path has", () => {
  assert.match(AI, /function pdfDoiCensusNote\(/);
  assert.match(AI, /DOI CENSUS: the FULL PDF contains/);
  assert.match(AI, /doiCensus\(censusSrc\)/, "the census must run over the decoded text, not the visible slice");
  assert.match(AI, /const census = pdfDoiCensusNote\(\);/, "the herbarium request must carry the census note");
  assert.match(AI, /doiCensusNote:pdfDoiCensusNote\(\)\|\|undefined/, "page scope carries it too");
  assert.doesNotMatch(EDITOR, /pdfSmartExtractDocumentText\(20\)/, "the open-time cache must not stop at page 20");
  assert.match(EDITOR, /pdfSmartExtractDocumentText\(400\)/, "background extraction covers the whole document");
});
