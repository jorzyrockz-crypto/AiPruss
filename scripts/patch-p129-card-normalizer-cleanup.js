/* P129 - trim two unnecessary pieces from the card normalizer:
 * - json.trim() is a no-op because the capture starts with { and ends with }.
 * - fold the whitespace before the optional closing colons into that group.
 * Idempotent, latin1. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "bundle-13.js");
const original = fs.readFileSync(file, "latin1");
let text = original;

function replaceOnce(source, from, to, label) {
  if (source.includes(to)) return source;
  const first = source.indexOf(from);
  if (first < 0) throw new Error("anchor not found: " + label);
  if (source.indexOf(from, first + from.length) >= 0) throw new Error("anchor not unique: " + label);
  return source.replace(from, () => to);
}

const OLD_RE = "    const cardRe = /`*[ \\t]*:{3,}[ \\t]*(task|event)[ \\t]*(\\{[\\s\\S]*?\\})[ \\t]*(?::{3,})?[ \\t]*`*/gi;";
const NEW_RE = "    const cardRe = /`*[ \\t]*:{3,}[ \\t]*(task|event)[ \\t]*(\\{[\\s\\S]*?\\})(?:[ \\t]*:{3,})?[ \\t]*`*/gi;";
text = replaceOnce(text, OLD_RE, NEW_RE, "card regex");

const OLD_REPLACE = '.replace(cardRe, (_, tag, json) => "\\n\\n:::" + tag.toLowerCase() + json.trim() + ":::\\n\\n")';
const NEW_REPLACE = '.replace(cardRe, (_, tag, json) => "\\n\\n:::" + tag.toLowerCase() + json + ":::\\n\\n")';
text = replaceOnce(text, OLD_REPLACE, NEW_REPLACE, "card replacement");

if (text !== original) {
  fs.writeFileSync(file, text, "latin1");
  console.log("assets/bundle-13.js: updated (P129 card normalizer cleanup)");
} else {
  console.log("assets/bundle-13.js: already current");
}
