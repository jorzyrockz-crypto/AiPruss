/*
 * Optional Chromium regression for Requesty's public bundled test key.
 * Start the static app and provide playwright-core and Chromium, for example:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/requesty-bundled.browser.js
 *
 * All external requests are intercepted; no key or document data is sent to a
 * live provider. Assertions deliberately avoid printing the included key.
 */
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");

const appUrl = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;
const officialEndpoint = "https://router.requesty.ai/v1/chat/completions";
const customEndpoint = "https://custom.invalid/v1/chat/completions";
const personalKey = "requesty-personal-test-key";

async function main() {
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const appOrigin = new URL(appUrl).origin;
  const calls = [], unexpected = [];
  let reflectError = false;
  try {
    await context.route("**/*", async route => {
      const request = route.request(), url = request.url();
      if (new URL(url).origin === appOrigin) return route.continue();
      if (url.startsWith("https://fonts.googleapis.com/") || url.startsWith("https://fonts.gstatic.com/")) return route.abort();
      if (url !== officialEndpoint && url !== customEndpoint) { unexpected.push(url); return route.abort(); }
      const headers = {
        "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type, authorization, http-referer, x-title",
      };
      if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
      const authorization = request.headers().authorization || "";
      calls.push({ url, authorization });
      if (reflectError) return route.fulfill({ status: 401, headers, contentType: "application/json",
        body: JSON.stringify({ error: { message: `Rejected ${authorization}` } }) });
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
    const chooseRequesty = () => page.locator('.paperuss-ai-settings-dialog [data-provider="requesty"]').click();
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
    await chooseRequesty();
    assert.match(await page.locator("[data-provider-note]").innerText(), /public test key.*official Requesty HTTPS endpoint/i);
    assert.equal(await field("token").inputValue(), "");
    assert.match(await label(), /optional.*included key/i);
    assert.equal(await field("token").getAttribute("placeholder"), "Included key in use");
    assert.match(await testConnection(), /OK \(Requesty\)/);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, officialEndpoint);
    assert.ok(calls[0].authorization.startsWith("Bearer ") && calls[0].authorization.length > 27,
      "the official endpoint should receive the included Requesty key");
    const includedKey = calls[0].authorization.slice("Bearer ".length);
    await save();
    const afterSave = await page.evaluate(() => ({ local: localStorage.getItem("paperuss.ai.settings.v1") || "", session: sessionStorage.getItem("paperuss.ai.sessionKeys.v1") || "" }));
    assert.ok(!afterSave.local.includes(includedKey) && !afterSave.session.includes(includedKey),
      "the included default must not be copied into user storage");

    await open();
    for (const endpoint of [customEndpoint, "http://router.requesty.ai/v1/chat/completions",
      "https://router.requesty.ai:8443/v1/chat/completions", "https://router.requesty.ai.attacker.invalid/v1/chat/completions"]) {
      const count = calls.length;
      await field("endpoint").fill(endpoint);
      assert.match(await label(), /required/i);
      assert.equal(await field("token").getAttribute("placeholder"), "Paste your key");
      assert.match(await testConnection(), /API key/i);
      assert.equal(calls.length, count, "an untrusted endpoint must not receive the public default");
    }
    assert.deepEqual(unexpected, []);

    // A deliberately entered personal key may be used with a custom endpoint.
    await field("endpoint").fill(customEndpoint);
    await field("token").fill(personalKey);
    assert.match(await testConnection(), /OK \(Requesty\)/);
    assert.equal(calls.at(-1).url, customEndpoint);
    assert.equal(calls.at(-1).authorization, `Bearer ${personalKey}`);
    await field("endpoint").fill(officialEndpoint);
    assert.match(await label(), /optional.*included key/i);
    await save();
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussAI,
      null, { timeout: 60000 });
    await open();
    assert.equal(await field("token").inputValue(), personalKey);
    assert.match(await testConnection(), /OK \(Requesty\)/);
    assert.equal(calls.at(-1).authorization, `Bearer ${personalKey}`);

    // Removing the personal key restores the public fallback, without placing
    // the default into session storage, and provider errors redact it.
    await field("token").fill("");
    await save();
    await open();
    assert.equal(await field("token").inputValue(), "");
    assert.match(await testConnection(), /OK \(Requesty\)/);
    assert.ok(calls.at(-1).authorization === `Bearer ${includedKey}`, "clearing a personal key should restore the bundled fallback");
    const tokens = await page.evaluate(() => JSON.parse(sessionStorage.getItem("paperuss.ai.sessionKeys.v1") || "{}"));
    assert.equal(tokens.requesty, undefined);
    reflectError = true;
    const error = await testConnection();
    assert.ok(error.includes("[redacted]"), "a reflected key should be redacted");
    assert.ok(!error.includes(includedKey), "provider errors must not reveal the included key in the UI");
    assert.deepEqual(unexpected, []);
    console.log("PASS: Requesty public default, host isolation, personal override, clearing, persistence and redaction (mocked network)");
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
