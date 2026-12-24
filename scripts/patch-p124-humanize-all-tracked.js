/* P124 - make AI Generated Meter "Humanize all" also queue ButterflAI
 * provenance passages. Idempotent, latin1. */
const fs = require("fs");
const path = require("path");

const bundle13File = path.join(__dirname, "..", "assets", "bundle-13.js");
const bundle10File = path.join(__dirname, "..", "assets", "bundle-10.js");

function replaceLine(source, from, to, label) {
  if (source.includes(to)) return { source, changed: false };
  const first = source.indexOf(from);
  if (first < 0) throw new Error("anchor not found: " + label);
  if (source.indexOf(from, first + from.length) >= 0) throw new Error("anchor not unique: " + label);
  return { source: source.replace(from, () => to), changed: true };
}

let b13 = fs.readFileSync(bundle13File, "latin1");
let changed13 = false;

const EMPTY_OLD = "      return { totalWords: 0, aiTrackedWords: 0, aiHeuristicWords: 0, humanWords: 0, trackedPct: 0, heuristicPct: 0, combinedPct: 0, aiStylePct: 0, signatures: [], evidence: [] };";
const EMPTY_NEW = "      return { totalWords: 0, aiTrackedWords: 0, aiHeuristicWords: 0, humanWords: 0, trackedPct: 0, heuristicPct: 0, combinedPct: 0, aiStylePct: 0, signatures: [], evidence: [], trackedPassages: [] };";
let step = replaceLine(b13, EMPTY_OLD, EMPTY_NEW, "emptyResult");
b13 = step.source;
changed13 = changed13 || step.changed;

const SIG_OLD = "      const trackedSignatures = [];";
const SIG_NEW = [
  "      const trackedSignatures = [];",
  "      const trackedPassages = [];",
].join("\n");
step = replaceLine(b13, SIG_OLD, SIG_NEW, "trackedPassages declaration");
b13 = step.source;
changed13 = changed13 || step.changed;

const PUSH_OLD = "        trackedSignatures.push(blockSignature(el.textContent));";
const PUSH_NEW = [
  "        trackedSignatures.push(blockSignature(el.textContent));",
  '        const hostBlock = el.closest?.(AI_BLOCK_SELECTOR) || el;',
  '        const passage = String(hostBlock.textContent || "").trim().replace(/\\s+/g, " ");',
  '        if (passage) trackedPassages.push({ kind: String(hostBlock.tagName || "p").toLowerCase(), text: passage });',
].join("\n");
step = replaceLine(b13, PUSH_OLD, PUSH_NEW, "tracked passage collection");
b13 = step.source;
changed13 = changed13 || step.changed;

const OUT_OLD = "        evidence: evidence.slice(0, 12)";
const OUT_NEW = [
  "        evidence: evidence.slice(0, 12),",
  "        trackedPassages",
].join("\n");
step = replaceLine(b13, OUT_OLD, OUT_NEW, "analyze return");
b13 = step.source;
changed13 = changed13 || step.changed;

if (changed13) {
  fs.writeFileSync(bundle13File, b13, "latin1");
  console.log("assets/bundle-13.js: updated (P124 tracked passages)");
} else {
  console.log("assets/bundle-13.js: already current");
}

let b10 = fs.readFileSync(bundle10File, "latin1");
let changed10 = false;

const HELPER_OLD = "    // Show what made a block look machine-written. The plagiarism tab lists its";
const HELPER_NEW = [
  "    function meterHumanizeQueue(res) {",
  "      const queue = [];",
  "      const seen = new Set();",
  "      const add = (text) => {",
  '        const clean = String(text || "").trim();',
  "        if (!clean || seen.has(clean)) return;",
  "        seen.add(clean);",
  "        queue.push(clean);",
  "      };",
  '      (Array.isArray(res?.trackedPassages) ? res.trackedPassages : []).forEach((item) => add(typeof item === "string" ? item : item?.text));',
  '      (Array.isArray(res?.evidence) ? res.evidence : []).forEach((item) => add(item?.text));',
  "      return queue;",
  "    }",
  "    // Show what made a block look machine-written. The plagiarism tab lists its",
].join("\n");
step = replaceLine(b10, HELPER_OLD, HELPER_NEW, "meterHumanizeQueue helper");
b10 = step.source;
changed10 = changed10 || step.changed;

const QUEUE_RE = /const queue = \(Array\.isArray\(res\.evidence\) \? res\.evidence : \[\]\)\s*\.map\(\(e\) => String\(e\.text \|\| ""\)\.trim\(\)\)\s*\.filter\(Boolean\);/;
if (b10.includes("const queue = meterHumanizeQueue(res);")) {
  // already applied
} else if (QUEUE_RE.test(b10)) {
  b10 = b10.replace(QUEUE_RE, () => "const queue = meterHumanizeQueue(res);");
  changed10 = true;
} else {
  throw new Error("anchor not found: Humanize all queue construction");
}

if (changed10) {
  fs.writeFileSync(bundle10File, b10, "latin1");
  console.log("assets/bundle-10.js: updated (P124 Humanize all queue)");
} else {
  console.log("assets/bundle-10.js: already current");
}
