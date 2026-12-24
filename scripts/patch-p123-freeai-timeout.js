/* P123 - give FreeAI slow reasoning streams a longer timeout and a clear
 * timeout error. The local dev proxy timeout outlasts the client timeout.
 * Idempotent, latin1. */
const fs = require("fs");
const path = require("path");

const bundleFile = path.join(__dirname, "..", "assets", "bundle-13.js");
const proxyFile = path.join(__dirname, "..", "scripts", "serve-local.js");

function replaceAny(source, variants, target, label) {
  if (source.includes(target)) return { source, changed: false };
  for (const from of variants) {
    if (!source.includes(from)) continue;
    return { source: source.replace(from, () => target), changed: true };
  }
  throw new Error("anchor not found: " + label);
}

let bundle = fs.readFileSync(bundleFile, "latin1");
let changed = false;

const OLD_CONST = "  const AI_REQUEST_TIMEOUT_MS=90000;";
const NEW_CONST = OLD_CONST + "\n  const AI_FREEAI_REQUEST_TIMEOUT_MS=240000;";
let step = replaceAny(bundle, [OLD_CONST], NEW_CONST, "timeout constant");
bundle = step.source;
changed = changed || step.changed;

const PRISTINE_TIMEOUT = "    const timeoutMs=configuredTimeout>0?configuredTimeout:AI_REQUEST_TIMEOUT_MS;";
const OLD_TIMEOUT = [
  '    const slowFreeAi=provider==="freeai"||endpoint.includes("/freeai-api/")||/^https?:\\/\\/(?:www\\.)?freeai\\.com\\//i.test(endpoint);',
  "    const defaultTimeoutMs=(!testMode&&slowFreeAi)?AI_FREEAI_REQUEST_TIMEOUT_MS:AI_REQUEST_TIMEOUT_MS;",
  "    const timeoutMs=configuredTimeout>0?configuredTimeout:defaultTimeoutMs;",
].join("\n");
const NEW_TIMEOUT = [
  '    const freeAiTimeout=!testMode&&provider==="freeai";',
  "    const timeoutMs=configuredTimeout>0?configuredTimeout:freeAiTimeout?AI_FREEAI_REQUEST_TIMEOUT_MS:AI_REQUEST_TIMEOUT_MS;",
].join("\n");
step = replaceAny(bundle, [OLD_TIMEOUT, PRISTINE_TIMEOUT], NEW_TIMEOUT, "timeout selection");
bundle = step.source;
changed = changed || step.changed;

const PRISTINE_CATCH = '      if (timedOut) throw new Error(`The provider did not answer within ${Math.max(1, Math.round(timeoutMs / 1000))} seconds. Try again or switch provider.`);';
const OLD_CATCH = [
  "      if (timedOut) {",
  "        if (slowFreeAi) throw new Error(`FreeAI did not finish within ${Math.max(1, Math.round(timeoutMs / 1000))} seconds. Its free model can stream hidden reasoning for a long time before the answer starts. Try again, or switch to another provider in AI Settings.`);",
  "        throw new Error(`The provider did not answer within ${Math.max(1, Math.round(timeoutMs / 1000))} seconds. Try again or switch provider.`);",
  "      }",
].join("\n");
const NEW_CATCH = [
  "      if (timedOut) {",
  '        if (provider === "freeai") throw new Error(`FreeAI did not finish within ${Math.max(1, Math.round(timeoutMs / 1000))} seconds. Its free model can spend a long time on hidden reasoning before it answers. Try again, or switch to another provider in AI Settings.`);',
  "        throw new Error(`The provider did not answer within ${Math.max(1, Math.round(timeoutMs / 1000))} seconds. Try again or switch provider.`);",
  "      }",
].join("\n");
step = replaceAny(bundle, [OLD_CATCH, PRISTINE_CATCH], NEW_CATCH, "timeout error");
bundle = step.source;
changed = changed || step.changed;

if (changed) {
  fs.writeFileSync(bundleFile, bundle, "latin1");
  console.log("assets/bundle-13.js: updated (P123 FreeAI timeout)");
} else {
  console.log("assets/bundle-13.js: already current");
}

let proxy = fs.readFileSync(proxyFile, "latin1");
const OLD_PROXY = '      upReq.setTimeout(120000, () => upReq.destroy(new Error("timeout")));';
const NEW_PROXY = [
  "      // Outlast the FreeAI client timeout so a slow stream can finish or report its own error.",
  '      upReq.setTimeout(300000, () => upReq.destroy(new Error("timeout")));',
].join("\n");
step = replaceAny(proxy, [OLD_PROXY], NEW_PROXY, "local proxy timeout");
proxy = step.source;
if (step.changed) {
  fs.writeFileSync(proxyFile, proxy, "latin1");
  console.log("scripts/serve-local.js: updated (P123 proxy timeout)");
} else {
  console.log("scripts/serve-local.js: already current");
}
