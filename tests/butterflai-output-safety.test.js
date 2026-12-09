const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

// Model replies are untrusted. These tests exercise the allow-list sanitiser
// in node (it deliberately avoids DOMParser) and pin the three sinks that
// must route reply HTML through it.

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8").replace(/\r/g, "");

function loadSanitiser() {
  const start = bundle.indexOf("  const AI_SAFE_TAGS = new Set(");
  const end = bundle.indexOf("  function formatAiMarkdown(raw){", start);
  assert.ok(start >= 0 && end > start, "the sanitiser block must sit just before formatAiMarkdown");
  const context = {};
  vm.createContext(context);
  vm.runInContext(
    bundle.slice(start, end) + "\nglobalThis.api = { sanitizeAiReplyHtml, safeAiLinkHref, safeAiMediaSrc };",
    context
  );
  return context.api;
}

const { sanitizeAiReplyHtml, safeAiLinkHref, safeAiMediaSrc } = loadSanitiser();

test("scripts, frames, svg and event handlers never survive", () => {
  const script = sanitizeAiReplyHtml('<p>Hi<script>alert("xss")</script></p>');
  assert.doesNotMatch(script, /script/i);
  assert.doesNotMatch(script, /alert/);
  assert.match(script, /<p>Hi/);

  const handler = sanitizeAiReplyHtml('<img src="https://example.com/a.png" onerror="alert(1)">');
  assert.doesNotMatch(handler, /onerror/i);
  assert.doesNotMatch(handler, /alert/);

  const click = sanitizeAiReplyHtml('<p onclick="steal()">Text</p>');
  assert.equal(click, "<p>Text</p>");

  const frame = sanitizeAiReplyHtml('<iframe src="https://evil.test"></iframe>');
  assert.equal(frame.trim(), "");

  const svg = sanitizeAiReplyHtml('<svg onload="alert(1)"><text>payload</text></svg>');
  assert.doesNotMatch(svg, /svg|payload|alert/i);
});

test("javascript: and data:text/html URLs lose the href but keep the label", () => {
  for (const url of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,<script>x</script>", "vbscript:msgbox(1)"]) {
    assert.equal(safeAiLinkHref(url), "", `${url} must be rejected`);
    const html = sanitizeAiReplyHtml(`<a href="${url}">label</a>`);
    assert.doesNotMatch(html, /href/i, `${url} must not reach the page`);
    assert.match(html, /label/);
  }
  assert.equal(safeAiLinkHref("https://example.com/a?b=1"), "https://example.com/a?b=1");
  assert.equal(safeAiLinkHref("mailto:hi@example.com"), "mailto:hi@example.com");
  assert.equal(safeAiMediaSrc("javascript:alert(1)"), "");
  assert.equal(safeAiMediaSrc("data:text/html;base64,PHNjcmlwdD4="), "");
});

test("headings, lists, bold, code and https links keep their formatting", () => {
  const reply = [
    '<h2 class="paperuss-ai-h2">Title</h2>',
    '<ul class="paperuss-ai-ul"><li>One <strong>bold</strong> <em>italic</em> <code>code</code></li></ul>',
    '<ol class="paperuss-ai-ol"><li>First</li></ol>',
    '<blockquote class="paperuss-ai-quote">Quote</blockquote>',
    '<pre><code class="language-js">const a = 1;</code></pre>',
    '<p class="paperuss-ai-p"><a href="https://example.com">link</a></p>',
  ].join("");
  const clean = sanitizeAiReplyHtml(reply);
  for (const part of ["<h2", "<ul", "<li>", "<strong>", "<em>", "<code>", "<ol", "<blockquote", "<pre", 'href="https://example.com"']) {
    assert.ok(clean.includes(part), `formatting lost: ${part}`);
  }
  assert.match(clean, /rel="noopener noreferrer"/);
  assert.match(clean, /target="_blank"/);
});

test("card data attributes keep their existing entities and buttons", () => {
  const card = '<button type="button" class="primary" data-create-event="&quot;title&quot;:&quot;x&quot;">Add</button>';
  const clean = sanitizeAiReplyHtml(card);
  assert.match(clean, /<button/);
  assert.match(clean, /data-create-event="&quot;title&quot;:&quot;x&quot;"/);
  assert.doesNotMatch(clean, /&amp;quot;/);
});

test("unsafe inline styles are dropped, plain ones survive", () => {
  assert.doesNotMatch(sanitizeAiReplyHtml('<p style="background:url(javascript:alert(1))">x</p>'), /style=/);
  assert.match(sanitizeAiReplyHtml('<img src="https://example.com/a.png" style="max-width:100%">'), /style="max-width:100%"/);
});

test("every reply sink runs through the sanitiser", () => {
  assert.match(bundle, /return sanitizeAiReplyHtml\(output\);/, "formatAiMarkdown must sanitise its result");
  assert.match(bundle, /bodyEl\.innerHTML = formatAiMarkdown\(streamMessage\.text\)/, "the streaming innerHTML sink uses the sanitised renderer");
  assert.ok(
    bundle.includes("if (typeof sanitizeAiReplyHtml === 'function') cleanHtml = sanitizeAiReplyHtml(cleanHtml);"),
    "the Leaf trusted insert must sanitise model HTML"
  );
  assert.ok(
    bundle.includes("if (typeof paperussXssClean === 'function') cleanHtml = paperussXssClean(cleanHtml);"),
    "the Leaf trusted insert must reuse paperussXssClean"
  );
  assert.match(bundle, /const safe = safeAiLinkHref\(href\);/, "aiMarkdownToEditorHtml must scheme-check links");
  assert.doesNotMatch(bundle, /onerror="this\.onerror=null/, "reply images must not carry inline handlers");
});
