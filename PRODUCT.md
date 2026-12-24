# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Students, teachers, independent researchers, academics, small teams, and individual owners who write, organise and publish documents. They work in a browser on tablets, phones and desktops. They need notes and papers to stay on their own device, and they may work offline.

## Product Purpose

AiPruss is a local-first writing, slides and publishing studio that runs in the browser. It keeps notes, papers, citation chips and bibliography in browser storage on the user's device. Success means a user can write, organise, turn prose into slides, cite sources, and print or export without a server holding their content.

## Positioning

One workspace where notes, Leaves, Foliage slides, citations and print/PDF share one store, all local-first on the device, with ButterflAI running on the user's own provider or local endpoint. The app has four modes: Document & Print, Presentation Slide, Spatial Canvas, and Zen Sanctuary.

## Operating Context

The app runs as a static site or an installed PWA in a browser on tablet, phone or desktop, with touch, stylus and keyboard support. Data lives in IndexedDB and local/session storage. `.pruss` files move or archive all data. AI runs through a provider or local endpoint the user picks: Groq, Google Gemini, OpenRouter, FreeAI, OVHcloud, Requesty, Cohere, Local / compatible, Bridge, Browser built-in, or Demo. Tests run with Node's built-in test runner.

## Capabilities and Constraints

- **Leaves:** nested note sections, each with its own view, layout and print setup.
- **Foliage slides:** editable deck generated from the active Leaf or Canopy; rule-based and offline.
- **ButterflAI:** chat, rewrite and generate with context from the open Note, selected text or memory; streaming answers and an optional backup provider.
- **Citations:** structured citation chips, a shared bibliography, and import/export support.
- **Print and export:** Print View, Save as PDF, styled HTML and Word export share one page setup.
- **Offline PWA:** the service worker caches only the app shell, never notes.
- **Stack:** plain HTML, CSS and JavaScript. One HTML entry (`PapeRuss-v60.1.0-tablet-edition.html`), two JS bundles plus vendored PDF tools, CSS, icons and a service worker. No framework, compiler or package install.
- **Hard constraints:** no backend; static folder on any host; keep one HTML entry and no build step; keep offline PWA install working; keep bundled developer AI keys public and documented as public; keep the `.pruss` backup format for moving and archiving data.
- **Vocabulary:** Leaves, Canopy, Foliage, ButterflAI, Zen, Grove, Veins, `.pruss`.
- **Open facts:** no license file is present; no public demo URL is recorded; the README screenshot placeholder (`docs/media/aipruss-overview.png`) is empty.

## Brand Commitments

- Name: AiPruss (PapeRuss product line).
- Voice: calm and plain.
- Assets: app icons in `assets/icons/`; the ButterflAI companion (one sharp vector body, sizes 56, 72 and 88 px).

## Evidence on Hand

- Working static app in this repo: entry HTML, `assets/`, `manifest.webmanifest`, `paperuss-sw.js`.
- Guides in `docs/`: install, deploy, ai-providers, foliage, print-export, butterflai-assessment, ux-audit-2026-12.
- Supporting docs: `CITATION-CHIP-SPEC.md`, `DISTRIBUTION-LAUNCH-KIT.md`, `COMPETITIVE-SCAN-research-writing-2026.md`.
- Automated tests in `tests/` run with Node's built-in test runner.
- Not present: license file, public demo URL, README screenshot.

## Product Principles

- Keep the user's content on the user's device and working offline.
- Keep writing, slides, citations and print/export in one workspace.
- Let the user choose and control the AI provider.
- Keep the app static, simple to host, and free of a build step.
- Stay calm and usable with touch, stylus and keyboard.

## Accessibility & Inclusion

No formal standard is recorded. The app supports touch, stylus and keyboard input, with phone, tablet and desktop layouts.
