/* P127 - use cheaperinference/beam-contributor as the FreeAI default model,
 * add it to the FreeAI model list, and disable hidden reasoning on FreeAI
 * requests. Idempotent, latin1. */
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

const OLD_PRESET = '    freeai: {label:"FreeAI", endpoint:"https://www.freeai.com/api/v1/chat/completions", model:"auto/chat:free", key:"required"},';
const NEW_PRESET = '    freeai: {label:"FreeAI", endpoint:"https://www.freeai.com/api/v1/chat/completions", model:"cheaperinference/beam-contributor", key:"required"},';
text = replaceOnce(text, OLD_PRESET, NEW_PRESET, "FreeAI default model");

const OLD_MODELS = '  const PROVIDER_MODELS={freeai:["auto/chat:free","auto/coding:free","auto/reasoning:free"]};';
const NEW_MODELS = '  const PROVIDER_MODELS={freeai:["cheaperinference/beam-contributor","auto/chat:free","auto/coding:free","auto/reasoning:free"]};';
text = replaceOnce(text, OLD_MODELS, NEW_MODELS, "FreeAI model list");

const REASONING_LINE = '      ...(provider === "freeai" ? { reasoning: { enabled: false } } : {})';
if (!text.includes(REASONING_LINE)) {
  const OLD_STREAM = '      stream: typeof onStream === "function"\r\r\n    };';
  const NEW_STREAM = '      stream: typeof onStream === "function",\r\r\n' + REASONING_LINE + '\r\r\n    };';
  text = replaceOnce(text, OLD_STREAM, NEW_STREAM, "reasoning off in FreeAI request body");
}

if (text !== original) {
  fs.writeFileSync(file, text, "latin1");
  console.log("assets/bundle-13.js: updated (P127 FreeAI Beam model with reasoning disabled)");
} else {
  console.log("assets/bundle-13.js: already current");
}
