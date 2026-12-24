/* P125 - make the summarize prompt require real compression instead of
 * copying the source text. Idempotent, latin1. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "bundle-13.js");
let text = fs.readFileSync(file, "latin1");

const OLD_LINE = '    summarize:{label:"Summarize",icon:"scan-text",mode:"text",prompt:"Summarize the provided content into a concise, accurate version. Keep the source terminology and the original language. Do not add facts. Return only the summary, with no preamble."},';
const NEW_LINE = '    summarize:{label:"Summarize",icon:"scan-text",mode:"text",prompt:"Summarize the provided content into a shorter, accurate version. Compress it to about half the source word count or less. Do not copy sentences or long phrases verbatim; merge related points and cut filler. Keep the source terminology, the original language, and the key facts, numbers, names and dates. Do not add facts. Return only the summary, with no preamble."},';

if (text.includes(NEW_LINE)) {
  console.log("assets/bundle-13.js: already current");
} else {
  const first = text.indexOf(OLD_LINE);
  if (first < 0) throw new Error("anchor not found: summarize prompt");
  if (text.indexOf(OLD_LINE, first + OLD_LINE.length) >= 0) throw new Error("anchor not unique: summarize prompt");
  text = text.replace(OLD_LINE, () => NEW_LINE);
  fs.writeFileSync(file, text, "latin1");
  console.log("assets/bundle-13.js: updated (P125 summarize compression)");
}
