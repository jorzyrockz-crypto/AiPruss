/*
 * Optional Chromium integration test for the local-only FreeAI dev key hook,
 * using a mocked endpoint only. The test serves assets/dev-keys.local.js from
 * the browser route, so no real local key file is created or needed.
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8100/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/freeai-dev-keys.browser.js
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

function assertCredential(actual, expected, message = "credential mismatch (values withheld)") {
  assert.ok(actual === expected, message);
}

const url = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;
const OFFICIAL_ENDPOINT = "https://www.freeai.com/api/v1/chat/completions";
const PROXY_URL = new URL("/freeai-api/v1/chat/completions", url).href;
const DEV_TOKEN = "dev-freeai-token";
const DEV_KEY_URL = new URL("assets/dev-keys.local.js", url).href;

async function main() {
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [], calls = [], unexpected = [];
  let devKeyServed = 0;
  page.on("pageerror", error => errors.push(error.message));
  const origin = new URL(url).origin;
  await context.route("**/*", async route => {
    const req = route.request(), requestUrl = req.url();
    if (requestUrl === DEV_KEY_URL) {
      devKeyServed++;
      return route.fulfill({ status: 200, contentType: "text/javascript",
        body: `window.PAPERUSS_DEV_PROVIDER_KEYS={freeai:"${DEV_TOKEN}"};` });
    }
    if (requestUrl === PROXY_URL) {
      const headers = { "cache-control": "no-store" };
      if (req.method() !== "POST") return route.fulfill({ status: 204, headers });
      const body = req.postDataJSON();
      calls.push({ url: requestUrl, headers: req.headers(), body });
      if (body.stream) {
        return route.fulfill({ status: 200, headers: { ...headers, "content-type": "text/event-stream" },
          body: `data: ${JSON.stringify({ choices: [{ delta: { content: "Mock dev-key reply" } }] })}\n\ndata: [DONE]\n\n` });
      }
      return route.fulfill({ status: 200, headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ choices: [{ message: { content: "PapeRuss AI connected" } }] }) });
    }
    if (new URL(requestUrl).origin === origin) return route.continue();
    if (requestUrl.startsWith("https://fonts.googleapis.com/") || requestUrl.startsWith("https://fonts.gstatic.com/")) return route.abort();
    unexpected.push(requestUrl);
    return route.abort();
  });

  const openSettings = async () => {
    await page.evaluate(() => window._paperussAI.settings());
    await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "visible" });
  };
  const field = name => page.locator(`.paperuss-ai-settings-dialog [name="${name}"]`);
  const label = () => page.locator(".paperuss-ai-settings-dialog [data-token-row] > span").innerText();
  const testConnection = async () => {
    await page.locator(".paperuss-ai-settings-dialog [data-test]").click();
    const status = page.locator(".paperuss-ai-settings-dialog [data-test-status]");
    await status.locator("xpath=self::*[contains(concat(' ', normalize-space(@class), ' '), ' ok ') or contains(concat(' ', normalize-space(@class), ' '), ' error ')]")
      .waitFor({ state: "visible", timeout: 15000 });
    return status.innerText();
  };

  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussAI, null, { timeout: 60000 });
    assert.ok(devKeyServed >= 1, "the loader must request assets/dev-keys.local.js on localhost");
    assertCredential(await page.evaluate(() => window.PAPERUSS_DEV_PROVIDER_KEYS?.freeai), DEV_TOKEN);

    await openSettings();
    await page.locator('.paperuss-ai-settings-dialog [data-provider="freeai"]').click();
    assertCredential(await field("token").inputValue(), "");
    assert.match(await label(), /optional.*included key/i);
    assertCredential(await field("token").getAttribute("placeholder"), "Included key in use");
    assert.match(await testConnection(), /OK \(FreeAI\)/);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, PROXY_URL);
    assertCredential(calls[0].headers.authorization, `Bearer ${DEV_TOKEN}`);

    // The dev key is locked to the official endpoint; a custom endpoint is called directly without it.
    await field("endpoint").fill("https://other.example/v1/chat/completions");
    assert.match(await label(), /required/i);
    assertCredential(await field("token").getAttribute("placeholder"), "Paste your key");
    assert.match(await testConnection(), /Enter your FreeAI API key/);
    assert.equal(calls.length, 1, "the dev key must not be sent to another host");
    await field("endpoint").fill(OFFICIAL_ENDPOINT);
    assert.match(await label(), /optional.*included key/i);

    await page.locator('.paperuss-ai-settings-dialog button[type="submit"]').click();
    await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "detached" });
    const stored = await page.evaluate(() => ({
      local: localStorage.getItem("paperuss.ai.settings.v1") || "",
      session: sessionStorage.getItem("paperuss.ai.sessionKeys.v1") || "",
      provider: window._paperussAI.state.provider,
      allLocal: Object.keys(localStorage).map(key => localStorage.getItem(key) || "").join("\n"),
    }));
    assert.equal(stored.provider, "freeai");
    assert.ok(!stored.local.includes(DEV_TOKEN), "the dev key must not be saved in local settings");
    assert.ok(!stored.session.includes(DEV_TOKEN), "the dev key must not be copied into session storage");
    assert.ok(!stored.allLocal.includes(DEV_TOKEN), "no other local storage key may hold the dev key");

    // Streamed chat uses the dev key through the proxy.
    await page.evaluate(() => window._paperussAI.open());
    await page.waitForFunction(() => window._paperussAI.state.open);
    const beforeChat = calls.length;
    await page.evaluate(() => window._paperussAI.run("A generic mocked prompt"));
    await page.waitForFunction(() => !window._paperussAI.state.busy);
    assert.equal(calls.length, beforeChat + 1);
    assertCredential(calls.at(-1).headers.authorization, `Bearer ${DEV_TOKEN}`);
    assert.equal(calls.at(-1).body.stream, true);
    assert.ok((await page.locator(".paperuss-ai-msg.assistant").last().textContent()).includes("Mock dev-key reply"));
    assertCredential(await page.locator(".paperuss-ai-msg.assistant .paperuss-ai-provider-badge").last().textContent(), "via FreeAI");

    assert.equal(unexpected.length, 0, "unexpected external request(s); URLs withheld");
    assert.deepEqual(errors, [], "page errors must be empty");
    console.log("PASS: local dev-key loader, FreeAI dev key via loopback proxy, host lock, storage cleanliness and streamed chat (mocked network)");
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
