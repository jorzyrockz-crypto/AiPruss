/* P121 - clearer FreeAI local proxy error wording. Idempotent, latin1. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "bundle-13.js");
const text = fs.readFileSync(file, "latin1");
const from = 'if (endpoint.includes("/freeai-api/")) throw new Error(`Local FreeAI proxy error (${res.status}): ${t.slice(0, 160)}. Start the app with "node scripts/serve-local.js" and check your FreeAI token.`);';
const to = 'if (endpoint.includes("/freeai-api/")) throw new Error(`FreeAI through local proxy (${res.status}): ${t.slice(0, 180)} Check your FreeAI token, or start the app with "node scripts/serve-local.js".`);';

if (text.includes(to)) {
  console.log("assets/bundle-13.js: already current");
} else if (text.includes(from)) {
  fs.writeFileSync(file, text.replace(from, () => to), "latin1");
  console.log("assets/bundle-13.js: updated");
} else {
  throw new Error("FreeAI proxy error anchor not found");
}
