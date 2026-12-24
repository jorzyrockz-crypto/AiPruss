# ButterflAI text providers

Open ButterflAI and select **AI Settings & Models** (the gear). Choose a provider, review its endpoint and model, enter your own API key if needed, then **Test** and **Save**.

- Provider choice and endpoint/model edits are saved separately.
- **Cancel** discards unsaved edits.
- Clearing a personal key and saving removes it from the current session. The included key is used again where available.

## Options and limits

- **Google Gemini.** Default model `gemini-3.5-flash-lite`. The native endpoint keeps Google Search grounding on. If a grounded request returns 429, the app retries that request once without the search tool; each later request tries grounding again. A custom OpenAI-compatible Gemini endpoint uses compatible chat instead. The same Gemini key also makes pictures with `gemini-3.1-flash-image`. Picture generation needs a paid-tier project; see [Gemini pictures](#gemini-pictures). If the key has no image quota, the app uses a free vector clip from Iconify instead.
- **OpenRouter.** Default model `openrouter/free`. An API key is required.
- **FreeAI.** Default model `cheaperinference/beam-contributor`; all FreeAI requests disable hidden reasoning. Models: `cheaperinference/beam-contributor`, `auto/chat:free`, `auto/coding:free`, `auto/reasoning:free`. Beam rejects requests that contain an `assistant` role message; for Beam only, the app moves the last six history messages into the system message as labeled context so follow-ups in the same chat work. If FreeAI still returns 400 `request_rejected` while earlier turns are included, the app retries the same request once without those turns and skips history for later requests in that chat. Beam history is capped (last six turns, about 12,000 characters) so long earlier turns cannot bury the current request, and Beam alone gets six short numbered rules: do only the asked task, return only the requested output, use only facts from the context, copy the exact format, return JSON alone for JSON skills. If Action Items returns no task card, the app retries once in cards-only words and keeps the retry only if it makes cards. JSON skills also accept a JSON object found inside a reply that has text before it. Other providers keep normal message history. Saved settings that hold the old `auto/chat:free` default move to Beam once; a later model choice is kept. If Beam is unavailable, the app retries once with `auto/chat:free`; auth, rate-limit and timeout errors do not retry. An API key is required. Create a free token at [freeai.com/settings/api](https://freeai.com/settings/api). The token is not included in the app; it stays in the current tab's `sessionStorage`.
- **Requesty.** Default model `google/gemma-4-31b-it`. The default model is listed as free. New organizations currently get 200 requests per day and 20 per minute shared across free models. Other models may be paid.
- **Cohere.** Default model `command-a-03-2025`. Free evaluation keys are limited to 1,000 API calls per month and are not for production. Paid plans may incur charges.
- **Local / compatible.** Any OpenAI-compatible endpoint, such as Ollama. The key is optional.
- **Bridge.** A local bridge endpoint. The key is optional.
- **Browser built-in.** Uses the browser's own model. No key.
- **Demo.** Never calls a model.

Limits and model prices can change. Check the [Requesty free-model list](https://docs.requesty.ai/features/free-models) and the [Cohere rate limits](https://docs.cohere.com/docs/rate-limits) before use. Editing the endpoint or model can change availability, privacy terms and cost.

## Gemini pictures

The app sends pictures to `gemini-3.1-flash-image` (Nano Banana 2) on the Gemini API. Google does not offer this model on the Free tier. On a Free tier project, every image request returns `429 RESOURCE_EXHAUSTED` and the app falls back to a vector clip. Text chat can still work on the same key. A successful text **Test** does not prove that pictures will work.

To enable real Gemini pictures, upgrade the project that owns your key to the paid tier:

1. Open [Google AI Studio API keys](https://aistudio.google.com/api-keys) and find your key. Note the project in its row. The **Plan** column shows `Free` or `Paid` for that project.
2. Open [Google AI Studio projects](https://aistudio.google.com/projects) and find the same project. Click **Set up billing** in the **Billing Tier** column.
3. Choose an existing billing account, or create a new one, then add a payment method. If Google asks for the Prepay plan, buy at least $5 of credits. Google says Prepay credits expire after 12 months and are not refundable; Postpay is also offered to some accounts.
4. Wait about 10 minutes for the tier change. Then open [AI Studio Billing](https://aistudio.google.com/billing) and check that the key's project shows `Paid` on the API keys page. An empty Prepay balance stops all keys on that billing account with `402 Payment Required`; add credits to fix it.
5. Check your model limits on [AI Studio rate limits](https://aistudio.google.com/rate-limit). The paid limits for image models apply to the project, not to one key.
6. Reload the app page. No new key and no code change are needed. Use `/image <prompt>`, the image action, or a slide cover that asks for a picture. The card label changes from `Vector Clip` to `Gemini`.

Costs for `gemini-3.1-flash-image` on the paid tier (Google's price list, read in December 2026):

- Input: $0.50 per 1 million tokens, for text and images.
- Image output: $60 per 1 million tokens. Google states this as about $0.067 per 1K picture, $0.101 per 2K, and $0.151 per 4K.
- Text and thinking output: $3 per 1 million tokens.
- Grounding with Google Web and Image Search: 5,000 free search requests per month, shared across Gemini 3 and newer models, then $14 per 1,000 requests, with a daily cap of 1,500 requests.

Prices can change. Check the [Gemini Developer API pricing](https://aistudio.google.com/docs/pricing) and [billing guide](https://ai.google.dev/gemini-api/docs/billing) before you pay. Set a budget or spend cap in Google Cloud if you want a hard limit.

A 429 for images with `quotaId` values that end in `-FreeTier` means the project is still on the Free tier. The app keeps working and uses a vector clip until the upgrade is active. Keep your key out of public files and commits.

## Cloudflare pictures

The app can make pictures with Cloudflare Workers AI `@cf/black-forest-labs/flux-1-schnell` before Gemini and before vector clips. Cloudflare gives every account 10,000 free neurons per day. A 1024×1024 image at 4 steps uses about 58 neurons, so the free allowance covers about 170 such images per day. Extra use needs the Workers Paid plan and costs about $0.0005 per image.

To enable it:

1. Create a Cloudflare account and open Workers AI in the dashboard.
2. Select **Use REST API**, create a **Workers AI API Token**, and copy your **Account ID**.
3. Open ButterflAI → **AI Settings & Models** → **Cloudflare image generation**, paste both values, then **Save**.
4. Use `/image <prompt>`, the image action, or a slide cover that asks for a picture. The card label changes from `Vector Clip` to `Cloudflare`.

Notes:

- Cloudflare returns a JPEG. The app still shows the picture even if Gemini is not configured.
- If Cloudflare fails, the app falls back to Gemini when a Gemini key is present, then to a vector clip.
- FLUX.1 schnell accepts prompts up to 2048 characters and up to 8 steps. The app uses 4 steps.
- The token stays in this tab's `sessionStorage`.
- The browser cannot call Cloudflare directly because of CORS. On `localhost` or `127.0.0.1`, `node scripts/serve-local.js` proxies `/cloudflare-api/*` to Cloudflare. A hosted site needs a same-origin proxy or gateway.
- For local development, you can also put the token and account ID in `assets/dev-keys.local.js` as `cloudflare` and `cloudflareAccount`.
- Set `CLOUDFLARE_API_TOKEN` and `PAPERUSS_CLOUDFLARE_UPSTREAM` in the environment for a local proxy.

## Included keys

The OpenRouter, Requesty and Cohere keys are intentionally included in the app source. They are public and are used only with their respective official HTTPS hosts when no personal key is entered.

Anyone can extract and use these keys, potentially consuming the owner's quota or incurring charges. Do not treat them as private credentials.

- A personal key overrides the included key and is stored per provider in the current tab's `sessionStorage`.
- An older shared key already saved in local settings is retained and associated with its provider. It can be cleared explicitly in settings.
- Scripts running on the page can access these keys.
- The current security review and its remediation notes are in [butterflai-assessment.md](butterflai-assessment.md).

## Failover and privacy

Only the selected provider receives a request by default. An optional, disabled-by-default setting permits a retry through other backup providers you choose after a provider fails.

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

To keep a token in a local file: copy `assets/dev-keys.local.js.example` to `assets/dev-keys.local.js` and paste it as `freeai: "..."` or `cloudflare: "..."` (with `cloudflareAccount: "..."` for Cloudflare). `assets/dev-keys.local.js` is listed in `.gitignore`. The tracked loader `assets/dev-keys-loader.js` loads it only on loopback or `file:` pages, so the published site never requests it. A FreeAI development key is still locked to the official `https://www.freeai.com/api/v1/chat/completions` endpoint, and a Cloudflare development key is locked to `https://api.cloudflare.com/client/v4/`. Neither is ever sent to another host or another provider. A token typed in AI settings overrides it and stays in this tab's `sessionStorage`.

The published static site has no proxy, so FreeAI needs a server-side proxy there. Other providers that allow browser requests work directly.
