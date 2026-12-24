/* P119 - local-only development keys for FreeAI.

   - Adds freeai:"freeai.com" to BUNDLED_PROVIDER_HOSTS (host lock) and lets
     bundledProviderKey() fall back to window.PAPERUSS_DEV_PROVIDER_KEYS.
   - The key map BUNDLED_PROVIDER_KEYS stays free of FreeAI.
   - Loads assets/dev-keys-loader.js before bundle-13.js in the HTML.
   - Adds the loader to the service-worker shell list.
   - Ignores assets/dev-keys.local.js in git and documents it.

   Idempotent, latin1, keeps line endings. */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function read(name) { return fs.readFileSync(path.join(root, name), "latin1"); }
function write(name, text) { fs.writeFileSync(path.join(root, name), text, "latin1"); }

function eolAfter(text, anchor) {
  const m = /^(\r\r\n|\r\n|\n)/.exec(text.slice(anchor));
  if (!m) throw new Error("no line break after anchor: " + JSON.stringify(text.slice(anchor - 30, anchor + 30)));
  return m[1];
}

function replaceOnce(text, from, to, file) {
  const i = text.indexOf(from);
  if (i < 0) throw new Error(`${file}: anchor not found: ${from.slice(0, 80)}`);
  if (text.indexOf(from, i + from.length) >= 0) throw new Error(`${file}: anchor not unique: ${from.slice(0, 80)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}

function patchBundle(text) {
  const file = "assets/bundle-13.js";
  if (!text.includes('cohere:"api.cohere.ai",freeai:"freeai.com"')) {
    text = replaceOnce(
      text,
      '  const BUNDLED_PROVIDER_HOSTS={groq:"api.groq.com",openrouter:"openrouter.ai",gemini:"generativelanguage.googleapis.com",requesty:"router.requesty.ai",cohere:"api.cohere.ai"};',
      '  const BUNDLED_PROVIDER_HOSTS={groq:"api.groq.com",openrouter:"openrouter.ai",gemini:"generativelanguage.googleapis.com",requesty:"router.requesty.ai",cohere:"api.cohere.ai",freeai:"freeai.com"};',
      file
    );
  }
  if (!text.includes("function devProviderKey(")) {
    const anchor = text.indexOf("  function bundledProviderKey(settings){");
    if (anchor < 0) throw new Error(`${file}: bundledProviderKey not found`);
    const eol = eolAfter(text, anchor + "  function bundledProviderKey(settings){".length);
    const devFn = '  function devProviderKey(provider){try{const dev=typeof window!=="undefined"&&window.PAPERUSS_DEV_PROVIDER_KEYS;const value=dev&&typeof dev[provider]==="string"?dev[provider].trim():"";return value}catch{return ""}}';
    text = text.slice(0, anchor) + devFn + eol + text.slice(anchor);
  }
  if (text.includes("const key=BUNDLED_PROVIDER_KEYS[settings.provider],host=BUNDLED_PROVIDER_HOSTS[settings.provider];")) {
    const from = "    const key=BUNDLED_PROVIDER_KEYS[settings.provider],host=BUNDLED_PROVIDER_HOSTS[settings.provider];";
    const i = text.indexOf(from);
    if (text.indexOf(from, i + from.length) >= 0) throw new Error(`${file}: key line not unique`);
    const eol = eolAfter(text, i + from.length);
    const replacement = "    const host=BUNDLED_PROVIDER_HOSTS[settings.provider];" + eol +
      "    const key=BUNDLED_PROVIDER_KEYS[settings.provider]||devProviderKey(settings.provider);";
    text = text.slice(0, i) + replacement + text.slice(i + from.length);
  }
  if (!text.includes("||devProviderKey(settings.provider)")) throw new Error(`${file}: dev key fallback missing`);
  return text;
}

function patchHtml(text) {
  const file = "PapeRuss-v60.1.0-tablet-edition.html";
  const m = /<script src="assets\/bundle-13\.js\?v=(\d+)"><\/script>/.exec(text);
  if (!m) throw new Error(`${file}: bundle-13 script tag not found`);
  const tagStart = m.index;
  if (text.slice(Math.max(0, tagStart - 160), tagStart).includes("assets/dev-keys-loader.js")) return text;
  const eol = eolAfter(text, tagStart + m[0].length);
  const line = `<script src="assets/dev-keys-loader.js?v=${m[1]}"></script>`;
  return text.slice(0, tagStart) + line + eol + text.slice(tagStart);
}

function patchServiceWorker(text) {
  const file = "paperuss-sw.js";
  const m = /^(  "\.\/assets\/bundle-13\.js\?v=(\d+)",)/m.exec(text);
  if (!m) throw new Error(`${file}: bundle-13 shell entry not found`);
  const lineStart = m.index;
  if (text.includes('"./assets/dev-keys-loader.js?v=')) return text;
  const eol = eolAfter(text, lineStart + m[1].length);
  return text.slice(0, lineStart) + `  "./assets/dev-keys-loader.js?v=${m[2]}",` + eol + text.slice(lineStart);
}

function patchGitignore(text) {
  if (/(^|\r?\n)assets\/dev-keys\.local\.js(\r?\n|$)/.test(text)) return text;
  const eol = /\r\n/.test(text) ? "\r\n" : "\n";
  const trimmed = text.replace(/\r?\n$/, "");
  return trimmed + eol + "assets/dev-keys.local.js" + eol;
}

function patchDocs(text) {
  const file = "docs/ai-providers.md";
  if (text.includes("## Local development keys")) return text;
  const eol = /\r\n/.test(text) ? "\r\n" : "\n";
  const section = [
    "",
    "## Local development keys",
    "",
    "For local development you can use a FreeAI token without putting it in git or in the published app:",
    "",
    "1. Copy `assets/dev-keys.local.js.example` to `assets/dev-keys.local.js`.",
    "2. Paste your token as `freeai: \"...\"` and keep the file unchanged otherwise.",
    "3. Serve the app from `localhost` or `127.0.0.1`, or open it from a local file.",
    "",
    "`assets/dev-keys.local.js` is listed in `.gitignore`. The tracked loader `assets/dev-keys-loader.js` loads it only on loopback or `file:` pages, so the published site never requests it. A development key is still locked to the official `https://freeai.com/api/v1/chat/completions` endpoint and is never sent to another host or another provider. A token typed in AI settings overrides it and stays in this tab's `sessionStorage`.",
  ].join(eol);
  const trimmed = text.replace(/(\r?\n)+$/, "");
  return trimmed + eol + section + eol;
}

function patchReadme(text) {
  if (text.includes("assets/dev-keys.local.js.example")) return text;
  const anchor = "**Keys ship with the app for development.**";
  const i = text.indexOf(anchor);
  if (i < 0) throw new Error("README.md: keys paragraph not found");
  const lineEnd = text.indexOf("\n", i);
  if (lineEnd < 0) throw new Error("README.md: keys paragraph has no line end");
  const eol = text[lineEnd - 1] === "\r" ? "\r\n" : "\n";
  const line = "For local development, you can load your own FreeAI token from a git-ignored file: copy `assets/dev-keys.local.js.example` to `assets/dev-keys.local.js`. Details: [docs/ai-providers.md](docs/ai-providers.md#local-development-keys).";
  return text.slice(0, lineEnd + 1) + line + eol + text.slice(lineEnd + 1);
}

function main() {
  const files = [
    ["assets/bundle-13.js", patchBundle],
    ["PapeRuss-v60.1.0-tablet-edition.html", patchHtml],
    ["paperuss-sw.js", patchServiceWorker],
    [".gitignore", patchGitignore],
    ["docs/ai-providers.md", patchDocs],
    ["README.md", patchReadme],
  ];
  for (const [name, patch] of files) {
    const before = read(name);
    const after = patch(before);
    if (after !== before) write(name, after);
    console.log(`${name}: ${after !== before ? "updated" : "already current"}`);
  }
}

if (require.main === module) main();

module.exports = { patchBundle, patchHtml, patchServiceWorker, patchGitignore, patchDocs, patchReadme };
