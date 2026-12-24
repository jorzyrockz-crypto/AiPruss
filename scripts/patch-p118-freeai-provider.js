/* P118 - FreeAI provider for ButterflAI.

   Adds FreeAI (https://freeai.com/api/v1) as an OpenAI-compatible provider:
   - preset: endpoint https://freeai.com/api/v1/chat/completions,
     default model auto/chat:free;
   - model selector with auto/chat:free, auto/coding:free and
     auto/reasoning:free;
   - provider tile, drawer menu entry and fallback option;
   - freeai.com added to the endpoint owner map.

   The FreeAI token is never bundled. It lives only in the current tab's
   sessionStorage (or memory) after the user pastes it in AI settings.
   Idempotent, latin1, keeps line endings. */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const bundleFile = path.join(root, "assets", "bundle-13.js");
const docsFile = path.join(root, "docs", "ai-providers.md");
const readmeFile = path.join(root, "README.md");
const productFile = path.join(root, "PRODUCT.md");

function mustFind(text, anchor, file) {
  const i = text.indexOf(anchor);
  if (i < 0) throw new Error(`${file}: anchor not found: ${anchor.slice(0, 70)}`);
  if (text.indexOf(anchor, i + anchor.length) >= 0) {
    throw new Error(`${file}: anchor not unique: ${anchor.slice(0, 70)}`);
  }
  return i;
}

function replaceOnce(text, from, to, file) {
  if (text.includes(to)) return text;
  mustFind(text, from, file);
  return text.replace(from, () => to);
}

function appendLineAfter(text, anchor, addedLine, file) {
  const i = mustFind(text, anchor, file);
  const end = i + anchor.length;
  const m = /^(\r\r\n|\r\n|\n)/.exec(text.slice(end));
  if (!m) throw new Error(`${file}: no line break after anchor: ${anchor.slice(0, 60)}`);
  const eol = m[1];
  const restStart = end + eol.length;
  // Idempotent: the added line is already the next line.
  if (text.slice(restStart, restStart + addedLine.length).replace(/\r/g, "") === addedLine.replace(/\r/g, "") &&
      /^(?:\r\r\n|\r\n|\n)/.test(text.slice(restStart + addedLine.length))) {
    return text;
  }
  return text.slice(0, restStart) + addedLine + eol + text.slice(restStart);
}

const MODEL_INPUT = '<label><span>Model</span><input name="model" value="${esc(s.model)}" placeholder="${esc(preset?.model||"model name")}"></label>';
const MODEL_SELECT = '<label><span>Model</span>${Array.isArray(PROVIDER_MODELS[s.provider])?`<select name="model">${[...new Set([...PROVIDER_MODELS[s.provider],...(s.model?[s.model]:[])])].map(m=>`<option value="${esc(m)}" ${m===s.model?"selected":""}>${esc(m)}</option>`).join("")}</select>`:`<input name="model" value="${esc(s.model)}" placeholder="${esc(preset?.model||"model name")}">`}</label>';

function patchBundle(text) {
  const f = "assets/bundle-13.js";
  text = appendLineAfter(
    text,
    '    openrouter: {label:"OpenRouter", endpoint:"https://openrouter.ai/api/v1/chat/completions", model:"openrouter/free", key:"required"},',
    '    freeai: {label:"FreeAI", endpoint:"https://freeai.com/api/v1/chat/completions", model:"auto/chat:free", key:"required"},',
    f
  );
  if (!text.includes("const PROVIDER_MODELS=")) {
    const anchor = "  // These existing keys are intentionally included by the project owner.";
    const i = mustFind(text, anchor, f);
    const m = /^(\r\r\n|\r\n|\n)/.exec(text.slice(i + anchor.length));
    const eol = m ? m[1] : "\n";
    text = text.slice(0, i) + '  const PROVIDER_MODELS={freeai:["auto/chat:free","auto/coding:free","auto/reasoning:free"]};' + eol + text.slice(i);
  }
  text = appendLineAfter(
    text,
    '    openrouter: { short: "Router",     kind: "cloud",   icon: "globe" },',
    '    freeai:     { short: "FreeAI",     kind: "cloud",   icon: "sparkles" },',
    f
  );
  text = replaceOnce(
    text,
    '  const PROVIDER_ORDER = ["groq","gemini","openrouter","ovhcloud","requesty","cohere","compatible","bridge","builtin","demo","none"];',
    '  const PROVIDER_ORDER = ["groq","gemini","openrouter","freeai","ovhcloud","requesty","cohere","compatible","bridge","builtin","demo","none"];',
    f
  );
  text = replaceOnce(
    text,
    '"api.cohere.ai":"cohere","oai.endpoints.kepler.ai.cloud.ovh.net":"ovhcloud"};',
    '"api.cohere.ai":"cohere","freeai.com":"freeai","oai.endpoints.kepler.ai.cloud.ovh.net":"ovhcloud"};',
    f
  );
  text = replaceOnce(
    text,
    '  const FAILOVER_PROVIDER_ORDER = ["groq","gemini","openrouter","requesty","cohere","compatible","bridge"];',
    '  const FAILOVER_PROVIDER_ORDER = ["groq","gemini","openrouter","freeai","requesty","cohere","compatible","bridge"];',
    f
  );
  text = replaceOnce(
    text,
    '["groq","gemini","openrouter","requesty","cohere","compatible","bridge"].includes(id)',
    '["groq","gemini","openrouter","freeai","requesty","cohere","compatible","bridge"].includes(id)',
    f
  );
  text = appendLineAfter(
    text,
    '      openrouter:"Use openrouter/free or a currently free model. Others may bill.",',
    '      freeai:"FreeAI is free and OpenAI-compatible. Create a free token at freeai.com/settings/api and paste it in API key. Free models only; models and capacity can change.",',
    f
  );
  text = replaceOnce(text, MODEL_INPUT, MODEL_SELECT, f);
  return text;
}

function patchDocs(text) {
  const f = "docs/ai-providers.md";
  text = appendLineAfter(
    text,
    "- **OpenRouter.** Default model `openrouter/free`. An API key is required.",
    "- **FreeAI.** Default model `auto/chat:free`. Models: `auto/chat:free`, `auto/coding:free` and `auto/reasoning:free`. An API key is required. Create a free token at [freeai.com/settings/api](https://freeai.com/settings/api). The token is not included in the app; it stays in the current tab's `sessionStorage`.",
    f
  );
  return text;
}

function patchReadme(text) {
  const f = "README.md";
  text = appendLineAfter(
    text,
    "| OpenRouter | An API key. The included public key may be exhausted. |",
    "| FreeAI | Your own FreeAI token from freeai.com/settings/api. The token is not included. Free models only. |",
    f
  );
  return text;
}

function patchProduct(text) {
  return replaceOnce(
    text,
    "Groq, Google Gemini, OpenRouter, OVHcloud,",
    "Groq, Google Gemini, OpenRouter, FreeAI, OVHcloud,",
    "PRODUCT.md"
  );
}

function patchFile(file, patch) {
  const before = fs.readFileSync(file, "latin1");
  const after = patch(before);
  if (after !== before) fs.writeFileSync(file, after, "latin1");
  return after !== before;
}

function main() {
  const changed = [
    ["assets/bundle-13.js", bundleFile, patchBundle],
    ["docs/ai-providers.md", docsFile, patchDocs],
    ["README.md", readmeFile, patchReadme],
    ["PRODUCT.md", productFile, patchProduct],
  ].map(([name, file, patch]) => `${name}: ${patchFile(file, patch) ? "updated" : "already current"}`);
  console.log(changed.join("\n"));
}

if (require.main === module) main();

module.exports = { patchBundle, patchDocs, patchReadme, patchProduct };
