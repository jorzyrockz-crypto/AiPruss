/*
 * Optional Chromium integration test for the FreeAI provider, using a mocked
 * local proxy only. No request leaves for freeai.com and no real token is used.
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8100/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/freeai-provider.browser.js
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
const FREEAI_MODELS = ["cheaperinference/beam-contributor", "auto/chat:free", "auto/coding:free", "auto/reasoning:free"];
const TOKEN = "freeai-user-test-token";

async function main() {
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [], calls = [], unexpected = [];
  page.on("pageerror", error => errors.push(error.message));
  const origin = new URL(url).origin;
  await context.route("**/*", async route => {
    const req = route.request(), requestUrl = req.url();
    if (requestUrl === PROXY_URL) {
      const headers = { "cache-control": "no-store" };
      if (req.method() !== "POST") return route.fulfill({ status: 204, headers });
      const body = req.postDataJSON();
      const beamHistoryRejected = body.model === FREEAI_MODELS[0] && body.stream &&
        body.messages.some(m => m.role === "assistant" || String(m.content).includes("PRIOR CONVERSATION"));
      calls.push({ url: requestUrl, headers: req.headers(), body, beamHistoryRejected });
      if (!req.headers().authorization) {
        return route.fulfill({ status: 401, headers: { ...headers, "content-type": "application/json" },
          body: JSON.stringify({ error: { code: "unauthenticated", message: "Create an API token at https://www.freeai.com/settings/api." } }) });
      }
      if (beamHistoryRejected) {
        return route.fulfill({ status: 400, headers: { ...headers, "content-type": "application/json" },
          body: JSON.stringify({ error: { code: "request_rejected", message: "The model rejected this request. Check the request fields and try again.", type: "request_rejected" } }) });
      }
      if (body.stream) {
        return route.fulfill({ status: 200, headers: { ...headers, "content-type": "text/event-stream" },
          body: `data: ${JSON.stringify({ choices: [{ delta: { content: "Mock FreeAI streamed reply" } }] })}\n\ndata: [DONE]\n\n` });
      }
      return route.fulfill({ status: 200, headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify({ choices: [{ message: { content: "PapeRuss AI connected" } }] }) });
    }
    if (new URL(requestUrl).origin === origin) return route.continue();
    if (requestUrl.startsWith("https://fonts.googleapis.com/") || requestUrl.startsWith("https://fonts.gstatic.com/")) return route.abort();
    unexpected.push(requestUrl);
    return route.abort();
  });

  const boot = async () => {
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussAI, null, { timeout: 60000 });
  };
  const openSettings = async () => {
    await page.evaluate(() => window._paperussAI.settings());
    await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "visible" });
  };
  const field = name => page.locator(`.paperuss-ai-settings-dialog [name="${name}"]`);
  const testConnection = async () => {
    await page.locator(".paperuss-ai-settings-dialog [data-test]").click();
    const status = page.locator(".paperuss-ai-settings-dialog [data-test-status]");
    await status.locator("xpath=self::*[contains(concat(' ', normalize-space(@class), ' '), ' ok ') or contains(concat(' ', normalize-space(@class), ' '), ' error ')]")
      .waitFor({ state: "visible", timeout: 15000 });
    return status.innerText();
  };

  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60000 });
    await boot();

    await openSettings();
    const tile = page.locator('.paperuss-ai-settings-dialog [data-provider="freeai"]');
    assert.equal(await tile.isVisible(), true, "FreeAI tile must appear in AI settings");
    await tile.click();
    assert.match(await page.locator(".paperuss-ai-settings-dialog [data-provider-note]").innerText(),
      /freeai\.com\/settings\/api.*local dev proxy/is);
    assertCredential(await field("endpoint").inputValue(), OFFICIAL_ENDPOINT);
    assert.match(await page.locator(".paperuss-ai-settings-dialog [data-token-row] > span").innerText(), /required/i);
    assertCredential(await field("token").getAttribute("placeholder"), "Paste your key");
    assertCredential(await field("token").inputValue(), "");
    const options = await field("model").locator("option").evaluateAll(nodes => nodes.map(n => n.value));
    assert.deepEqual(options, FREEAI_MODELS, "the model selector must list the four FreeAI models");
    assertCredential(await field("model").inputValue(), "cheaperinference/beam-contributor");

    // Without a token the proxy receives no key and FreeAI's 401 message shows.
    assert.match(await testConnection(), /API token/i);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, PROXY_URL);
    assert.equal(calls[0].headers.authorization, undefined);

    // The user's own token is forwarded to the same-origin proxy.
    await field("token").fill(TOKEN);
    await field("model").selectOption("auto/coding:free");
    assert.match(await testConnection(), /OK \(FreeAI\)/);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].url, PROXY_URL);
    assertCredential(calls[1].headers.authorization, `Bearer ${TOKEN}`);
    assertCredential(calls[1].body.model, "auto/coding:free");
    assert.deepEqual(calls[1].body.reasoning, { enabled: false }, "FreeAI requests disable hidden reasoning");
    assertCredential(calls[1].body.messages[0].role, "system");

    await page.locator('.paperuss-ai-settings-dialog button[type="submit"]').click();
    await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "detached" });
    const stored = await page.evaluate(() => {
      const local = localStorage.getItem("paperuss.ai.settings.v1") || "";
      let settings = {};
      try { settings = JSON.parse(local) || {}; } catch (_) {}
      return {
        local,
        session: sessionStorage.getItem("paperuss.ai.sessionKeys.v1") || "",
        provider: window._paperussAI.state.provider,
        model: settings.model,
        endpoint: settings.endpoint,
      };
    });
    assert.equal(stored.provider, "freeai");
    assert.equal(stored.model, "auto/coding:free");
    assert.equal(stored.endpoint, OFFICIAL_ENDPOINT);
    assert.ok(!stored.local.includes(TOKEN), "the token must never be saved in local settings or public code");
    assert.ok(stored.session.includes(TOKEN), "the token must be kept in sessionStorage");

    // Streamed chat uses the same token and model through the proxy.
    await page.evaluate(() => window._paperussAI.open());
    await page.waitForFunction(() => window._paperussAI.state.open);
    const beforeChat = calls.length;
    await page.evaluate(() => window._paperussAI.run("A generic mocked prompt"));
    await page.waitForFunction(() => !window._paperussAI.state.busy);
    assert.equal(calls.length, beforeChat + 1);
    assertCredential(calls.at(-1).headers.authorization, `Bearer ${TOKEN}`);
    assert.equal(calls.at(-1).body.model, "auto/coding:free");
    assert.equal(calls.at(-1).body.stream, true);
    assert.deepEqual(calls.at(-1).body.reasoning, { enabled: false });
    assert.ok((await page.locator(".paperuss-ai-msg.assistant").last().textContent()).includes("Mock FreeAI streamed reply"));
    assertCredential(await page.locator(".paperuss-ai-msg.assistant .paperuss-ai-provider-badge").last().textContent(), "via FreeAI");

    // Second FreeAI Beam skill in the same chat: the mocked API rejects the
    // flattened history once, the app retries without it, and later skills in
    // the same chat do not send the rejected history again.
    await openSettings();
    await field("model").selectOption(FREEAI_MODELS[0]);
    await page.locator('.paperuss-ai-settings-dialog button[type="submit"]').click();
    await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "detached" });
    await page.locator("#paperussAiNewChat").click();
    const beforeBeamSkills = calls.length;
    await page.evaluate(() => window._paperussAI.action("humanize"));
    await page.waitForFunction(() => !window._paperussAI.state.busy);
    await page.evaluate(() => window._paperussAI.action("critique"));
    await page.waitForFunction(() => !window._paperussAI.state.busy);
    const beamSkills = calls.slice(beforeBeamSkills);
    assert.equal(beamSkills.length, 3, "second skill retries its rejected history once");
    assert.equal(beamSkills[0].beamHistoryRejected, false, "the first skill has no history");
    assert.equal(beamSkills[1].beamHistoryRejected, true, "the second skill first sends flattened history");
    assert.equal(beamSkills[1].body.messages.some(m => m.role === "assistant"), false);
    assert.equal(beamSkills[2].beamHistoryRejected, false, "the retry drops the rejected history");
    assert.doesNotMatch(beamSkills[2].body.messages[0].content, /PRIOR CONVERSATION/);
    assert.deepEqual(Array.from(beamSkills[2].body.messages, m => m.role), ["system", "user"]);
    assertCredential(beamSkills[2].body.messages[1].content, beamSkills[1].body.messages[1].content);
    assert.equal(await page.locator("#paperussAiMessages .paperuss-ai-msg.assistant").count(), 2);
    assert.equal(await page.locator("#paperussAiMessages .paperuss-ai-msg.error").count(), 0);
    const beforeThirdSkill = calls.length;
    await page.evaluate(() => window._paperussAI.action("takeaways"));
    await page.waitForFunction(() => !window._paperussAI.state.busy);
    const thirdSkill = calls.slice(beforeThirdSkill);
    assert.equal(thirdSkill.length, 1, "a later skill does not resend rejected history");
    assert.equal(thirdSkill[0].beamHistoryRejected, false);
    assert.doesNotMatch(thirdSkill[0].body.messages[0].content, /PRIOR CONVERSATION/);
    assert.equal(await page.locator("#paperussAiMessages .paperuss-ai-msg.assistant").count(), 3);

    // Reload keeps the provider and model; the tab's session token is restored.
    await page.reload({ waitUntil: "domcontentloaded" });
    await boot();
    await openSettings();
    assertCredential(await page.locator('.paperuss-ai-settings-dialog [data-provider="freeai"]').getAttribute("aria-pressed"), "true");
    assertCredential(await field("endpoint").inputValue(), OFFICIAL_ENDPOINT);
    assertCredential(await field("token").inputValue(), TOKEN);
    assertCredential(await field("model").inputValue(), FREEAI_MODELS[0]);
    assert.match(await testConnection(), /OK \(FreeAI\)/);
    assertCredential(calls.at(-1).headers.authorization, `Bearer ${TOKEN}`);
    assert.equal(unexpected.length, 0, "unexpected external request(s); URLs withheld");
    assert.deepEqual(errors, [], "page errors must be empty");
    console.log("PASS: FreeAI provider tile, models, required user token, local proxy path, session-only storage, streamed chat and reload (mocked network)");
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
