# AiPruss

**A local-first writing, slides and publishing studio that runs in your browser — for students, teachers and small teams who want their notes to stay on their own device.**

[![Version](https://img.shields.io/badge/version-60.1.0-4c6f5a)](PapeRuss-v60.1.0-tablet-edition.html)
[![License](https://img.shields.io/badge/license-not%20specified-lightgrey)](#license)
[![Platform](https://img.shields.io/badge/platform-browser-4c6f5a)](docs/install.md)
[![PWA](https://img.shields.io/badge/PWA-installable-4c6f5a)](docs/install.md)

> **Screenshot placeholder.** Add `docs/media/aipruss-overview.png` at **1280 × 720 px** (16:9). Show the Leaf editor with the ButterflAI drawer open. Replace this block with:
> `<img src="docs/media/aipruss-overview.png" alt="AiPruss editor with ButterflAI open" width="1280">`

## Why AiPruss

- **Local-first.** Notes and settings live in your browser's IndexedDB and local storage, not on a server.
- **Leaves, not pages.** Split a Note into Leaf sections, each with its own view, layout and print setup.
- **Slides from prose.** Turn a Leaf into an editable Foliage deck without leaving the app.
- **ButterflAI built in.** Chat, rewrite and generate with your own provider, or pick a local endpoint.
- **Real citations.** Citation chips and a bibliography stay attached to the text that uses them.
- **Works offline.** Install it as a PWA; locally saved Notes open and edit without a network.
- **No build step.** One static folder: an HTML entry, two JS bundles, CSS, icons and a service worker.
- **Portable backup.** Export a `.pruss` file to move or archive everything.

## Quick start

**Use it as an app.** Open the app over HTTPS (or `localhost` for development), then use the browser's install command. Full steps for desktop, iPhone, iPad and Mac are in [docs/install.md](docs/install.md).

**Deploy it as a static site.** Copy these together:

```
PapeRuss-v60.1.0-tablet-edition.html   ← app entry, keep the filename
manifest.webmanifest
paperuss-sw.js
assets/
index.html                             ← optional redirect at the site root
```

Open the explicit HTML entry. The manifest and worker use relative URLs, so root and subdirectory hosting both work. MIME types, caching headers and the worker update flow are in [docs/deploy.md](docs/deploy.md).

## Key features

- **Leaves and documents.** Nested Leaves, a document outline, per-Leaf views, page setup, tables, images and task widgets.
- **Foliage slides.** Generate an editable deck from the active Leaf or Canopy. Rule-based, offline and predictable. Details: [docs/foliage.md](docs/foliage.md).
- **ButterflAI.** Chat with context from the open Note, selected text or memory, streaming answers, rewrite actions and an optional backup provider.
- **Citations.** Structured citation chips, a shared bibliography and import/export support.
- **Offline notes.** A service worker caches the app shell only; your Notes never enter that cache.
- **Print and export.** Print View, Save as PDF, styled HTML and Word export share one page setup. Details: [docs/print-export.md](docs/print-export.md).

## AI providers

Choose a provider in **ButterflAI → AI Settings & Models**, then Test and Save. Endpoint and model are editable.

| Provider | What it needs |
|---|---|
| Google Gemini | An API key. The native endpoint keeps Google Search grounding. The same key makes pictures with `gemini-3.1-flash-image`, but pictures need a paid-tier project (about $0.067 per 1K picture); the Free tier has no image quota and falls back to a vector clip. Setup: [Gemini pictures](docs/ai-providers.md#gemini-pictures). |
| Cloudflare Workers AI | A Cloudflare account ID and a Workers AI API token. Makes pictures with `@cf/black-forest-labs/flux-1-schnell` before Gemini and vector clips. Free: 10,000 neurons/day (about 170 images at 1024×1024 and 4 steps); extra use needs Workers Paid. Setup: [Cloudflare pictures](docs/ai-providers.md#cloudflare-pictures). |
| OpenRouter | An API key. The included public key may be exhausted. |
| FreeAI | Your own FreeAI token from freeai.com/settings/api. The token is not included. Free models only. |
| Requesty | An API key. The included public key uses free models (200 requests/day at the time of writing). |
| Cohere | An API key. Free evaluation keys allow 1,000 calls per month. |
| Local / compatible | Your own OpenAI-compatible endpoint, such as Ollama. Key optional. |
| Bridge | A local bridge endpoint. Key optional. |
| Browser built-in | A supported browser model. No key. |
| Demo | Nothing. Never calls a model. |

**Keys ship with the app for development.** The OpenRouter, Requesty and Cohere keys are in the source on purpose. They are public. Anyone can copy them and spend the owner's quota. Do not treat them as private. A personal key in the current tab overrides them.
For local development, you can load your own FreeAI or Cloudflare token from a git-ignored file: copy `assets/dev-keys.local.js.example` to `assets/dev-keys.local.js`. Details: [docs/ai-providers.md](docs/ai-providers.md#local-development-keys).
FreeAI and Cloudflare block direct browser calls (CORS). For local development, run `node scripts/serve-local.js`; it serves the app and proxies both calls. Details: [docs/ai-providers.md](docs/ai-providers.md#local-development-keys).

Limits, privacy, failover behaviour and CORS notes: [docs/ai-providers.md](docs/ai-providers.md). The security review is in [docs/butterflai-assessment.md](docs/butterflai-assessment.md).

## Tech stack

- Plain HTML, CSS and JavaScript. No framework, no compiler, no package install.
- Two script bundles (`assets/bundle-10.js`, `assets/bundle-13.js`) plus a small vendor folder for pdf.js and pdf-lib.
- Browser APIs: IndexedDB, local/session storage, Service Worker, Fetch and SSE streaming.
- Node's built-in test runner for the test suite.

```
PapeRuss-v60.1.0-tablet-edition.html   app shell
manifest.webmanifest                   PWA identity and icons
paperuss-sw.js                         shell-only cache worker
index.html                             root redirect to the entry
assets/                                bundles, CSS, icons, vendored PDF tools
docs/                                  guides and reviews
scripts/update-pwa-cache.js            refresh the shell revision
tests/                                 Node and optional browser tests
```

## Roadmap

Tracked in the review and the launch kit, not as promises:

- Remove the bundled development keys and add a quota-limited proxy if a free demo is needed.
- Wrap document context as untrusted data for the model.
- Move chat thread storage out of plain local storage.
- Surface thread-write failures instead of dropping them.

See [docs/butterflai-assessment.md](docs/butterflai-assessment.md) and [DISTRIBUTION-LAUNCH-KIT.md](DISTRIBUTION-LAUNCH-KIT.md).

## Companion 3.1

- The floating ButterflAI companion uses one sharp vector body. The default size is 72 px. You can pick 56, 72 or 88 px in Settings.
- It speaks first with one short line, keeps bubbles short, and reports back after a long AI action.
- It remembers your name, tone, page size and last provider in local storage. The `.pruss` backup includes this store.
- One switch in Settings turns its speech off. The alert badge stays.
- It stays quiet while you type and keeps a 20 second gap between lines.

## Contributing

- Run the tests with `node --test tests/*.test.js`. Optional Chromium suites are `tests/*.browser.js` and need `playwright-core`; their headers list the extra setup.
- After changing any shell file, run `node scripts/update-pwa-cache.js` so the worker revision matches. The tests check it.
- Keep the entry filename and the `SHELL_ASSETS` list accurate. Offline install depends on both.
- Open a pull request with a short note on what changed and why.

## License

No license file is present in this repository. **TODO for the owner:** add a `LICENSE` file and name it here before inviting outside contributions. Until then, default copyright applies.

## Docs

| Document | What it covers |
|---|---|
| [docs/install.md](docs/install.md) | Install as a PWA, offline limits, storage and updates |
| [docs/deploy.md](docs/deploy.md) | Static hosting, headers, worker scope, releases |
| [docs/ai-providers.md](docs/ai-providers.md) | Provider setup, limits, keys, failover, CORS |
| [docs/foliage.md](docs/foliage.md) | Generate slides from a Leaf, limits and image rules |
| [docs/print-export.md](docs/print-export.md) | Page setup, printing and export behaviour |
| [docs/butterflai-assessment.md](docs/butterflai-assessment.md) | Security and quality review of ButterflAI |
| [docs/ux-audit-2026-12.md](docs/ux-audit-2026-12.md) | Interface audit |
| [CITATION-CHIP-SPEC.md](CITATION-CHIP-SPEC.md) | Citation chip format |

## Live demo

**TODO for the owner:** no public URL is recorded in this repository. Deploy the static folder, then add the link here and in the repository description.
