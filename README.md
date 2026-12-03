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

## Generate slides from a Leaf

With a document Leaf active, choose **File → Secondary Tools → Generate Foliage from Active Leaf/Canopy**. On a tablet, **Generate Foliage** is near the top of the File menu; on a phone or a narrow tablet, use **More document actions → Generate Foliage**. The tablet workbench keeps settings beside a larger preview; swipe or use its arrows, and open **Read slide text** for a larger, readable transcript of the current slide. After composing, the tablet toolbar has previous and next slide controls so you can navigate without opening the slide drawer. In short tablet landscapes, the editor fits slides to the available height when practical; use the zoom control to enlarge them. These actions remain available even when the source already has a linked deck; **Foliage Slides** opens the linked deck or its start screen. Name the presentation, adjust the density and images, and step through the slide preview or open its outline. **More options** contains the structure, layout, table and divider settings. The preview reports material that will be omitted, and the new editable Foliage retains a link to the unchanged source Leaf.

Slide text, links and table layouts are simplified, so review the resulting slides and resize dense text if needed. Locally stored images are checked before composing; external or pasted images without a stored media ID, widgets, and media attachments are not converted. If stored images are missing or unreadable, restore them and select **Check again**, or explicitly **Skip unavailable images** to keep the available ones. **Text only** excludes all stored images. Availability and source changes are rechecked before composition. A deck is limited to 100 slides: if the plan is larger, reduce the number of slides or split the Leaf first; no partial deck is created.

## Print and export page layout

In Print View, choose the paper size, orientation and margin preset for the active Leaf. Moderate uses 1-inch top and bottom margins and 0.75-inch sides; Wide uses 1-inch top and bottom and 1.5-inch sides; Thesis uses 1.5-inch top and left and 1-inch bottom and right. Print and Save as PDF use the same composed page geometry, with extra top or bottom clearance when Page Furniture needs it.

For Print or Save as PDF, use the matching paper size and orientation in the browser dialog, 100%/actual-size scaling, no additional browser margins, and turn off browser headers and footers. Browsers and printers can override page settings or impose unprintable areas. Styled HTML and Word exports carry the selected paper size, orientation and margins, but reflow in the receiving app and do not reproduce Print View pagination, Page Furniture or watermarks. When printing exported HTML, use the document's page settings rather than overriding its margins in the browser.

## Tests

Run the built-in Node tests with `node --test tests/*.test.js`. Optional Chromium tests in `tests/*.browser.js` require `playwright-core`, a Chromium executable and a running static app; their headers document the environment variables. `tests/print-export-pdf.browser.js` and `tests/print-export-margins.browser.js` additionally require `pdfjs-dist` to inspect generated PDFs. The margin suite checks paper sizes, all presets, zoom, custom fonts, Word package properties, HTML printing, furniture clearance and dense content at page boundaries; it does not run Microsoft Word or a physical printer. `tests/foliage-conversion.browser.js` covers tablet touch and viewport behavior, the conversion preview, editable deck, stored images, PowerPoint package and Print-view edits. The provider browser test uses mocked endpoints and does not send document data to a live service.
