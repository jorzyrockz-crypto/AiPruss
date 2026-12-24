/* P120 - FreeAI www endpoint + local development proxy.

   - FreeAI's canonical base is https://www.freeai.com/api/v1. The old
     https://freeai.com host answers with a 308 redirect, which breaks
     browser preflight requests. The preset, host lock and owner map move
     to www.freeai.com, and saved freeai.com settings migrate.
   - FreeAI sends no CORS header, so a browser page cannot call it directly.
     On http://localhost / http://127.0.0.1 the app now sends FreeAI requests
     to the same-origin path /freeai-api/v1/chat/completions. The local dev
     server scripts/serve-local.js serves the app and forwards that path to
     https://www.freeai.com/api/ with the token added server-side.
   - Any edited custom endpoint is still called directly.

   Idempotent, latin1, keeps line endings. */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const file = "assets/bundle-13.js";
const OLD_ENDPOINT = "https://freeai.com/api/v1/chat/completions";
const NEW_ENDPOINT = "https://www.freeai.com/api/v1/chat/completions";

function replaceOnce(text, from, to) {
  const i = text.indexOf(from);
  if (i < 0) throw new Error(`anchor not found: ${from.slice(0, 90)}`);
  if (text.indexOf(from, i + from.length) >= 0) throw new Error(`anchor not unique: ${from.slice(0, 90)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}

function eolAt(text, index) {
  const m = /^(\r\r\n|\r\n|\n)/.exec(text.slice(index));
  if (!m) throw new Error("no line break at " + index);
  return m[1];
}

function patchBundle(text) {
  if (text.includes(`endpoint:"${OLD_ENDPOINT}"`)) {
    text = text.replace(`endpoint:"${OLD_ENDPOINT}"`, `endpoint:"${NEW_ENDPOINT}"`);
  }
  if (!text.includes(`freeai: {label:"FreeAI", endpoint:"${NEW_ENDPOINT}", model:"auto/chat:free", key:"required"},`)) {
    throw new Error("FreeAI preset missing");
  }
  if (text.includes('freeai:"freeai.com"')) {
    text = text.replace('cohere:"api.cohere.ai",freeai:"freeai.com"', 'cohere:"api.cohere.ai",freeai:"www.freeai.com"');
  }
  if (!text.includes('freeai:"www.freeai.com"')) throw new Error("FreeAI host lock missing");
  if (text.includes('"api.cohere.ai":"cohere","freeai.com":"freeai",')) {
    text = text.replace('"api.cohere.ai":"cohere","freeai.com":"freeai",', '"api.cohere.ai":"cohere","www.freeai.com":"freeai","freeai.com":"freeai",');
  }
  if (!text.includes('"www.freeai.com":"freeai"')) throw new Error("FreeAI endpoint owner missing");

  const oldNote = 'freeai:"FreeAI is free and OpenAI-compatible. Create a free token at freeai.com/settings/api and paste it in API key. Free models only; models and capacity can change.",';
  const newNote = 'freeai:"FreeAI is free and OpenAI-compatible. Create a free token at freeai.com/settings/api and paste it in API key. FreeAI blocks direct browser calls, so on localhost the app uses the local dev proxy from node scripts/serve-local.js. Free models only; models and capacity can change.",';
  if (text.includes(oldNote)) text = text.replace(oldNote, newNote);
  if (!text.includes("local dev proxy from node scripts/serve-local.js")) throw new Error("FreeAI note missing");

  // Migrate saved non-www FreeAI endpoints.
  const legacyLine = `      const legacyFreeAi="${OLD_ENDPOINT}";`;
  if (!text.includes(legacyLine)) {
    const anchor = "      saved.providerConfigs=configs;";
    const i = text.indexOf(anchor);
    if (i < 0) throw new Error("loadSettings anchor missing");
    const eol = eolAt(text, i + anchor.length);
    const added = [
      legacyLine,
      '      if(saved.provider==="freeai"&&saved.endpoint===legacyFreeAi){saved.endpoint=PROVIDER_PRESETS.freeai.endpoint;migrate=true}',
      "      if(configs.freeai&&configs.freeai.endpoint===legacyFreeAi){configs.freeai.endpoint=PROVIDER_PRESETS.freeai.endpoint;migrate=true}",
    ].join(eol);
    text = text.slice(0, i) + added + eol + text.slice(i);
  }

  // Add the loopback proxy selector and route FreeAI through it.
  if (!text.includes("function localFreeAiProxyEndpoint(")) {
    const startAnchor = "  function getKnownProviders(settings=state.settings,token=state.sessionToken){";
    const endAnchor = "  function providerConfiguredForFailover(provider){";
    const a = text.indexOf(startAnchor), b = text.indexOf(endAnchor, a);
    if (a < 0 || b < 0) throw new Error("getKnownProviders block missing");
    const eol = eolAt(text, a + startAnchor.length);
    const block = [
      "  function localFreeAiProxyEndpoint(settings){",
      "    try{",
      '      const local=typeof location!=="undefined"&&location.protocol==="http:"&&["localhost","127.0.0.1","[::1]"].includes(location.hostname);',
      '      if(!local||settings?.provider!=="freeai")return "";',
      '      const endpoint=String(settings.endpoint||"").trim();',
      "      const official=PROVIDER_PRESETS.freeai.endpoint;",
      `      return !endpoint||endpoint===official||endpoint==="${OLD_ENDPOINT}"?location.origin+"/freeai-api/v1/chat/completions":"";`,
      '    }catch{return ""}',
      "  }",
      "  function getKnownProviders(settings=state.settings,token=state.sessionToken){",
      "    const result={};",
      "    for(const [id,preset] of Object.entries(PROVIDER_PRESETS)){",
      "      const selected=id===settings.provider,stored=settings.providerConfigs?.[id]||{};",
      "      const configuredEndpoint=selected?settings.endpoint:(stored.endpoint||preset.endpoint);",
      '      const proxy=id==="freeai"?localFreeAiProxyEndpoint({...settings,provider:id,endpoint:configuredEndpoint}):"";',
      "      const endpoint=proxy||configuredEndpoint;",
      "      const model=selected?settings.model:(stored.model||preset.model);",
      '      const ownToken=selected&&preset.key!=="none"?token:String(state.sessionTokens?.[id]||"").trim();',
      "      const providerSettings={...settings,provider:id,endpoint:configuredEndpoint};",
      "      result[id]={provider:id,label:preset.label,endpoint,model,",
      '        token:resolveProviderToken(providerSettings,ownToken),requiresKey:proxy?false:preset.key==="required"};',
      "    }",
      "    return result;",
      "  }",
      "",
    ].join(eol);
    text = text.slice(0, a) + block + text.slice(b);
  }
  if (!text.includes('location.origin+"/freeai-api/v1/chat/completions"')) throw new Error("proxy endpoint missing");

  // Provider status: the loopback proxy is ready without a browser key.
  const statusAnchor = '    if(preset && preset.key === "required" && !hasKey) return { state:"error", label:"API key missing" };';
  if (!text.includes('label:"Local dev proxy"')) {
    const i = text.indexOf(statusAnchor);
    if (i < 0) throw new Error("providerStatus anchor missing");
    const eol = eolAt(text, i + statusAnchor.length);
    const added = '    if(key === "freeai" && typeof localFreeAiProxyEndpoint === "function" && localFreeAiProxyEndpoint({ ...state.settings, provider:"freeai", endpoint: PROVIDER_PRESETS.freeai.endpoint })) return { state:"ready", label:"Local dev proxy" };';
    text = text.slice(0, i) + added + eol + text.slice(i);
  }

  // Clear hint when the dev server is not the one serving the app.
  if (!text.includes('Local FreeAI proxy error')) {
    const re = /    if \(!res\.ok\) \{(\r\r\n|\r\n|\n)      const t = await res\.text\(\)\.catch\(\(\) => ""\);(\r\r\n|\r\n|\n)      throw new Error\(`Endpoint \$\{res\.status\}: \$\{t\.slice\(0, 160\)\}`\);(\r\r\n|\r\n|\n)    \}/;
    const m = re.exec(text);
    if (!m) throw new Error("callSingleProvider error block missing");
    const [whole, e1, e2, e3] = m;
    const replacement = [
      "    if (!res.ok) {",
      '      const t = await res.text().catch(() => "");',
      '      if (endpoint.includes("/freeai-api/")) throw new Error(`Local FreeAI proxy error (${res.status}): ${t.slice(0, 160)}. Start the app with "node scripts/serve-local.js" and check your FreeAI token.`);',
      "      throw new Error(`Endpoint ${res.status}: ${t.slice(0, 160)}`);",
      "    }",
    ].join(e1);
    // Keep the first line ending style used by this block.
    text = text.replace(whole, replacement.replace(/\r\r\n|\r\n|\n/g, e1 === "\r\r\n" ? "\r\r\n" : e1 === "\r\n" ? "\r\n" : "\n")
      .replace(new RegExp(escapeRe(e1), "g"), e1));
    void e2; void e3;
  }
  return text;
}

function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

function patchDocs(text) {
  text = text.replace(/https:\/\/freeai\.com\/api\/v1\/chat\/completions/g, NEW_ENDPOINT);
  const marker = "## Local development keys";
  const i = text.indexOf(marker);
  if (i >= 0) {
    const next = text.indexOf("\n## ", i + marker.length);
    const sectionEnd = next < 0 ? text.length : next + 1;
    const eol = /\r\n/.test(text) ? "\r\n" : "\n";
    const section = [
      "## Local development keys",
      "",
      "FreeAI sends no CORS header, so a web page cannot call it directly. For local development, run the zero-dependency dev server:",
      "",
      "```sh",
      "node scripts/serve-local.js",
      "```",
      "",
      "It serves the app at `http://127.0.0.1:8100/PapeRuss-v60.1.0-tablet-edition.html` and forwards `/freeai-api/*` to `https://www.freeai.com/api/*`. On `localhost` or `127.0.0.1`, the FreeAI provider uses that same-origin proxy path automatically.",
      "",
      "The proxy uses your token in this order: the `Authorization` header from the page (a token pasted in AI settings, or a dev key loaded below), then the `FREEAI_API_KEY` environment variable, then `assets/dev-keys.local.js`.",
      "",
      "To keep a token in a local file: copy `assets/dev-keys.local.js.example` to `assets/dev-keys.local.js` and paste it as `freeai: \"...\"`. `assets/dev-keys.local.js` is listed in `.gitignore`. The tracked loader `assets/dev-keys-loader.js` loads it only on loopback or `file:` pages, so the published site never requests it. A development key is still locked to the official `https://www.freeai.com/api/v1/chat/completions` endpoint and is never sent to another host or another provider. A token typed in AI settings overrides it and stays in this tab's `sessionStorage`.",
      "",
      "The published static site has no proxy, so FreeAI needs a server-side proxy there. Other providers that allow browser requests work directly.",
      "",
    ].join(eol);
    text = text.slice(0, i) + section + text.slice(sectionEnd);
  }
  return text;
}

function patchReadme(text) {
  if (!text.includes("node scripts/serve-local.js")) {
    const anchor = "For local development, you can load your own FreeAI token from a git-ignored file:";
    const i = text.indexOf(anchor);
    if (i >= 0) {
      const lineEnd = text.indexOf("\n", i);
      const eol = text[lineEnd - 1] === "\r" ? "\r\n" : "\n";
      const line = "FreeAI blocks direct browser calls (CORS). For local development, run `node scripts/serve-local.js`; it serves the app and proxies FreeAI calls. Details: [docs/ai-providers.md](docs/ai-providers.md#local-development-keys).";
      text = text.slice(0, lineEnd + 1) + line + eol + text.slice(lineEnd + 1);
    }
  }
  return text;
}

function main() {
  const files = [
    ["assets/bundle-13.js", patchBundle],
    ["docs/ai-providers.md", patchDocs],
    ["README.md", patchReadme],
  ];
  for (const [name, patch] of files) {
    const before = fs.readFileSync(path.join(root, name), "latin1");
    const after = patch(before);
    if (after !== before) fs.writeFileSync(path.join(root, name), after, "latin1");
    console.log(`${name}: ${after !== before ? "updated" : "already current"}`);
  }
}

if (require.main === module) main();

module.exports = { patchBundle, patchDocs, patchReadme };
