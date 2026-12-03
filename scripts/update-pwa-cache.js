#!/usr/bin/env node
// Refresh the service-worker cache revision after changing any app-shell file.
// No dependencies or build system are required.
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const workerPath = path.join(root, "paperuss-sw.js");

function shellAssets(worker = fs.readFileSync(workerPath, "utf8")) {
  const match = worker.match(/const SHELL_ASSETS = (\[[\s\S]*?\]);/);
  if (!match) throw new Error("Could not find SHELL_ASSETS in paperuss-sw.js");
  const assets = JSON.parse(match[1]);
  if (!Array.isArray(assets) || !assets.length || new Set(assets).size !== assets.length) {
    throw new Error("SHELL_ASSETS must be a nonempty list of unique paths");
  }
  return assets;
}

function shellRevision(worker = fs.readFileSync(workerPath, "utf8")) {
  const hash = crypto.createHash("sha256");
  for (const asset of shellAssets(worker)) {
    if (typeof asset !== "string" || !asset.startsWith("./")) throw new Error(`Invalid shell asset: ${asset}`);
    const url = new URL(asset, "https://paperuss.invalid/");
    if (url.origin !== "https://paperuss.invalid" || url.hash) throw new Error(`Invalid shell URL: ${asset}`);
    const localPath = path.resolve(root, "." + decodeURIComponent(url.pathname));
    if (!localPath.startsWith(root + path.sep)) throw new Error(`Shell path escapes the repository: ${asset}`);
    let bytes = fs.readFileSync(localPath);
    // Hash text consistently across LF/CRLF checkouts; PNG bytes remain exact.
    if (!localPath.toLowerCase().endsWith(".png")) {
      bytes = Buffer.from(bytes.toString("utf8").replace(/\r/g, ""), "utf8");
    }
    hash.update(asset).update("\0").update(bytes).update("\0");
  }
  return "sha256-" + hash.digest("hex").slice(0, 20);
}

if (require.main === module) {
  const worker = fs.readFileSync(workerPath, "utf8");
  const revision = shellRevision(worker);
  const pattern = /const SHELL_REVISION = "[^"]+";/;
  if (!pattern.test(worker)) throw new Error("Could not find SHELL_REVISION in paperuss-sw.js");
  fs.writeFileSync(workerPath, worker.replace(pattern, `const SHELL_REVISION = "${revision}";`));
  console.log(`AiPruss shell revision: ${revision}`);
}

module.exports = { shellAssets, shellRevision };
