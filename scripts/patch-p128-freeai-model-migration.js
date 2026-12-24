/* P128 - migrate the old saved FreeAI default model (auto/chat:free) to the
 * fast Beam model once. After that, an explicit model choice is kept.
 * Idempotent, latin1. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "bundle-13.js");
const original = fs.readFileSync(file, "latin1");
let text = original;

if (!text.includes("saved.freeAiFastDefaultMigrated")) {
  const anchor =
    '      if(configs.freeai&&configs.freeai.endpoint===legacyFreeAi){configs.freeai.endpoint=PROVIDER_PRESETS.freeai.endpoint;migrate=true}';
  const first = text.indexOf(anchor);
  if (first < 0) throw new Error("FreeAI endpoint migration anchor not found");
  if (text.indexOf(anchor, first + anchor.length) >= 0) throw new Error("FreeAI endpoint migration anchor not unique");
  const after = first + anchor.length;
  const eolMatch = text.slice(after).match(/^(\r?\r?\n)/);
  const eol = eolMatch ? eolMatch[1] : "\n";
  const added = [
    '      if(!saved.freeAiFastDefaultMigrated){',
    '        const oldFreeAiDefault="auto/chat:free";',
    '        if(saved.provider==="freeai"&&saved.model===oldFreeAiDefault){saved.model=PROVIDER_PRESETS.freeai.model;migrate=true}',
    '        if(configs.freeai&&configs.freeai.model===oldFreeAiDefault){configs.freeai.model=PROVIDER_PRESETS.freeai.model;migrate=true}',
    '        saved.freeAiFastDefaultMigrated=true;migrate=true;',
    '      }',
  ].join(eol);
  text = text.slice(0, after) + eol + added + text.slice(after);
}

if (text !== original) {
  fs.writeFileSync(file, text, "latin1");
  console.log("assets/bundle-13.js: updated (P128 old FreeAI default model migrates once to Beam)");
} else {
  console.log("assets/bundle-13.js: already current");
}
