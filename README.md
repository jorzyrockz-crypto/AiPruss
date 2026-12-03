# AiPruss

## ButterflAI text providers

Open ButterflAI and select **AI Settings & Models** (the gear). Choose a provider, review its endpoint and model, enter your own API key if needed, then **Test** and **Save**. Provider choices and endpoint/model edits are saved separately. **Cancel** discards unsaved edits; clearing a personal key and saving removes it from the current session, reverting to an included key where available.

Additional text options include:

- **OVHcloud:** the default Olala model can be called anonymously, without a key. The published anonymous limit is approximately 2 requests per minute per IP and model. This option uses anonymous access only.
- **Requesty:** a key is required. The default model is listed as free; new organizations currently get 200 requests per day and 20 per minute shared across free models. Other models may be paid.
- **Cohere:** a free evaluation key is required. Trial keys are limited to 1,000 API calls per month and are not for production; production keys are paid.

These limits and model prices can change. Check the [OVHcloud model](https://www.ovhcloud.com/en-gb/public-cloud/ai-endpoints/catalog/olala-v1-0-mini-7a1b/), [Requesty free-model list](https://docs.requesty.ai/features/free-models), and [Cohere rate limits](https://docs.cohere.com/docs/rate-limits) before use. Editing the endpoint or model can change availability, privacy terms, and cost. The native Gemini endpoint retains Google Search grounding; a custom OpenAI-compatible Gemini endpoint uses compatible chat instead.

The original Groq, OpenRouter and Gemini keys are intentionally included in the app source. They are public and are used only with their respective official HTTPS endpoints when no personal key is entered. A personal key overrides the included key and is stored per provider in the current tab's `sessionStorage`. An older shared key already saved in local settings is retained and associated with its provider; it can be cleared explicitly in settings. Scripts running on the page can access these keys, and publicly bundled keys can be seen and used by anyone with the app source.

Only the selected provider receives a request by default. An optional, disabled-by-default setting permits a retry through anonymous OVHcloud after a provider fails; the prompt, document context and conversation history will be sent there. It is not used for images (including images in conversation history), connection tests, or after a partial streamed answer. Completed responses identify the provider used. Demo mode never calls a model.

The app calls the configured endpoint directly from the browser, so it must be browser-reachable and permit CORS. For a hosted preview, configure a suitable gateway or same-origin proxy rather than relying on the sandbox's loopback address. Network, provider and browser restrictions can prevent connections even when a key is valid.

## Tests

Run the built-in Node tests with `node --test tests/*.test.js`. Optional Chromium tests in `tests/*.browser.js` require `playwright-core`, a Chromium executable and a running static app; their headers document the environment variables. `tests/print-export-pdf.browser.js` additionally requires `pdfjs-dist` to inspect the generated PDF. The provider browser test uses mocked endpoints and does not send document data to a live service.
