# ButterflAI text providers

Open ButterflAI and select **AI Settings & Models** (the gear). Choose a provider, review its endpoint and model, enter your own API key if needed, then **Test** and **Save**.

- Provider choice and endpoint/model edits are saved separately.
- **Cancel** discards unsaved edits.
- Clearing a personal key and saving removes it from the current session. The included key is used again where available.

## Options and limits

- **Groq.** Default model `openai/gpt-oss-120b`. An API key is required.
- **Google Gemini.** Default model `gemini-2.5-flash`. The native endpoint keeps Google Search grounding on. A custom OpenAI-compatible Gemini endpoint uses compatible chat instead.
- **OpenRouter.** Default model `openrouter/free`. An API key is required.
- **OVHcloud.** Default model `Olala-v1.0-mini-7A1B`. The anonymous limit is about 2 requests per minute per IP and model. This option uses anonymous access only.
- **Requesty.** Default model `google/gemma-4-31b-it`. The default model is listed as free. New organizations currently get 200 requests per day and 20 per minute shared across free models. Other models may be paid.
- **Cohere.** Default model `command-a-03-2025`. Free evaluation keys are limited to 1,000 API calls per month and are not for production. Paid plans may incur charges.
- **Local / compatible.** Any OpenAI-compatible endpoint, such as Ollama. The key is optional.
- **Bridge.** A local bridge endpoint. The key is optional.
- **Browser built-in.** Uses the browser's own model. No key.
- **Demo.** Never calls a model.

Limits and model prices can change. Check the [OVHcloud model](https://www.ovhcloud.com/en-gb/public-cloud/ai-endpoints/catalog/olala-v1-0-mini-7a1b/), the [Requesty free-model list](https://docs.requesty.ai/features/free-models) and the [Cohere rate limits](https://docs.cohere.com/docs/rate-limits) before use. Editing the endpoint or model can change availability, privacy terms and cost.

## Included keys

The Groq, OpenRouter, Gemini, Requesty and Cohere keys are intentionally included in the app source. They are public and are used only with their respective official HTTPS hosts when no personal key is entered.

Anyone can extract and use these keys, potentially consuming the owner's quota or incurring charges. Do not treat them as private credentials.

- A personal key overrides the included key and is stored per provider in the current tab's `sessionStorage`.
- An older shared key already saved in local settings is retained and associated with its provider. It can be cleared explicitly in settings.
- Scripts running on the page can access these keys.
- The current security review and its remediation notes are in [butterflai-assessment.md](butterflai-assessment.md).

## Failover and privacy

Only the selected provider receives a request by default. An optional, disabled-by-default setting permits a retry through anonymous OVHcloud after a provider fails.

- The prompt, document context and conversation history are sent to the backup provider.
- The fallback is not used for images (including images in conversation history), connection tests, or after a partial streamed answer.
- Completed responses identify the provider used.
- Demo mode never calls a model.

## CORS

The app calls the configured endpoint directly from the browser, so the endpoint must be browser-reachable and permit CORS. For a hosted preview, configure a suitable gateway or same-origin proxy rather than relying on a sandbox loopback address. Network, provider and browser restrictions can block a connection even when the key is valid.
