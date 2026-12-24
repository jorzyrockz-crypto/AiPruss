/* P122 - accept FreeAI card syntax drift (backticks, extra or missing colons,
 * list wrappers) around :::task and :::event cards. Normalise once when the
 * reply is stored, and in both renderers. Idempotent, latin1. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "bundle-13.js");
let text = fs.readFileSync(file, "latin1");

const NORMALIZER = [
  "  // FreeAI and other free models drift on task/event cards: backticks, extra or",
  "  // missing colons, or a list marker before the card. Normalise every card to",
  "  // the canonical standalone form before storage or a renderer reads it.",
  "  function normalizeAiCardSyntax(raw){",
  '    const text = String(raw ?? "").replace(/\\r\\n?/g, "\\n");',
  "    const cardRe = /`*[ \\t]*:{3,}[ \\t]*(task|event)[ \\t]*(\\{[\\s\\S]*?\\})[ \\t]*(?::{3,})?[ \\t]*`*/gi;",
  "    return text",
  '      .replace(cardRe, (_, tag, json) => "\\n\\n:::" + tag.toLowerCase() + json.trim() + ":::\\n\\n")',
  '      .replace(/^[ \\t]*(?:\\d+[.)]|[-*+\\u2022>])[ \\t]*(?=\\n+:::(?:task|event)\\{)/gm, "")',
  '      .replace(/\\n{3,}/g, "\\n\\n")',
  "      .trim();",
  "  }"
].join("\n");

const OLD_NORMALIZER = [
  "  // FreeAI and other free models drift on card syntax: backticks around a",
  "  // card, extra colons (::::task{...}::::), missing closing colons, or a card inside a numbered",
  "  // or bulleted line. Normalise every task and event card to the one canonical",
  "  // standalone form before a tidy pass or renderer reads it.",
  "  function normalizeAiCardSyntax(raw){",
  '    let text = String(raw ?? "").replace(/\\r\\n?/g, "\\n");',
  "    if(!text.trim()) return text;",
  "    const cardRe = /`*[ \\t]*:{3,}[ \\t]*(task|event)[ \\t]*(\\{[\\s\\S]*?\\})[ \\t]*(?::{3,})?[ \\t]*`*/gi;",
  "    text = text.replace(cardRe, function(_, tag, json){",
  '      return "\\n\\n:::" + tag.toLowerCase() + String(json || "").trim() + ":::\\n\\n";',
  "    });",
  "    // A list marker alone on its line only introduced the card. Remove it.",
  '    text = text.replace(/^[ \\t]*(?:\\d+[.)]|[-*+\\u2022>])[ \\t]*(?=\\n+:::(?:task|event)\\{)/gm, "");',
  '    return text.replace(/\\n{3,}/g, "\\n\\n").trim();',
  "  }"
].join("\n");

const POLISH_ANCHOR = "  function polishBriefingMarkdown(md){";
const TEXT_ANCHOR = '    let text = String(md ?? "").replace(/\\r\\n?/g, "\\n").trim();';
const POLISH_HOOK = "\n    text = normalizeAiCardSyntax(text);";
const RUN_ANCHOR = '      let text = String(typeof rawRes === "object" && rawRes !== null ? (rawRes.text || "") : (rawRes || "")).trim();';
const RUN_HOOK = RUN_ANCHOR + "\n      text = normalizeAiCardSyntax(text);";
const FORMAT_ANCHOR = "  function formatAiMarkdown(raw){";
const EDITOR_ANCHOR = "  function aiMarkdownToEditorHtml(raw) {";

function replaceOnce(source, from, to, label) {
  const first = source.indexOf(from);
  if (first < 0) throw new Error("anchor not found: " + label);
  if (source.indexOf(from, first + from.length) >= 0) throw new Error("anchor not unique: " + label);
  return source.replace(from, () => to);
}

function verify(source) {
  if (!source.includes(NORMALIZER)) throw new Error("final normalizer is missing");
  if (!source.includes(RUN_HOOK)) throw new Error("reply pipeline hook is missing");
  if (!source.includes(FORMAT_ANCHOR + " raw = normalizeAiCardSyntax(raw);")) throw new Error("chat renderer hook is missing");
  if (!source.includes(EDITOR_ANCHOR + " raw = normalizeAiCardSyntax(raw);")) throw new Error("note editor hook is missing");
  if (!source.includes(TEXT_ANCHOR)) throw new Error("briefing tidy anchor is missing");
  if (source.includes(POLISH_HOOK)) throw new Error("redundant briefing tidy hook is present");
  const calls = (source.match(/normalizeAiCardSyntax\(/g) || []).length;
  if (calls !== 4) throw new Error("expected exactly 4 normalizer references (definition + 3 hooks), found " + calls);
}

if (text.includes("function normalizeAiCardSyntax(raw){")) {
  let repaired = text;
  if (!repaired.includes(NORMALIZER)) {
    if (repaired.includes(OLD_NORMALIZER)) repaired = replaceOnce(repaired, OLD_NORMALIZER, NORMALIZER, "normalizer");
    else throw new Error("unknown normalizer shape");
  }
  if (repaired.includes(POLISH_HOOK)) repaired = repaired.replace(POLISH_HOOK, "");
  verify(repaired);
  if (repaired !== text) {
    fs.writeFileSync(file, repaired, "latin1");
    console.log("assets/bundle-13.js: repaired (P122 card drift normalizer)");
  } else {
    console.log("assets/bundle-13.js: already current");
  }
} else {
  text = replaceOnce(text, POLISH_ANCHOR, NORMALIZER + "\n" + POLISH_ANCHOR, "polishBriefingMarkdown");
  text = replaceOnce(text, RUN_ANCHOR, RUN_HOOK, "reply pipeline hook");
  text = replaceOnce(text, FORMAT_ANCHOR, FORMAT_ANCHOR + " raw = normalizeAiCardSyntax(raw);", "chat renderer hook");
  text = replaceOnce(text, EDITOR_ANCHOR, EDITOR_ANCHOR + " raw = normalizeAiCardSyntax(raw);", "note editor hook");
  verify(text);
  fs.writeFileSync(file, text, "latin1");
  console.log("assets/bundle-13.js: updated (P122 card drift normalizer)");
}
