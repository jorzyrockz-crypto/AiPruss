/*
 * Optional Chromium regression for the public Requesty and Cohere test keys.
 * Start the static app and provide playwright-core and Chromium, for example:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/bundled-provider-keys.browser.js
 *
 * All external requests are intercepted; no key or document data is sent to a
 * live provider. Assertions deliberately avoid printing the included keys.
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

// Never include a credential value in assertion failure output.
function assertCredential(actual, expected, message = "credential mismatch (values withheld)") {
  assert.ok(actual === expected, message);
}

function assertStatus(actual, pattern) {
  assert.ok(pattern.test(actual), "unexpected connection status (value withheld)");
}

const appUrl = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;
const customEndpoint = "https://custom.invalid/v1/chat/completions";
const providers = [
  { id: "requesty", label: "Requesty", endpoint: "https://router.requesty.ai/v1/chat/completions" },
  { id: "cohere", label: "Cohere", endpoint: "https://api.cohere.ai/compatibility/v1/chat/completions" },
];

async function checkProvider(browser, provider) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const appOrigin = new URL(appUrl).origin;
  const calls = [], unexpected = [];
  const personalKey = `${provider.id}-personal-test-key`;
  const host = new URL(provider.endpoint).hostname;
  const ok = new RegExp(`OK \\(${provider.label}\\)`);
  let reflectError = false;
  try {
    await context.route("**/*", async route => {
      const request = route.request(), url = request.url();
      if (new URL(url).origin === appOrigin) return route.continue();
      if (url.startsWith("https://fonts.googleapis.com/") || url.startsWith("https://fonts.gstatic.com/")) return route.abort();
      if (url !== provider.endpoint && url !== customEndpoint) { unexpected.push(url); return route.abort(); }
      const headers = {
        "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type, authorization, http-referer, x-title",
      };
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      const authorization = request.headers().authorization || "";
      const body = request.postDataJSON();
      calls.push({ url, authorization, body });
      if (reflectError) return route.fulfill({ status: 401, headers, contentType: "application/json",
        body: JSON.stringify({ error: { message: `Rejected ${authorization}` } }) });
      if (body.stream) return route.fulfill({ status: 200, headers, contentType: "text/event-stream",
        body: `data: ${JSON.stringify({ choices: [{ delta: { content: "Mock streamed response" } }] })}\n\ndata: [DONE]\n\n` });
      return route.fulfill({ status: 200, headers, contentType: "application/json",
        body: JSON.stringify({ choices: [{ message: { content: "Mock connected" } }] }) });
    });
    const page = await context.newPage();
    await page.goto(appUrl, { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussAI,
      null, { timeout: 60000 });
    const open = async () => {
      await page.evaluate(() => window._paperussAI.settings());
      await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "visible" });
    };
    const choose = () => page.locator(`.paperuss-ai-settings-dialog [data-provider="${provider.id}"]`).click();
    const field = name => page.locator(`.paperuss-ai-settings-dialog [name="${name}"]`);
    const label = () => page.locator(".paperuss-ai-settings-dialog [data-token-row] > span").innerText();
    const testConnection = async () => {
      await page.locator(".paperuss-ai-settings-dialog [data-test]").click();
      const status = page.locator(".paperuss-ai-settings-dialog [data-test-status]");
      await status.locator("xpath=self::*[contains(concat(' ', normalize-space(@class), ' '), ' ok ') or contains(concat(' ', normalize-space(@class), ' '), ' error ')]")
        .waitFor({ state: "visible", timeout: 15000 });
      return status.innerText();
    };
    const save = async () => {
      await page.locator('.paperuss-ai-settings-dialog button[type="submit"]').click();
      await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "detached" });
    };

    await open();
    await choose();
    assert.match(await page.locator("[data-provider-note]").innerText(),
      new RegExp(`public test key.*official ${provider.label} HTTPS endpoint`, "i"));
    assertCredential(await field("token").inputValue(), "");
    assert.match(await label(), /optional.*included key/i);
    assertCredential(await field("token").getAttribute("placeholder"), "Included key in use");
    assertStatus(await testConnection(), ok);
    assert.equal(calls.length, 1);
    assert.ok(calls[0].url === provider.endpoint, "the test must target the official endpoint");
    assert.ok(calls[0].authorization.startsWith("Bearer ") && calls[0].authorization.length > 27,
      `the official endpoint should receive the included ${provider.label} key`);
    const includedKey = calls[0].authorization.slice("Bearer ".length);
    await save();
    const afterSave = await page.evaluate(() => ({ local: localStorage.getItem("paperuss.ai.settings.v1") || "", session: sessionStorage.getItem("paperuss.ai.sessionKeys.v1") || "" }));
    assert.ok(!afterSave.local.includes(includedKey) && !afterSave.session.includes(includedKey),
      "the included default must not be copied into user storage");

    await open();
    await field("endpoint").fill(provider.endpoint.replace(host, `${host}:443`));
    assert.match(await label(), /optional.*included key/i);
    assertStatus(await testConnection(), ok);
    assert.ok(calls.at(-1).authorization === `Bearer ${includedKey}`, "the default HTTPS port should allow the included key");
    const otherProvider = providers.find(other => other.id !== provider.id);
    for (const endpoint of [customEndpoint, otherProvider.endpoint, provider.endpoint.replace("https:", "http:"),
      provider.endpoint.replace(host, `${host}:8443`), provider.endpoint.replace(host, `${host}.attacker.invalid`)]) {
      const count = calls.length;
      await field("endpoint").fill(endpoint);
      assert.match(await label(), /required/i);
      assertCredential(await field("token").getAttribute("placeholder"), "Paste your key");
      assertStatus(await testConnection(), /API key/i);
      assert.equal(calls.length, count, "an untrusted endpoint must not receive the public default");
    }
    assert.equal(unexpected.length, 0, "unexpected external request(s); URLs withheld");

    // A deliberately entered personal key may be used with a custom endpoint.
    await field("endpoint").fill(customEndpoint);
    await field("token").fill(personalKey);
    assertStatus(await testConnection(), ok);
    assert.ok(calls.at(-1).url === customEndpoint, "a personal key should permit the chosen custom endpoint");
    assertCredential(calls.at(-1).authorization, `Bearer ${personalKey}`);
    await field("endpoint").fill(provider.endpoint);
    assert.match(await label(), /optional.*included key/i);
    await save();
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussAI,
      null, { timeout: 60000 });
    await open();
    assertCredential(await field("token").inputValue(), personalKey);
    assertStatus(await testConnection(), ok);
    assertCredential(calls.at(-1).authorization, `Bearer ${personalKey}`);

    // Removing the personal key restores the public fallback, without placing
    // the default into session storage, and provider errors redact it.
    await field("token").fill("");
    await save();
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussAI,
      null, { timeout: 60000 });
    await open();
    assertCredential(await field("token").inputValue(), "");
    assertStatus(await testConnection(), ok);
    assert.ok(calls.at(-1).authorization === `Bearer ${includedKey}`, "clearing a personal key should restore the bundled fallback");
    const tokens = await page.evaluate(() => JSON.parse(sessionStorage.getItem("paperuss.ai.sessionKeys.v1") || "{}"));
    assertCredential(tokens[provider.id], undefined);

    // Exercise the actual streamed chat, not just the settings connection test.
    await save();
    assert.equal(await page.evaluate(() => window._paperussAI.state.provider), provider.id);
    await page.evaluate(() => window._paperussAI.open());
    await page.waitForFunction(() => window._paperussAI.state.open);
    const beforeChat = calls.length;
    await page.evaluate(() => window._paperussAI.run("A generic mocked prompt"));
    await page.waitForFunction(() => !window._paperussAI.state.busy);
    assert.equal(calls.length, beforeChat + 1);
    assert.ok(calls.at(-1).authorization === `Bearer ${includedKey}`, "chat must use the included key");
    assert.equal(calls.at(-1).body.stream, true);
    assert.equal(calls.at(-1).body.messages[0].role, provider.id === "cohere" ? "developer" : "system");
    assert.ok((await page.locator(".paperuss-ai-msg.assistant").last().textContent()).includes("Mock streamed response"),
      "the streamed response should appear in the chat");
    assert.equal(await page.locator(".paperuss-ai-msg.assistant .paperuss-ai-provider-badge").last().textContent(), `via ${provider.label}`);

    await open();
    reflectError = true;
    const error = await testConnection();
    assert.ok(error.includes("[redacted]"), "a reflected key should be redacted");
    assert.ok(!error.includes(includedKey), "provider errors must not reveal the included key in the UI");
    assert.equal(unexpected.length, 0, "unexpected external request(s); URLs withheld");
    console.log(`PASS: ${provider.label} public default, host isolation, override, clearing, persistence, streamed chat and redaction (mocked network)`);
  } finally {
    await context.close();
  }
}

async function main() {
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  try {
    for (const provider of providers) await checkProvider(browser, provider);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
