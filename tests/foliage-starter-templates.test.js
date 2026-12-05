const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "utf8").replace(/\r/g, "");
const start = bundle.indexOf("    researchBrief:{");
const end = bundle.indexOf("    monoGrid:{", start);
assert.ok(start >= 0 && end > start, "Research Brief must be registered among starter templates");
const researchBrief = bundle.slice(start, end);

test("Research Brief starter has a useful evidence-first six-slide sequence", () => {
  assert.equal((researchBrief.match(/foliageTplSlide\(/g) || []).length, 6);
  for (const topic of ["Research question", "What the evidence shows", "Show your evidence", "Implications & limits", "What to remember"]) {
    assert.ok(researchBrief.includes(topic), `missing practical slide type: ${topic}`);
  }
});

test("Research Brief uses explicit replaceable prompts, not example research claims", () => {
  for (const prompt of [
    "[Working title or research question]", "[Key finding - one sentence, faithful to the source.]",
    "[Author, year, title, DOI or URL]", "[What does the evidence not establish?]",
    "[One careful, evidence-based conclusion.]", "[question, action, or follow-up to pursue]",
  ]) assert.ok(researchBrief.includes(prompt), `missing explicit prompt: ${prompt}`);
  assert.doesNotMatch(researchBrief, /\b(?:72%|3\.4×|18 mo)\b/, "avoid plausible-looking fabricated example metrics");
});

test("starter gallery reports the actual deck length and current template count", () => {
  assert.match(bundle, /starter-templates-r2/);
  assert.match(bundle, /\$\{deck\.slides\.length\} starter slides/);
  assert.match(bundle, /Choose one of 11 original Foliage decks/);
  assert.match(bundle, /slide counts vary by layout/);
});
