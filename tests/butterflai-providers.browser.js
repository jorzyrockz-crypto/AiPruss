/*
 * Optional Chromium integration test, using mocked provider endpoints only.
 * Start the app and run, for example:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8000/ \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/butterflai-providers.browser.js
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

const url = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;

async function main() {
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [], calls = [];
  let failRequesty = false, holdChat = false, releaseChat, markChatStarted;
  const chatHeld = new Promise(resolve => { releaseChat = resolve; });
  const chatStarted = new Promise(resolve => { markChatStarted = resolve; });
  page.on("pageerror", error => errors.push(error.message));
  await context.addInitScript(() => {
    if (sessionStorage.getItem("provider-test-initialized")) return;
    localStorage.setItem("paperuss.ai.settings.v1", JSON.stringify({
      provider: "requesty", endpoint: "https://router.requesty.ai/v1/chat/completions",
      model: "legacy-model", apiKey: "old-example-key", includeNotes: false,
    }));
    sessionStorage.setItem("provider-test-initialized", "yes");
  });
  await page.route(/^https:\/\/(router\.requesty\.ai|api\.cohere\.ai|openrouter\.ai|generativelanguage\.googleapis\.com)\//, async route => {
    const req = route.request();
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "POST, OPTIONS",
      "access-control-allow-headers": "content-type, authorization, x-goog-api-key, http-referer, x-title",
    };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
    const body = req.postDataJSON();
    calls.push({ url: req.url(), headers: req.headers(), body });
    if (holdChat && body.stream && req.url().includes("router.requesty.ai")) {
      holdChat = false; markChatStarted(); await chatHeld;
    }
    if (failRequesty && req.url().includes("router.requesty.ai")) {
      return route.fulfill({ status: 429, headers, contentType: "application/json", body: '{"error":"test rate limit"}' });
    }
    if (body.stream) {
      const text = "Streamed provider answer";
      try { return await route.fulfill({ status: 200, headers, contentType: "text/event-stream", body: `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\ndata: [DONE]\n\n` }); }
      catch (_) { return; } // The user may have stopped a held request.

    }
    if (req.url().includes("generativelanguage.googleapis.com")) {
      return route.fulfill({ status: 200, headers, contentType: "application/json", body: JSON.stringify({ candidates: [{ content: { parts: [{ text: "PapeRuss AI connected" }] } }] }) });
    }
    return route.fulfill({ status: 200, headers, contentType: "application/json", body: JSON.stringify({ choices: [{ message: { content: "PapeRuss AI connected" } }] }) });
  });

  const openSettings = async () => {
    await page.evaluate(() => window._paperussAI.settings());
    await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "visible" });
  };
  const choose = id => page.locator(`[data-provider="${id}"]`).click();
  const field = name => page.locator(`.paperuss-ai-settings-dialog [name="${name}"]`);
  const save = async () => {
    await page.locator('.paperuss-ai-settings-dialog button[type="submit"]').click();
    await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "detached" });
  };
  const cancel = async () => {
    await page.locator('.paperuss-ai-settings-dialog .modal-actions [data-close]').click();
    await page.locator(".paperuss-ai-settings-dialog").waitFor({ state: "detached" });
  };
  const testConnection = async () => {
    await page.locator("[data-test]").click();
    await page.locator("[data-test-status].ok, [data-test-status].error").waitFor({ state: "visible", timeout: 15000 });
    return page.locator("[data-test-status]").innerText();
  };

  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => window._paperussAI && window._paperussSurfaceBridges);
    await page.waitForTimeout(1000);
    assert.equal(await page.evaluate(() => window._paperussAI.state.provider), "requesty");
    assert.ok((await page.evaluate(() => localStorage.getItem("paperuss.ai.settings.v1"))).includes("old-example-key"), "legacy key missing from storage (value withheld)");

    await openSettings();
    for (const id of ["requesty", "cohere"]) assert.equal(await page.locator(`[data-provider="${id}"]`).isVisible(), true);
    assert.match(await page.locator("[data-provider-note]").innerText(), /keys you paste stay.*session storage/i);
    assertCredential(await field("token").inputValue(), "old-example-key");
    assertStatus(await testConnection(), /OK \(Requesty\)/);
    assertCredential(calls.at(-1).headers.authorization, "Bearer old-example-key");
    // Cancel must not erase the preserved key.
    await field("token").fill("");
    await cancel();
    await openSettings();
    assertCredential(await field("token").inputValue(), "old-example-key");
    await field("token").fill("");
    await save();
    assert.equal(await page.evaluate(() => "apiKey" in JSON.parse(localStorage.getItem("paperuss.ai.settings.v1"))), false);

    // The owner-approved keys are restored without exposing their values in test output.
    await openSettings();
    assertCredential(await field("token").inputValue(), "");
    assert.match(await page.locator("[data-provider-note]").innerText(), /included key/i);
    assertStatus(await testConnection(), /OK \(Requesty\)/);
    const requestyAuth = calls.at(-1).headers.authorization;
    assert.ok(requestyAuth && requestyAuth.startsWith("Bearer ") && requestyAuth !== "Bearer old-example-key", "Requesty included key missing");
    await field("endpoint").fill("https://untrusted.example/v1/chat/completions");
    const beforeUntrusted = calls.length;
    assertStatus(await testConnection(), /API key/);
    assert.equal(calls.length, beforeUntrusted, "included key must not be sent to a different host");
    await field("endpoint").fill("https://router.requesty.ai/v1/chat/completions");
    await choose("gemini");
    await field("token").fill("gemini-test-key");
    assertStatus(await testConnection(), /OK \(Google Gemini\)/);
    assertCredential(calls.at(-1).headers["x-goog-api-key"], "gemini-test-key");
    await choose("openrouter");
    assertStatus(await testConnection(), /OK \(OpenRouter\)/);
    const routerAuth = calls.at(-1).headers.authorization;
    assert.ok(routerAuth && routerAuth.startsWith("Bearer ") && routerAuth !== requestyAuth, "provider keys must remain separate");
    await cancel();

    await openSettings();
    assert.equal(await page.locator('[data-provider="ovhcloud"]').count(), 0, "OVHcloud must stay removed");
    assert.equal(await page.locator('[data-provider="groq"]').count(), 0, "Groq must stay removed");
    await choose("compatible");
    assert.equal(await field("endpoint").isVisible(), true);
    assert.equal(await field("endpoint").inputValue(), "");
    await choose("requesty");
    assert.match(await page.locator("[data-provider-note]").innerText(), /public test key.*official Requesty HTTPS endpoint/i);
    await field("token").fill("discard-requesty-key");
    await field("model").fill("discard-model");
    await choose("cohere");
    await field("token").fill("discard-cohere-key");
    await choose("requesty");
    assertCredential(await field("token").inputValue(), "discard-requesty-key");
    assert.equal(await field("model").inputValue(), "discard-model");
    await cancel();
    assert.equal(await page.evaluate(() => window._paperussAI.state.provider), "requesty");
    const cancelledTokens = await page.evaluate(() => JSON.parse(sessionStorage.getItem("paperuss.ai.sessionKeys.v1") || "{}"));
    assertCredential(cancelledTokens.requesty, undefined);
    assertCredential(cancelledTokens.cohere, undefined);

    await openSettings();
    await choose("requesty");
    assertCredential(await field("token").inputValue(), "");
    await field("token").fill("requesty-test-key");
    await field("endpoint").fill("https://router.requesty.ai/v1/chat/completions?region=global");
    await field("model").fill("nvidia/nemotron-3-super-120b-a12b");
    await choose("cohere");
    assert.match(await page.locator("[data-provider-note]").innerText(), /capped monthly.*not for production/i);
    await field("token").fill("cohere-test-key");
    await choose("requesty");
    assertCredential(await field("token").inputValue(), "requesty-test-key");
    assert.equal(await field("model").inputValue(), "nvidia/nemotron-3-super-120b-a12b");
    await save();
    assert.equal(await page.evaluate(() => window._paperussAI.state.provider), "requesty");
    const storage = await page.evaluate(() => ({ local: localStorage.getItem("paperuss.ai.settings.v1"), session: sessionStorage.getItem("paperuss.ai.sessionKeys.v1") }));
    assert.ok(!/requesty-test-key|cohere-test-key/.test(storage.local), "personal keys must not be saved to local storage");
    assertCredential(JSON.parse(storage.session).requesty, "requesty-test-key");
    assertCredential(JSON.parse(storage.session).cohere, "cohere-test-key");

    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() => window._paperussAI && window._paperussSurfaceBridges);
    await openSettings();
    assertCredential(await field("token").inputValue(), "requesty-test-key");
    assert.equal(await field("model").inputValue(), "nvidia/nemotron-3-super-120b-a12b");
    assertStatus(await testConnection(), /OK \(Requesty\)/);
    let last = calls.at(-1);
    assert.equal(last.url, "https://router.requesty.ai/v1/chat/completions?region=global");
    assertCredential(last.headers.authorization, "Bearer requesty-test-key");
    assert.equal(last.body.model, "nvidia/nemotron-3-super-120b-a12b");
    assert.equal(last.body.messages[0].content, "You are ButterflAI. Respond briefly.");
    assert.match(last.body.messages.at(-1).content, /PapeRuss AI connected/);

    // Testing a draft provider neither changes the active provider nor uses fallback.
    await choose("cohere");
    assertCredential(await field("token").inputValue(), "cohere-test-key");
    assertStatus(await testConnection(), /OK \(Cohere\)/);
    last = calls.at(-1);
    assertCredential(last.headers.authorization, "Bearer cohere-test-key");
    assert.equal(last.body.messages[0].role, "developer");
    assert.equal("store" in last.body, false);
    assert.equal(await page.evaluate(() => window._paperussAI.state.provider), "requesty");
    await cancel();

    await page.evaluate(() => window._paperussAI.open());
    await page.waitForFunction(() => window._paperussAI.state.open);

    // Testing an unsaved provider while a chat is in flight must not replace
    // the active provider's abort controller or credentials.
    holdChat = true;
    const pendingChat = page.evaluate(() => window._paperussAI.run("A held generic prompt"));
    await Promise.race([chatStarted, new Promise((_, reject) => { const timer = setTimeout(() => reject(new Error("held chat did not start")), 15000); timer.unref?.(); })]);
    await openSettings();
    await choose("cohere");
    assertStatus(await testConnection(), /OK \(Cohere\)/);
    assert.equal(await page.evaluate(() => window._paperussAI.state.provider), "requesty");
    assert.equal(await page.evaluate(() => window._paperussAI.state.busy), true);
    await cancel();
    await page.locator("#paperussAiStop").click();
    releaseChat();
    await pendingChat;
    await page.waitForFunction(() => !window._paperussAI.state.busy);
    assert.doesNotMatch(await page.locator("#paperussAiMessages").textContent(), /Streamed provider answer/);

    await page.evaluate(() => window._paperussAI.run("A generic test prompt"));
    await page.waitForFunction(() => !window._paperussAI.state.busy);
    assert.match(await page.locator("#paperussAiMessages").textContent(), /Streamed provider answer/);
    assert.equal(await page.locator(".paperuss-ai-msg.assistant .paperuss-ai-provider-badge").last().textContent(), "via Requesty");
    assertCredential(calls.at(-1).headers.authorization, "Bearer requesty-test-key");
    assert.equal(calls.at(-1).body.stream, true);
    assert.match(await page.locator("#paperussAiModelPill").textContent(), /Requesty/);

    // A failed connection test does not pass and does not switch providers.
    failRequesty = true;
    await openSettings();
    const beforeTest = calls.length;
    assertStatus(await testConnection(), /Could not connect.*429/);
    assert.equal(calls.length, beforeTest + 1);
    assert.match(calls.at(-1).url, /router\.requesty\.ai/);
    await cancel();

    // Clearing one key does not clear or substitute another provider's key.
    await openSettings();
    await choose("requesty");
    await field("token").fill("");
    await save();
    const tokens = await page.evaluate(() => JSON.parse(sessionStorage.getItem("paperuss.ai.sessionKeys.v1")));
    assertCredential(tokens.requesty, undefined);
    assertCredential(tokens.cohere, "cohere-test-key");
    failRequesty = false;
    const count = calls.length;
    await openSettings();
    assertCredential(await field("token").inputValue(), "");
    assertStatus(await testConnection(), /OK \(Requesty\)/);
    assert.equal(calls.length, count + 1);
    assert.ok(calls.at(-1).headers.authorization?.startsWith("Bearer ") &&
      calls.at(-1).headers.authorization !== "Bearer requesty-test-key", "clearing the personal key should restore the included Requesty key");
    await cancel();

    // The expanded provider list must remain usable on a phone-sized viewport.
    await page.setViewportSize({ width: 390, height: 844 });
    await openSettings();
    const geometry = await page.evaluate(() => {
      const grid = document.querySelector(".paperuss-ai-provider-grid");
      const body = document.querySelector(".paperuss-ai-settings-body");
      const buttons = [...grid.querySelectorAll("button")].slice(0, 2).map(b => b.getBoundingClientRect());
      return { columns: getComputedStyle(grid).gridTemplateColumns.split(" ").length, overflow: body.scrollWidth - body.clientWidth, gap: buttons[1].left - buttons[0].right };
    });
    assert.equal(geometry.columns, 2);
    assert.ok(geometry.overflow <= 1, `settings overflow by ${geometry.overflow}px`);
    assert.ok(geometry.gap >= 0, "provider buttons overlap");
    await cancel();

    // An ambiguous legacy key is kept, not guessed or lost, and can be
    // explicitly assigned to the intended provider.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => {
      localStorage.setItem("paperuss.ai.settings.v1", JSON.stringify({ provider: "none", endpoint: "", model: "", apiKey: "ambiguous-example-key" }));
      sessionStorage.removeItem("paperuss.ai.sessionKeys.v1");
    });
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(() => window._paperussAI && window._paperussSurfaceBridges);
    await openSettings();
    await choose("requesty");
    assert.equal(await page.locator("[data-assign-legacy-key]").isVisible(), true);
    await page.locator("[data-assign-legacy-key]").click();
    assertCredential(await field("token").inputValue(), "ambiguous-example-key");
    await cancel();
    let oldSettings = await page.evaluate(() => JSON.parse(localStorage.getItem("paperuss.ai.settings.v1")));
    assertCredential(oldSettings.apiKey, "ambiguous-example-key");
    assert.equal(oldSettings.legacyApiKeyProvider, undefined);
    await openSettings();
    await choose("requesty");
    await page.locator("[data-assign-legacy-key]").click();
    await save();
    oldSettings = await page.evaluate(() => JSON.parse(localStorage.getItem("paperuss.ai.settings.v1")));
    assertCredential(oldSettings.apiKey, "ambiguous-example-key");
    assert.equal(oldSettings.legacyApiKeyProvider, "requesty");
    failRequesty = false;
    await openSettings();
    assertStatus(await testConnection(), /OK \(Requesty\)/);
    assertCredential(calls.at(-1).headers.authorization, "Bearer ambiguous-example-key");
    await cancel();

    // The upstream offline briefing and scroll chevron must keep working with
    // the new provider routing, without sending a request to any endpoint.
    await openSettings();
    await choose("demo");
    await save();
    await page.evaluate(() => window._paperussAI.open());
    const beforeDemo = calls.length;
    for (const prompt of ["/briefing", "Run my daily briefing"]) {
      await page.evaluate(text => window._paperussAI.run(text), prompt);
      const answer = await page.locator(".paperuss-ai-msg.assistant").last().textContent();
      assert.match(answer, /open loop/i);
      assert.match(answer, /suggested next step/i);
      assert.match(answer, /via Offline Demo/i);
    }
    await page.evaluate(() => { window.paperussAiScrollChevron.state.unread = 5; });
    await page.evaluate(() => window._paperussAI.action("briefing"));
    assert.match(await page.locator(".paperuss-ai-msg.assistant").last().textContent(), /suggested next step/i);
    await page.waitForFunction(() => window.paperussAiScrollChevron.state.unread === 0);
    await page.waitForTimeout(250); // Wait for the rendered briefing to acquire its full scroll height.
    const chevron = await page.evaluate(() => {
      const messages = document.getElementById("paperussAiMessages");
      messages.scrollTop = messages.scrollHeight;
      window.paperussAiScrollChevron.measure();
      const button = document.getElementById("paperussAiScrollChevron");
      return { direction: button.dataset.dir, hidden: button.getAttribute("aria-hidden") };
    });
    assert.deepEqual(chevron, { direction: "up", hidden: "false" });
    await page.evaluate(() => window.paperussAiScrollChevron.collapse());
    assert.equal(await page.locator("[data-bf-digest]").count(), 1);
    assert.ok(await page.locator(".bf-msg-collapsed").count() >= 2);
    await page.evaluate(() => window.paperussAiScrollChevron.expand());
    assert.equal(await page.locator("[data-bf-digest], .bf-msg-collapsed").count(), 0);
    assert.equal(calls.length, beforeDemo);

    assert.equal(errors.length, 0, "unexpected page error(s); messages withheld");
    console.log(`ButterflAI provider UI: passed (${calls.length} mocked POSTs, desktop and phone)`);
  } finally {
    releaseChat();
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
