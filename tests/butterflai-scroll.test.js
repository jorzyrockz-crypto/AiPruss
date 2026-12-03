const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// The ButterflAI transcript is rebuilt with el.innerHTML on every render.
// Replacing the DOM drops the scroll container back to the top, so any
// rebuild that is not immediately followed by scrollMessages() made a
// finished (or streaming) response snap back to the beginning of the
// conversation. These tests pin the reading-position preservation that
// keeps the view where the reader put it.

const AI = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-13.js"), "utf8");

function functionBody(source, signature) {
  const start = source.indexOf(signature);
  assert.ok(start >= 0, `could not find ${signature}`);
  const end = source.indexOf("\n  }", start);
  assert.ok(end > start, `could not find the end of ${signature}`);
  return source.slice(start, end);
}

test("every transcript rebuild restores the reading position", () => {
  const body = functionBody(AI, "function __bfRenderMessagesNow()");
  // The position must be captured BEFORE the innerHTML write ...
  const captureTop = body.indexOf("__bfPreserveTop = el.scrollTop");
  const captureBottom = body.indexOf("__bfPreserveWasAtBottom");
  const write = body.indexOf('el.innerHTML=state.messages.map(m=>{');
  assert.ok(captureTop > 0, "scrollTop must be remembered before the rebuild");
  assert.ok(captureBottom > 0, "the at-bottom state must be remembered before the rebuild");
  assert.ok(write > 0 && captureTop < write && captureBottom < write,
    "capture must happen before the innerHTML write");
  // ... and restored right after it, so no async step can observe a zeroed view.
  const restore = body.indexOf('if(__bfPreserveWasAtBottom){el.scrollTop=el.scrollHeight;}else{el.scrollTop=__bfPreserveTop;}');
  assert.ok(restore > write, "the position must be restored after the rebuild");
  const refreshAfterWrite = body.indexOf("refreshIcons(el)", write);
  assert.ok(refreshAfterWrite > 0 && restore < refreshAfterWrite,
    "restore before refreshIcons so icons are measured against the restored view");
});

test("a reader scrolled up keeps their place; a reader at the bottom stays pinned", () => {
  const body = functionBody(AI, "function __bfRenderMessagesNow()");
  // At the bottom (within the chevron's 28px threshold) the newest message wins.
  assert.match(body, /__bfPreserveWasAtBottom = el\.scrollHeight - el\.scrollTop - el\.clientHeight <= 28/);
  // Anyone else returns to the exact pixel they were reading.
  assert.match(body, /else\{el\.scrollTop=__bfPreserveTop;\}/);
});

test("scrollMessages pins to the bottom twice so late stream growth cannot unpin it", () => {
  const body = functionBody(AI, "function scrollMessages()");
  assert.match(body, /el\.scrollTop=el\.scrollHeight/, "the first frame pins to the newest message");
  // The second requestAnimationFrame re-pins after the transcript rebuild and
  // any content-visibility relayout has settled.
  const pins = body.match(/el\.scrollTop=el\.scrollHeight/g) || [];
  assert.ok(pins.length >= 2, "expected a second pin for post-layout stream growth");
  assert.match(body, /requestAnimationFrame\(\(\)=>\{if\(document\.getElementById\("paperussAiMessages"\)===el\)el\.scrollTop=el\.scrollHeight;\}\)/,
    "the second pin must verify the element is still the live one");
});

test("the chevron still measures the restored position, not a zeroed one", () => {
  const body = functionBody(AI, "function __bfRenderMessagesNow()");
  const restore = body.indexOf('if(__bfPreserveWasAtBottom)');
  const measure = body.indexOf("measureChevron();", restore);
  assert.ok(restore > 0 && measure > restore,
    "measureChevron must run after the position is restored so atBottom/unread stay truthful");
});