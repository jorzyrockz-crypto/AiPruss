#!/usr/bin/env node
/* Local development server for AiPruss. No dependencies.

   - Serves the static app from the project folder on http://127.0.0.1:8100.
   - Forwards /freeai-api/* to https://www.freeai.com/api/* and adds the
     FreeAI token server-side. The browser calls the same origin, so FreeAI's
     missing CORS header does not block it.
   - Forwards /cloudflare-api/* to https://api.cloudflare.com/client/v4/* for
     Workers AI image generation. Cloudflare API also has no browser CORS.
   - Token order: Authorization header from the page, provider env var
     (FREEAI_API_KEY or CLOUDFLARE_API_TOKEN), then assets/dev-keys.local.js
     (ignored by git).
   - Never logs tokens, prompts or response bodies.

   Usage: node scripts/serve-local.js [--port 8100] */
"use strict";

const fs = require("fs");
const http = require("http");
const https = require("https");
const path = require("path");

const root = path.resolve(__dirname, "..");
const ENTRY = "PapeRuss-v60.1.0-tablet-edition.html";
const FREEAI_PREFIX = "/freeai-api/";
const FREEAI_UPSTREAM = "https://www.freeai.com/api/";
const CLOUDFLARE_PREFIX = "/cloudflare-api/";
const CLOUDFLARE_UPSTREAM = "https://api.cloudflare.com/client/v4/";
const LOCAL_KEY_FILE = path.join(root, "assets", "dev-keys.local.js");
const MAX_BODY_BYTES = 5 * 1024 * 1024;
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".wasm": "application/wasm",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

function extractProviderToken(text, provider) {
  const escaped = String(provider || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp(escaped + "\\s*:\\s*(?:\"((?:\\\\.|[^\"\\\\])*)\"|'((?:\\\\.|[^'\\\\])*)')").exec(String(text || ""));
  if (!m) return "";
  const raw = m[1] !== undefined ? m[1] : (m[2] || "");
  return raw.replace(/\\(['"\\])/g, "$1").trim();
}

function extractFreeAiToken(text) { return extractProviderToken(text, "freeai"); }
function extractCloudflareToken(text) { return extractProviderToken(text, "cloudflare"); }

function readLocalProviderToken(provider, file = LOCAL_KEY_FILE) {
  try { return extractProviderToken(fs.readFileSync(file, "utf8"), provider); } catch { return ""; }
}

function readLocalToken(file = LOCAL_KEY_FILE) { return readLocalProviderToken("freeai", file); }
function readLocalCloudflareToken(file = LOCAL_KEY_FILE) { return readLocalProviderToken("cloudflare", file); }

function createServer(options = {}) {
  const upstreamBase = options.upstream || process.env.PAPERUSS_FREEAI_UPSTREAM || FREEAI_UPSTREAM;
  const envToken = options.token !== undefined ? String(options.token || "") : String(process.env.FREEAI_API_KEY || "");
  const cloudflareUpstreamBase = options.cloudflareUpstream || process.env.PAPERUSS_CLOUDFLARE_UPSTREAM || CLOUDFLARE_UPSTREAM;
  const envCloudflareToken = options.cloudflareToken !== undefined ? String(options.cloudflareToken || "") : String(process.env.CLOUDFLARE_API_TOKEN || "");
  const log = options.log || (() => {});

  function tokenForRequest(req) {
    const header = String(req.headers.authorization || "").trim();
    const match = /^Bearer\s+(\S.*)$/i.exec(header);
    if (match) return match[1].trim();
    if (envToken.trim()) return envToken.trim();
    return readLocalToken();
  }

  function cloudflareTokenForRequest(req) {
    const header = String(req.headers.authorization || "").trim();
    const match = /^Bearer\s+(\S.*)$/i.exec(header);
    if (match) return match[1].trim();
    if (envCloudflareToken.trim()) return envCloudflareToken.trim();
    return readLocalCloudflareToken();
  }

  function handleProxy(req, res, pathname, { prefix = FREEAI_PREFIX, upstreamBase: targetBase = upstreamBase, tokenForRequest: pickToken = tokenForRequest, label = "FreeAI" } = {}) {
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "Cache-Control": "no-store" });
      res.end();
      return;
    }
    if (req.method !== "POST" && req.method !== "GET") {
      res.writeHead(405, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ error: { message: `Method not allowed on the local ${label} proxy.` } }));
      return;
    }
    let target;
    try {
      const rest = pathname.slice(prefix.length).replace(/^\/+/, "");
      target = new URL(targetBase.replace(/\/+$/, "") + "/" + rest + (req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : ""));
      if (target.protocol !== "https:" && target.protocol !== "http:") throw new Error("protocol");
    } catch {
      res.writeHead(400, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(JSON.stringify({ error: { message: `Bad ${label} proxy path.` } }));
      return;
    }

    const chunks = [];
    let size = 0, aborted = false;
    req.on("data", chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) { aborted = true; req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on("error", () => { aborted = true; });
    req.on("end", () => {
      if (aborted) return;
      const body = req.method === "POST" ? Buffer.concat(chunks) : null;
      const headers = {};
      if (req.method === "POST") {
        headers["Content-Type"] = req.headers["content-type"] || "application/json";
        headers["Content-Length"] = body.length;
      }
      if (req.headers.accept) headers.Accept = req.headers.accept;
      const token = pickToken(req);
      if (token) headers.Authorization = "Bearer " + token;
      const transport = target.protocol === "https:" ? https : http;
      let clientDisconnected = false;
      const upReq = transport.request(target, { method: req.method, headers }, upRes => {
        log(`${req.method} ${pathname} -> ${upRes.statusCode}`);
        const outHeaders = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
        if (upRes.headers["content-type"]) outHeaders["Content-Type"] = upRes.headers["content-type"];
        res.writeHead(upRes.statusCode || 502, outHeaders);
        upRes.pipe(res);
        let upstreamFinished = false;
        upRes.on("end", () => {
          upstreamFinished = true;
          if (!clientDisconnected) log(`${req.method} ${pathname} -> upstream ended`);
        });
        upRes.on("aborted", () => {
          if (upstreamFinished) return;
          upstreamFinished = true;
          if (clientDisconnected) return;
          log(`${req.method} ${pathname} -> upstream aborted`);
          try { res.end(); } catch (_) {}
        });
        upRes.on("error", error => {
          if (upstreamFinished) return;
          upstreamFinished = true;
          if (clientDisconnected) return;
          log(`${req.method} ${pathname} -> upstream response error ${error.code || error.message}`);
          try { res.end(); } catch (_) {}
        });
        upRes.on("close", () => {
          if (clientDisconnected) return;
          if (!upstreamFinished && !upRes.complete) log(`${req.method} ${pathname} -> upstream closed before end`);
        });
      });
      // Outlast the app's client timeout so a slow stream can finish or report its own error.
      upReq.setTimeout(300000, () => upReq.destroy(new Error("timeout")));
      upReq.on("error", error => {
        if (clientDisconnected) return;
        log(`${req.method} ${pathname} -> upstream request error ${error.code || error.message}`);
        if (res.headersSent) { try { res.end(); } catch (_) {} return; }
        res.writeHead(502, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ error: { message: `Local ${label} proxy could not reach ${target.host} (${error.code || error.message}). Check your network connection.` } }));
      });
      res.on("close", () => {
        if (res.writableEnded) return;
        clientDisconnected = true;
        log(`${req.method} ${pathname} -> client disconnected`);
        upReq.destroy();
      });
      if (body) upReq.write(body);
      upReq.end();
    });
  }

  function serveStatic(req, res, pathname) {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Method not allowed");
      return;
    }
    if (pathname === "/") {
      res.writeHead(302, { Location: "/" + ENTRY });
      res.end();
      return;
    }
    let decoded;
    try { decoded = decodeURIComponent(pathname); } catch { res.writeHead(400); res.end("Bad path"); return; }
    const filePath = path.resolve(root, "." + decoded);
    if (filePath !== root && !filePath.startsWith(root + path.sep)) {
      res.writeHead(403); res.end("Forbidden");
      return;
    }
    fs.stat(filePath, (error, stat) => {
      if (error || !stat.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
        res.end("Not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
        "Content-Length": stat.size,
        "Cache-Control": "no-cache",
      });
      if (req.method === "HEAD") { res.end(); return; }
      const stream = fs.createReadStream(filePath);
      stream.on("error", () => { try { res.end(); } catch (_) {} });
      stream.pipe(res);
    });
  }

  return http.createServer((req, res) => {
    let pathname = "/";
    try { pathname = new URL(req.url, "http://127.0.0.1").pathname; } catch (_) {
      res.writeHead(400); res.end("Bad request"); return;
    }
    if (pathname.startsWith(FREEAI_PREFIX)) { handleProxy(req, res, pathname); return; }
    if (pathname.startsWith(CLOUDFLARE_PREFIX)) {
      handleProxy(req, res, pathname, { prefix: CLOUDFLARE_PREFIX, upstreamBase: cloudflareUpstreamBase, tokenForRequest: cloudflareTokenForRequest, label: "Cloudflare" });
      return;
    }
    serveStatic(req, res, pathname);
  });
}

function main() {
  const args = process.argv.slice(2);
  let port = Number(process.env.PORT) || 8100;
  const flag = args.indexOf("--port");
  if (flag >= 0 && args[flag + 1]) port = Number(args[flag + 1]) || port;
  const server = createServer({ log: line => console.log(line) });
  server.on("error", error => {
    console.error(`Could not start local server: ${error.code || error.message}`);
    if (error.code === "EADDRINUSE") console.error(`Port ${port} is in use. Stop the other server or run: node scripts/serve-local.js --port ${port + 1}`);
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () => {
    const tokenSource = process.env.FREEAI_API_KEY ? "env FREEAI_API_KEY" : (readLocalToken() ? "assets/dev-keys.local.js" : "none");
    console.log(`AiPruss local server: http://127.0.0.1:${port}/${ENTRY}`);
    console.log(`FreeAI proxy: http://127.0.0.1:${port}/freeai-api/v1/* -> ${FREEAI_UPSTREAM}`);
    console.log(`FreeAI token at startup: ${tokenSource}. A pasted AI-settings token or FREEAI_API_KEY takes priority.`);
    const cfTokenSource = process.env.CLOUDFLARE_API_TOKEN ? "env CLOUDFLARE_API_TOKEN" : (readLocalCloudflareToken() ? "assets/dev-keys.local.js" : "none");
    console.log(`Cloudflare proxy: http://127.0.0.1:${port}/cloudflare-api/* -> ${CLOUDFLARE_UPSTREAM}`);
    console.log(`Cloudflare token at startup: ${cfTokenSource}. A pasted settings token or CLOUDFLARE_API_TOKEN takes priority.`);
  });
  const stop = () => server.close(() => process.exit(0));
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

if (require.main === module) main();

module.exports = { extractFreeAiToken, readLocalToken, extractCloudflareToken, readLocalCloudflareToken, createServer, FREEAI_PREFIX, FREEAI_UPSTREAM, CLOUDFLARE_PREFIX, CLOUDFLARE_UPSTREAM };
