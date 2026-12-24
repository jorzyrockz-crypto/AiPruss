# ButterflAI text providers

Open ButterflAI and select **AI Settings & Models** (the gear). Choose a provider, review its endpoint and model, enter your own API key if needed, then **Test** and **Save**.

- Provider choice and endpoint/model edits are saved separately.
- **Cancel** discards unsaved edits.
- Clearing a personal key and saving removes it from the current session. The included key is used again where available.

## Options and limits

- **Groq.** Default model `openai/gpt-oss-120b`. An API key is required.
- **Google Gemini.** Default model `gemini-2.5-flash`. The native endpoint keeps Google Search grounding on. A custom OpenAI-compatible Gemini endpoint uses compatible chat instead.
- **OpenRouter.** Default model `openrouter/free`. An API key is required.
- **FreeAI.** Default model `cheaperinference/beam-contributor`; all FreeAI requests disable hidden reasoning. Models: `cheaperinference/beam-contributor`, `auto/chat:free`, `auto/coding:free`, `auto/reasoning:free`. Beam rejects requests that contain an `assistant` role message; for Beam only, the app moves the last six history messages into the system message as labeled context so follow-ups in the same chat work. If FreeAI still returns 400 `request_rejected` while earlier turns are included, the app retries the same request once without those turns and skips history for later requests in that chat. Beam history is capped (last six turns, about 12,000 characters) so long earlier turns cannot bury the current request, and Beam alone gets six short numbered rules: do only the asked task, return only the requested output, use only facts from the context, copy the exact format, return JSON alone for JSON skills. If Action Items returns no task card, the app retries once in cards-only words and keeps the retry only if it makes cards. JSON skills also accept a JSON object found inside a reply that has text before it. Other providers keep normal message history. Saved settings that hold the old `auto/chat:free` default move to Beam once; a later model choice is kept. If Beam is unavailable, the app retries once with `auto/chat:free`; auth, rate-limit and timeout errors do not retry. An API key is required. Create a free token at [freeai.com/settings/api](https://freeai.com/settings/api). The token is not included in the app; it stays in the current tab's `sessionStorage`.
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

## Local development keys

FreeAI sends no CORS header, so a web page cannot call it directly. For local development, run the zero-dependency dev server:

```sh
node scripts/serve-local.js
```

It serves the app at `http://127.0.0.1:8100/PapeRuss-v60.1.0-tablet-edition.html` and forwards `/freeai-api/*` to `https://www.freeai.com/api/*`. On `localhost` or `127.0.0.1`, the FreeAI provider uses that same-origin proxy path automatically.

The proxy uses your token in this order: the `Authorization` header from the page (a token pasted in AI settings, or a dev key loaded below), then the `FREEAI_API_KEY` environment variable, then `assets/dev-keys.local.js`.

To keep a token in a local file: copy `assets/dev-keys.local.js.example` to `assets/dev-keys.local.js` and paste it as `freeai: "..."`. `assets/dev-keys.local.js` is listed in `.gitignore`. The tracked loader `assets/dev-keys-loader.js` loads it only on loopback or `file:` pages, so the published site never requests it. A development key is still locked to the official `https://www.freeai.com/api/v1/chat/completions` endpoint and is never sent to another host or another provider. A token typed in AI settings overrides it and stays in this tab's `sessionStorage`.

The published static site has no proxy, so FreeAI needs a server-side proxy there. Other providers that allow browser requests work directly.
