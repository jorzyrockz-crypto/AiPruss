/* P126 - accept :::task and :::event cards that omit the closing ::: colons.
 * Idempotent, latin1, preserves line endings. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "bundle-13.js");
let text = fs.readFileSync(file, "latin1");

const OLD_RE = "    const cardRe = /`*[ \\t]*:{3,}[ \\t]*(task|event)[ \\t]*(\\{[\\s\\S]*?\\})[ \\t]*:{3,}[ \\t]*`*/gi;";
const NEW_RE = "    const cardRe = /`*[ \\t]*:{3,}[ \\t]*(task|event)[ \\t]*(\\{[\\s\\S]*?\\})[ \\t]*(?::{3,})?[ \\t]*`*/gi;";
const OLD_COMMENT = "  // card, extra colons (::::task{...}::::), or a card tucked inside a numbered";
const NEW_COMMENT = "  // card, extra colons (::::task{...}::::), missing closing colons, or a card inside a numbered";

if (text.includes(NEW_RE)) {
  console.log("assets/bundle-13.js: already current");
} else {
  if (!text.includes(OLD_RE)) throw new Error("anchor not found: cardRe");
  text = text.replace(OLD_RE, () => NEW_RE);
  if (text.includes(OLD_COMMENT)) text = text.replace(OLD_COMMENT, () => NEW_COMMENT);
  fs.writeFileSync(file, text, "latin1");
  console.log("assets/bundle-13.js: updated (P126 missing closing card colons)");
}
