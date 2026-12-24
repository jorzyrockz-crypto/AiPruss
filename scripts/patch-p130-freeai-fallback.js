/* P130 - when the FreeAI fast model is unavailable, retry once with
 * auto/chat:free (reasoning off). Do not retry auth, rate-limit or timeout
 * errors with a second model. Idempotent, latin1. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "bundle-13.js");
const original = fs.readFileSync(file, "latin1");
let text = original;

function eolAt(source, pos) {
  const m = source.slice(pos).match(/^\r\r\n|^\r\n|^\n/);
  return m ? m[0] : "\n";
}

if (!text.includes("FREEAI_FALLBACK_MODEL")) {
  const anchor = '  const FAILOVER_PROVIDER_ORDER = ["groq","gemini","openrouter","freeai","requesty","cohere","compatible","bridge"];';
  const first = text.indexOf(anchor);
  if (first < 0) throw new Error("failover order anchor not found");
  if (text.indexOf(anchor, first + anchor.length) >= 0) throw new Error("failover order anchor not unique");
  const eol = eolAt(text, first + anchor.length);
  const added = eol +
    '  const FREEAI_FAST_MODEL="cheaperinference/beam-contributor";' + eol +
    '  const FREEAI_FALLBACK_MODEL="auto/chat:free";';
  text = text.slice(0, first + anchor.length) + added + text.slice(first + anchor.length);
}

if (!text.includes("function isFreeAiModelUnavailable")) {
  const anchor = "  async function fetchAiEndpoint(url,options){";
  const first = text.indexOf(anchor);
  if (first < 0) throw new Error("fetchAiEndpoint anchor not found");
  if (text.indexOf(anchor, first + anchor.length) >= 0) throw new Error("fetchAiEndpoint anchor not unique");
  const eol = eolAt(text, first);
  const helper = [
    "  function isFreeAiModelUnavailable(error){",
    '    const message=String(error?.message||error||"");',
    "    return /model_not_free|model_not_found|not on the free list|(?:unknown|invalid|unsupported) model|model[^\\n]{0,80}(?:not found|not available|unavailable|does not exist|not supported|deprecated)/i.test(message);",
    "  }",
  ].join(eol);
  text = text.slice(0, first) + helper + eol + text.slice(first);
}

if (!text.includes("triedFallbackModel")) {
  const startAnchor = '    if(!chain.length)throw new Error("ButterflAI is off. Choose a provider in AI settings.");';
  const endAnchor = '    throw lastError||new Error("AI provider unavailable. Check your connection and settings.");';
  const a = text.indexOf(startAnchor);
  const b = text.indexOf(endAnchor, a);
  if (a < 0 || b < 0) throw new Error("callProvider loop anchors not found");
  const eol = eolAt(text, a + startAnchor.length);
  const block = [
    '    if(!chain.length)throw new Error("ButterflAI is off. Choose a provider in AI settings.");',
    "    let lastError=null;",
    "    for(let i=0;i<chain.length;i++){",
    "      if(args.retrySignal?.aborted)throw butterflaiAbortError();",
    "      let prov=chain[i];",
    "      let triedFallbackModel=false;",
    "      while(true){",
    "        checkAiRateLimit(prov.provider);",
    "        let streamed=false;",
    '        const onStream=typeof args.onStream==="function"?text=>{streamed=true;args.onStream(text)}:undefined;',
    "        try{",
    "          const response=await callSingleProvider(prov,{...args,onStream,requestSettings});",
    "          if(args.retrySignal?.aborted)throw butterflaiAbortError();",
    '          const text=typeof response==="object"&&response!==null?response.text:String(response||"");',
    '          const sources=typeof response==="object"&&response!==null&&Array.isArray(response.sources)?response.sources:[];',
    '          if(!text||!String(text).trim())throw new Error("Empty response from AI provider.");',
    "          const activeProvider={provider:prov.provider,label:prov.label};",
    "          callProvider.lastActiveProvider=activeProvider;",
    '          if(prov.fallbackKind==="anonymous")notify(`Switched to ${prov.label} anonymous fallback`,false);',
    '          else if(prov.fallbackKind==="configured")notify(`Switched to backup provider ${prov.label}`,false);',
    '          else if(prov.fallbackKind==="freeai-model")notify(`FreeAI fast model unavailable; switched to ${prov.model}`,false);',
    "          return {text:String(text).trim(),sources,activeProvider};",
    "        }catch(err){",
    "          if(args.retrySignal?.aborted)throw butterflaiAbortError();",
    '          if(err?.name==="AbortError")throw err;',
    "          // Provider error bodies can echo headers or credentials; do not persist",
    "          // them in a chat transcript or reveal them in the settings dialog.",
    "          if(prov.token&&typeof err?.message===\"string\"&&err.message.includes(prov.token)){",
    '            const safe=new Error(err.message.split(prov.token).join("[redacted]"));',
    '            safe.name=err.name||"Error";err=safe;',
    "          }",
    "          if(streamed)throw err;",
    '          if(prov.provider==="freeai"&&prov.model===FREEAI_FAST_MODEL&&!triedFallbackModel&&isFreeAiModelUnavailable(err)){',
    "            triedFallbackModel=true;",
    '            prov={...prov,model:FREEAI_FALLBACK_MODEL,fallbackKind:"freeai-model"};',
    "            console.warn(`[ButterflAI] FreeAI fast model unavailable; trying ${FREEAI_FALLBACK_MODEL}.`);",
    "            continue;",
    "          }",
    "          lastError=err;",
    "          if(i+1<chain.length){",
    "            if(isProviderFailoverError(err))console.warn(`[ButterflAI] ${prov.label} hit a rate limit or temporary service failure; trying the next enabled fallback.`);",
    "            else{",
    '              const anonymousIndex=chain.findIndex((candidate,index)=>index>i&&candidate.fallbackKind==="anonymous");',
    "              if(anonymousIndex>=0)i=anonymousIndex-1;",
    "              else throw err;",
    "            }",
    "          }",
    "          break;",
    "        }",
    "      }",
    "    }",
    "",
  ].join(eol);
  text = text.slice(0, a) + block + text.slice(b);
}

if (text !== original) {
  fs.writeFileSync(file, text, "latin1");
  console.log("assets/bundle-13.js: updated (P130 FreeAI fast-model fallback)");
} else {
  console.log("assets/bundle-13.js: already current");
}
