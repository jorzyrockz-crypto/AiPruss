/*
 * Optional physical page-geometry regression. Start a static app server and
 * install playwright-core, Chromium and pdfjs-dist (4.x or 5.x), for example:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/print-export-margins.browser.js
 *
 * Exercises the real Print surface, Chromium PDFs, standalone HTML and DOCX
 * package internals. Word's own HTML importer and physical printers are not used.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

const url = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;
const PX_PER_MM = 96 / 25.4, PT_PER_MM = 72 / 25.4, TWIPS_PER_MM = 1440 / 25.4;
const margins = {
  normal: { top: 25.4, right: 25.4, bottom: 25.4, left: 25.4 },
  narrow: { top: 12.7, right: 12.7, bottom: 12.7, left: 12.7 },
  moderate: { top: 25.4, right: 19.05, bottom: 25.4, left: 19.05 },
  wide: { top: 25.4, right: 38.1, bottom: 25.4, left: 38.1 },
  thesis: { top: 38.1, right: 25.4, bottom: 25.4, left: 38.1 },
};
const papers = {
  a4: [210, 297], a3: [297, 420], letter: [215.9, 279.4],
  legal: [215.9, 355.6], folio: [215.9, 330.2],
};
const scenarios = [
  ["a4", "portrait", "normal"], ["a4", "portrait", "narrow"],
  ["a4", "portrait", "moderate"], ["a4", "portrait", "wide"],
  ["a4", "portrait", "thesis"], ["a4", "landscape", "thesis"],
  ["a3", "portrait", "thesis"], ["a3", "landscape", "thesis"],
  ["letter", "portrait", "moderate"], ["letter", "landscape", "thesis"],
  ["legal", "portrait", "wide"], ["legal", "landscape", "narrow"],
  ["folio", "portrait", "normal"], ["folio", "landscape", "thesis"],
];

function near(actual, expected, tolerance, message) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance,
    `${message}: expected ${expected} ± ${tolerance}, got ${actual}`);
}
function dimensions(size, orientation) {
  return orientation === "landscape" ? [...papers[size]].reverse() : papers[size];
}
async function snapshot(page) {
  return page.evaluate(() => JSON.parse(JSON.stringify(window._paperussSurfaceBridges.getCurrentNote())));
}
async function configure(page, size, orientation, margin) {
  await page.evaluate(({ size, orientation, margin }) => {
    document.querySelector(`[data-paper-size-opt="${size}"]`).click();
    document.querySelector(`[data-orient-opt="${orientation}"]`).click();
    document.querySelector(`[data-margin-opt="${margin}"]`).click();
  }, { size, orientation, margin });
  await page.waitForTimeout(300); // allow Print-view page-size transitions to settle
}
async function download(page, buttonId) {
  const pending = page.waitForEvent("download", { timeout: 15000 });
  await page.evaluate(id => document.getElementById(id).click(), buttonId);
  const file = await pending;
  return { name: file.suggestedFilename(), bytes: fs.readFileSync(await file.path()) };
}
async function docxParts(page, bytes) {
  return page.evaluate(async data => {
    const J = window.JSZip, zip = typeof J.loadAsync === "function" ? await J.loadAsync(new Uint8Array(data)) : new J(new Uint8Array(data));
    const read = async path => {
      const part = zip.file(path);
      if (!part) return "";
      return typeof part.async === "function" ? await part.async("string") : part.asText();
    };
    const xml = await read("word/document.xml"), doc = new DOMParser().parseFromString(xml, "application/xml");
    const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const size = doc.getElementsByTagNameNS(ns, "pgSz")[0], mar = doc.getElementsByTagNameNS(ns, "pgMar")[0];
    const attr = (node, name) => node?.getAttributeNS(ns, name) ?? null;
    return {
      size: { w: Number(attr(size, "w")), h: Number(attr(size, "h")), orientation: attr(size, "orient") },
      margins: Object.fromEntries(["top", "right", "bottom", "left", "header", "footer", "gutter"].map(key => [key, Number(attr(mar, key))])),
      mhtml: await read("word/afchunk.mht"), comments: await read("word/comments.xml"),
      manifest: await read("customXml/paperuss-veins.xml"),
    };
  }, Array.from(bytes));
}
function verifyDocx(parts, size, orientation, margin) {
  const [w, h] = dimensions(size, orientation);
  assert.deepEqual(parts.size, { w: Math.round(w * TWIPS_PER_MM), h: Math.round(h * TWIPS_PER_MM), orientation });
  for (const [edge, mm] of Object.entries(margins[margin])) {
    assert.equal(parts.margins[edge], Math.round(mm * TWIPS_PER_MM), `DOCX ${size}/${orientation}/${margin} ${edge}`);
  }
  assert.equal(parts.margins.header, 720); // existing library defaults remain intact
  assert.equal(parts.margins.footer, 720);
  assert.equal(parts.margins.gutter, 0);
  const html = parts.mhtml.replace(/=\r?\n/g, "").replace(/=3D/g, "=");
  assert.doesNotMatch(html, /@page\s*\{/, "DOCX margins belong to the section, not a second HTML page rule");
  assert.match(html, /body\s*\{\s*margin:\s*0;\s*padding:\s*0;\s*width:\s*auto;\s*max-width:\s*none;/);
  const firstBodyRule = html.match(/body\s*\{[^}]*\}/)?.[0] || "";
  assert.match(firstBodyRule, /padding:\s*0;/);
  assert.match(firstBodyRule, /max-width:\s*none;/);
  assert.doesNotMatch(firstBodyRule, /32px 24px/);
  assert.match(html, /LEFT_EDGE_MARKER/);
  assert.doesNotMatch(html, /id="(?:paperussUniversalPalette|zenRadialDialBackdrop)"/);
  return html.slice(html.indexOf("<!DOCTYPE html>"), html.indexOf("</html>") + 7);
}
async function captureGeometry(page) {
  // The app builds the sheet before invoking window.print. Emulating print
  // media lets us measure the actual four edges without launching a dialog.
  await page.emulateMedia({ media: "print" });
  const geometry = await page.evaluate(() => {
    const previous = window.print;
    window.print = () => {
      const sheet = document.querySelector("body > #printSheet");
      window.__marginGeometry = Array.from(sheet.querySelectorAll(".print-page-card"), card => {
        const rect = card.getBoundingClientRect(), slot = card.querySelector(".page-content-slot");
        const body = slot.getBoundingClientRect(), header = card.querySelector(".pf-header")?.getBoundingClientRect();
        const footer = card.querySelector(".pf-footer")?.getBoundingClientRect();
        return { width: rect.width, height: rect.height,
          top: body.top - rect.top, right: rect.right - body.right,
          bottom: rect.bottom - body.bottom, left: body.left - rect.left,
          bodyBottom: body.bottom - rect.top, bodyWidth: body.width, bodyHeight: body.height,
          padding: getComputedStyle(slot).padding,
          headerBottom: header ? header.bottom - rect.top : null,
          footerTop: footer ? footer.top - rect.top : null };
      });
      window.dispatchEvent(new Event("afterprint"));
    };
    try { document.getElementById("printBtn").click(); return window.__marginGeometry; }
    finally { window.print = previous; }
  });
  await page.emulateMedia({ media: null });
  return geometry;
}
async function readPdf(pdfjs, bytes) {
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true }).promise;
  try {
    const pages = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), content = await page.getTextContent();
      pages.push({ view: page.view, items: content.items.filter(item => item.str).map(item => ({
        text: item.str, x: item.transform[4], y: item.transform[5], width: item.width,
      })) });
    }
    return pages;
  } finally { await pdf.destroy(); }
}
function item(page, text) {
  const match = page.items.find(entry => entry.text.includes(text));
  assert.ok(match, `PDF page must contain ${text}: ${page.items.map(entry => entry.text).join(" ")}`);
  return match;
}
function verifyPdfGeometry(pages, size, orientation, margin, leftMarker = "LEFT_EDGE_MARKER", rightMarker = "RIGHT_EDGE_MARKER") {
  assert.equal(pages.length, 2, `${size}/${orientation}/${margin} must have exactly two pages`);
  const [w, h] = dimensions(size, orientation), expected = margins[margin];
  for (const page of pages) {
    near(page.view[2], w * PT_PER_MM, 1, `${size} PDF width`);
    near(page.view[3], h * PT_PER_MM, 1, `${size} PDF height`);
  }
  const left = item(pages[0], leftMarker), right = item(pages[0], rightMarker), next = item(pages[1], "SECOND_EDGE_MARKER");
  near(left.x, expected.left * PT_PER_MM, 0.8, `${margin} first-page left edge`);
  near(next.x, expected.left * PT_PER_MM, 0.8, `${margin} second-page left edge`);
  near(pages[0].view[2] - right.x - right.width, expected.right * PT_PER_MM, 1.6, `${margin} right edge`);
  return { firstTop: pages[0].view[3] - left.y, secondTop: pages[1].view[3] - next.y };
}

async function main() {
  const pdfjs = await import(pathToFileURL(require.resolve("pdfjs-dist/legacy/build/pdf.mjs")).href);
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true });
  const page = await context.newPage(), htmlPage = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussSurfaceBridges);
    const ids = await page.evaluate(async () => {
      const content = '<p style="margin:0">LEFT_EDGE_MARKER</p>' +
        '<p style="text-align:right;margin:0">RIGHT_EDGE_MARKER</p>' +
        '<div class="page-break" data-page-break="true" contenteditable="false"></div>' +
        '<p style="margin:0">SECOND_EDGE_MARKER</p>';
      const note = window.createNote({ title: "EDGE_TITLE", content });
      await window.selectNote(note.id);
      document.getElementById("layoutPrintBtn").click();
      return { noteId: note.id, firstLeafId: note.activeLeafId };
    });
    await page.locator("#pagesContainer .page-content-slot").first().waitFor({ state: "visible" });

    let baselineTopBias, htmlTitleBias, htmlContinuationBias;
    for (const [size, orientation, margin] of scenarios) {
      await configure(page, size, orientation, margin);
      const before = await snapshot(page), leaf = before.leaves.find(entry => entry.id === before.activeLeafId);
      assert.equal(leaf.pageSettings.pageSize, size);
      assert.equal(leaf.pageSettings.pageOrientation, orientation);
      assert.equal(leaf.pageSettings.pageMargins, margin);
      const preview = await page.evaluate(() => {
        const card = document.querySelector("#pagesContainer .print-page-card"), slot = card.querySelector(".page-content-slot");
        const c = card.getBoundingClientRect(), b = slot.getBoundingClientRect();
        return { top: b.top - c.top, right: c.right - b.right,
          bottom: c.bottom - b.bottom, left: b.left - c.left,
          width: b.width, height: b.height };
      });
      const geometry = await captureGeometry(page), [w, h] = dimensions(size, orientation);
      assert.equal(geometry.length, 2);
      for (const card of geometry) {
        near(card.width, w * PX_PER_MM, 0.1, `${size} print-card width`);
        near(card.height, h * PX_PER_MM, 0.1, `${size} print-card height`);
        for (const [edge, mm] of Object.entries(margins[margin])) {
          near(card[edge], mm * PX_PER_MM, 0.1, `${size}/${orientation}/${margin} ${edge} print edge`);
          near(preview[edge], card[edge], 0.1, `${size}/${orientation}/${margin} ${edge} preview/print parity`);
        }
        near(preview.width, card.bodyWidth, 0.1, "preview and print must wrap at the same width");
        near(preview.height, card.bodyHeight, 0.1, "preview and print must use the same body height");
        assert.equal(card.padding, "0px", "composed cards must not add padding on top of margins");
      }
      const pdfPages = await readPdf(pdfjs, await page.pdf({ printBackground: true, preferCSSPageSize: true }));
      const tops = verifyPdfGeometry(pdfPages, size, orientation, margin);
      const topBias = tops.firstTop - margins[margin].top * PT_PER_MM;
      assert.ok(topBias > 5 && topBias < 25, "text baseline must be just inside the selected top margin");
      baselineTopBias ??= topBias;
      near(topBias, baselineTopBias, 1, `${margin} first-page top margin`);
      near(tops.secondTop, tops.firstTop, 0.5, `${margin} second-page top margin`);

      const word = await download(page, "docExportBtn");
      assert.match(word.name, /\.docx$/);
      const wordHtml = verifyDocx(await docxParts(page, word.bytes), size, orientation, margin);
      await htmlPage.setContent(wordHtml);
      assert.equal(await htmlPage.evaluate(() => getComputedStyle(document.body).padding), "0px", "Word HTML must not add screen padding");

      const exported = await download(page, "docExportHtmlBtn");
      assert.match(exported.name, /\.html$/);
      const html = exported.bytes.toString("utf8");
      assert.doesNotMatch(html, /id="(?:paperussUniversalPalette|zenRadialDialBackdrop)"/);
      await htmlPage.setContent(html);
      assert.equal(await htmlPage.evaluate(() => getComputedStyle(document.body).padding), "32px 24px", "HTML retains its readable screen layout");
      const htmlPdf = await readPdf(pdfjs, await htmlPage.pdf({ printBackground: true, preferCSSPageSize: true }));
      const htmlTops = verifyPdfGeometry(htmlPdf, size, orientation, margin, "EDGE_TITLE");
      const titleBias = htmlTops.firstTop - margins[margin].top * PT_PER_MM;
      const continuationBias = htmlTops.secondTop - margins[margin].top * PT_PER_MM;
      assert.ok(titleBias > 10 && titleBias < 35, "HTML title starts inside its selected top margin");
      assert.ok(continuationBias > 5 && continuationBias < 25, "HTML continuation starts inside its selected top margin");
      htmlTitleBias ??= titleBias;
      htmlContinuationBias ??= continuationBias;
      near(titleBias, htmlTitleBias, 1, "HTML first-page top margin");
      near(continuationBias, htmlContinuationBias, 1, "HTML second-page top margin");
      assert.deepEqual(await snapshot(page), before, `${size}/${orientation}/${margin} output must preserve the source Note`);
    }
    console.log(`PASS: ${scenarios.length} combinations preserve all four Print/PDF, HTML and DOCX margins and paper sizes`);

    for (const zoom of [50, 150, 200]) {
      await page.evaluate(value => document.querySelector(`.scale-opt[data-scale="${value}"]`).click(), zoom);
      await page.waitForTimeout(250);
      const beforeZoomPrint = await snapshot(page);
      const zoomPages = await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true }));
      verifyPdfGeometry(zoomPages, "folio", "landscape", "thesis");
      assert.deepEqual(await snapshot(page), beforeZoomPrint);
    }
    await page.evaluate(() => document.querySelector('.scale-opt[data-scale="100"]').click());
    await page.waitForTimeout(250);
    console.log("PASS: document zoom does not change the physical page size or margins");

    // The bundled library remains usable by other callers without new options.
    const defaults = await page.evaluate(async () => {
      const blob = window.htmlDocx.asBlob("<html><body>Defaults</body></html>", { orientation: "landscape", width: NaN, height: -1 });
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    });
    const defaultParts = await docxParts(page, defaults);
    assert.deepEqual(defaultParts.size, { w: 15840, h: 12240, orientation: "landscape" });
    assert.deepEqual(defaultParts.margins, { top: 1440, right: 1440, bottom: 1440, left: 1440, header: 720, footer: 720, gutter: 0 });
    console.log("PASS: the DOCX library keeps its original Letter defaults when dimensions are omitted or invalid");

    // Export is from the active Leaf, including after another Leaf changed the
    // workspace defaults; output also works from the continuous Web view.
    const secondLeafId = await page.evaluate(noteId => window._createLeaf(noteId, "Other Leaf").id, ids.noteId);
    await configure(page, "letter", "portrait", "narrow");

    // Composer temporarily uses a different Leaf's layout. Keep its prepared
    // sheet for Chromium's real PDF pass, then verify the active settings return.
    await page.evaluate(({ noteId, firstLeafId, secondLeafId }) => {
      const previous = window.print;
      window.print = () => {};
      try {
        window._printComposedNote(noteId, { order: [firstLeafId, secondLeafId], selectedLeafIds: [firstLeafId],
          layoutLeafId: firstLeafId, includeToc: false, includeLeafTitles: false });
      } finally { window.print = previous; }
    }, { ...ids, secondLeafId });
    let composerBefore = await snapshot(page);
    verifyPdfGeometry(await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true })), "folio", "landscape", "thesis");
    assert.deepEqual(await snapshot(page), composerBefore, "printing a composed Note must not modify its Leaves");
    const activeWord = await docxParts(page, (await download(page, "docExportBtn")).bytes);
    assert.deepEqual(activeWord.size, { w: 12240, h: 15840, orientation: "portrait" });
    for (const edge of ["top", "right", "bottom", "left"]) assert.equal(activeWord.margins[edge], 720);
    const activePdf = await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true }));
    near(activePdf[0].view[2], 612, 1, "active Leaf Letter width after composition");
    near(activePdf[0].view[3], 792, 1, "active Leaf Letter height after composition");
    assert.deepEqual(await snapshot(page), composerBefore);
    console.log("PASS: composed PDF uses its layout Leaf and restores the active Leaf's page settings");

    await page.evaluate(({ noteId, leafId }) => window._selectLeaf(noteId, leafId), { noteId: ids.noteId, leafId: ids.firstLeafId });
    await page.evaluate(() => document.getElementById("layoutWebBtn").click());
    await page.waitForTimeout(300);
    let before = await snapshot(page);
    assert.equal(before.activeLeafId, ids.firstLeafId);
    assert.equal(before.leaves.find(leaf => leaf.id === secondLeafId).pageSettings.pageMargins, "narrow");
    const webWord = await download(page, "docExportBtn");
    verifyDocx(await docxParts(page, webWord.bytes), "folio", "landscape", "thesis");
    verifyPdfGeometry(await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true, printBackground: true })), "folio", "landscape", "thesis");
    assert.deepEqual(await snapshot(page), before);
    console.log("PASS: switching Leaves restores the selected geometry for Word and PDF from Web view");

    // The HTML-as-.doc fallback uses the same page CSS and no body padding.
    await page.evaluate(() => { window.__savedHtmlDocx = window.htmlDocx; window.htmlDocx = null; });
    let fallback;
    try { fallback = await download(page, "docExportBtn"); }
    finally { await page.evaluate(() => { window.htmlDocx = window.__savedHtmlDocx; delete window.__savedHtmlDocx; }); }
    assert.match(fallback.name, /\.doc$/);
    await htmlPage.setContent(fallback.bytes.toString("utf8"));
    assert.equal(await htmlPage.evaluate(() => getComputedStyle(document.body).padding), "0px");
    const fallbackPdf = await readPdf(pdfjs, await htmlPage.pdf({ preferCSSPageSize: true }));
    near(fallbackPdf[0].view[2], 13 * 72, 1, "fallback .doc landscape Folio width");
    near(fallbackPdf[0].view[3], 8.5 * 72, 1, "fallback .doc landscape Folio height");
    near(item(fallbackPdf[0], "EDGE_TITLE").x, 38.1 * PT_PER_MM, 0.8, "fallback .doc left margin");
    assert.deepEqual(await snapshot(page), before);
    console.log("PASS: Word's HTML fallback carries the chosen page geometry without double padding");

    // Veins decorates the DOCX after creation; its package rewriting must not
    // discard the selected page size and asymmetric margins.
    const added = await page.evaluate(({ noteId, leafId }) => window._paperussVeinsInterop.importThreads(noteId, leafId,
      [{ id: "margin-thread", body: "Margin comment", authorName: "Reviewer", anchor: { kind: "leaf", leafId } }]),
      { noteId: ids.noteId, leafId: ids.firstLeafId });
    assert.equal(added, 1);
    before = await snapshot(page);
    const decorated = await docxParts(page, (await download(page, "docExportBtn")).bytes);
    verifyDocx(decorated, "folio", "landscape", "thesis");
    assert.match(decorated.comments, /Margin comment/);
    assert.match(decorated.manifest, /paperuss-veins-typed-anchors-v1/);
    assert.deepEqual(await snapshot(page), before);
    console.log("PASS: DOCX comment decoration preserves the selected section geometry");

    // Tall header/footer furniture expands only the top/bottom body clearance.
    await page.evaluate(() => document.getElementById("layoutPrintBtn").click());
    await configure(page, "a4", "portrait", "narrow");
    await page.evaluate(() => {
      const note = window._paperussSurfaceBridges.getCurrentNote(), contract = window._paperussV37PrintContract;
      const pf = contract.ensurePageFurniture(note);
      const row = marker => contract.defaultFurnitureRow([contract.defaultFurnitureBlock("text", {
        html: `<p>${marker} one</p><p>${marker} two</p><p>${marker} three</p>`
      })]);
      Object.assign(pf, { headerDistanceMm: 20, footerDistanceMm: 20, gapMm: 10 });
      pf.header.enabled = true; pf.header.rows = [row("HEADER_MARGIN")];
      pf.footer.enabled = true; pf.footer.rows = [row("FOOTER_MARGIN")];
      window._paperussV31Test.renderDiscretePageContainers();
    });
    await page.waitForTimeout(300);
    before = await snapshot(page);
    const furniture = await captureGeometry(page);
    assert.equal(furniture.length, 2);
    for (const card of furniture) {
      near(card.left, 12.7 * PX_PER_MM, 0.1, "furniture left edge");
      near(card.right, 12.7 * PX_PER_MM, 0.1, "furniture right edge");
      assert.ok(card.top > 12.7 * PX_PER_MM && card.bottom > 12.7 * PX_PER_MM, "body must expand beyond narrow margins for furniture");
      assert.ok(card.top - card.headerBottom >= 10 * PX_PER_MM, "header must not overlap the body");
      assert.ok(card.footerTop - card.bodyBottom >= 10 * PX_PER_MM, "footer must not overlap the body");
    }
    const furniturePdf = await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true }));
    assert.equal(furniturePdf.length, 2);
    for (let i = 0; i < furniturePdf.length; i++) {
      const pg = furniturePdf[i], head = item(pg, "HEADER_MARGIN three"), foot = item(pg, "FOOTER_MARGIN one");
      const body = item(pg, i === 0 ? "LEFT_EDGE_MARKER" : "SECOND_EDGE_MARKER");
      assert.ok(head.y > body.y && body.y > foot.y, "PDF body stays between the repeated header and footer");
    }
    assert.deepEqual(await snapshot(page), before);
    console.log("PASS: header/footer clearance and repeated PDF furniture remain separate from the body margins");

    // Geometry-affecting typography in the physical sheet must match what the
    // composer measured, including explicit formatting and image dimensions.
    await page.evaluate(async () => {
      const pixel = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6Z9kAAAAASUVORK5CYII=";
      const note = window.createNote({ title: "Style parity", content:
        '<h1>PARITY_HEADING</h1><h2 style="font-size:13px;margin:0">CUSTOM_HEADING</h2>' +
        '<p>DEFAULT_PARAGRAPH</p><p class="tight-p" style="margin:2px 0 3px;line-height:1.2">TIGHT_PARAGRAPH</p>' +
        '<table style="width:80%;table-layout:auto"><tr><th>PARITY_HEADER</th><td style="padding:2px 4px;text-align:right;overflow-wrap:normal;word-break:normal">PARITY_CELL</td></tr></table>' +
        '<blockquote>PARITY_QUOTE</blockquote><pre>PARITY_CODE</pre>' +
        `<figure class="img-figure"><img data-media-id="parity" data-img-size="small" data-img-wrap="break-text" style="width:96px;margin:6px 0" src="${pixel}"><figcaption class="img-caption">PARITY_CAPTION</figcaption></figure>` +
        `<img data-media-id="percent" data-img-size="small" data-img-wrap="break-text" style="width:35%" src="${pixel}">` });
      await window.selectNote(note.id);
      document.getElementById("layoutPrintBtn").click();
      window.__collectPrintStyles = root => {
        const samples = { heading: "h1", customHeading: "h2", paragraph: "p", tightParagraph: "p.tight-p",
          table: "table", cell: "td", quote: "blockquote", code: "pre", figure: "figure", image: "img",
          percentImage: 'img[data-media-id="percent"]', caption: "figcaption" };
        const props = ["fontFamily", "fontSize", "lineHeight", "marginTop", "marginBottom", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "display", "float", "textAlign", "whiteSpace", "overflowWrap", "wordBreak", "tableLayout"];
        return Object.fromEntries(Object.entries(samples).map(([name, selector]) => {
          const element = root.querySelector(selector);
          if (!element) throw new Error(`Missing style fixture: ${name}`);
          const style = getComputedStyle(element), values = Object.fromEntries(props.map(key => [key, style[key]]));
          if (name === "image" || name === "percentImage") { values.width = style.width; values.height = style.height; }
          if (name === "table") values.widthPercent = Math.round(100 * element.getBoundingClientRect().width / root.getBoundingClientRect().width);
          return [name, values];
        }));
      };
    });
    await page.waitForFunction(() => ['parity', 'percent'].every(id => document.querySelector(`#pagesContainer img[data-media-id="${id}"]`)?.complete));
    await page.waitForTimeout(250);
    before = await snapshot(page);
    const previewStyles = await page.evaluate(() => window.__collectPrintStyles(document.querySelector("#pagesContainer .page-content-slot")));
    await page.emulateMedia({ media: "print" });
    const physicalStyles = await page.evaluate(() => {
      const previous = window.print;
      window.print = () => {
        window.__physicalStyles = window.__collectPrintStyles(document.querySelector("body > #printSheet .page-content-slot"));
        window.dispatchEvent(new Event("afterprint"));
      };
      try { document.getElementById("printBtn").click(); return window.__physicalStyles; }
      finally { window.print = previous; }
    });
    await page.emulateMedia({ media: null });
    assert.deepEqual(physicalStyles, previewStyles, "print typography, table cells, code and images must match the preview");
    assert.equal(previewStyles.code.whiteSpace, "pre-wrap", "code must wrap consistently in preview and print");
    assert.equal(previewStyles.image.width, "96px", "an explicitly resized image must not be enlarged at print time");
    assert.ok(parseFloat(previewStyles.percentImage.width) > 100, "percentage image dimensions must be measured at page width");
    assert.equal(previewStyles.table.widthPercent, 80, "a resized table must not be expanded to the page width");
    assert.equal(previewStyles.table.tableLayout, "auto", "custom table layout must be retained");
    assert.equal(previewStyles.cell.textAlign, "right", "cell alignment must remain intact on paper");
    assert.deepEqual(await snapshot(page), before);
    console.log("PASS: print typography, tables, code, captions and resized images match the composed preview");

    // Dense content near page boundaries must not be clipped or duplicated,
    // particularly for inch-sized paper whose exact dimensions feed pagination.
    await page.evaluate(async () => {
      const rows = Array.from({ length: 140 }, (_, i) => {
        const number = String(i + 1).padStart(3, "0");
        const heading = i < 60 ? `<h2 style="font-size:13px;margin:0;line-height:1.25">DENSE_HEAD_${number}</h2>` : "";
        return `<p style="margin:0">DENSE_ROW_${number}</p>${heading}`;
      }).join("");
      const note = window.createNote({ title: "Dense pagination", content: rows });
      await window.selectNote(note.id);
      document.getElementById("layoutPrintBtn").click();
      window.addEventListener("beforeprint", () => {
        window.__densePreparedPages = document.querySelectorAll("body > #printSheet > .print-page-card").length;
      });
    });
    for (const [size, orientation, margin] of [["folio", "portrait", "narrow"], ["folio", "landscape", "thesis"],
      ["letter", "landscape", "wide"], ["legal", "portrait", "moderate"], ["a3", "landscape", "thesis"]]) {
      await configure(page, size, orientation, margin);
      before = await snapshot(page);
      const pages = await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true }));
      assert.ok(pages.length > 1);
      assert.equal(pages.length, await page.evaluate(() => window.__densePreparedPages), `${size} physical page count`);
      const text = pages.flatMap(pg => pg.items.map(entry => entry.text)).join(" ");
      for (let i = 1; i <= 140; i++) {
        const number = String(i).padStart(3, "0"), marker = `DENSE_ROW_${number}`;
        assert.equal(text.split(marker).length - 1, 1, `${size}/${orientation}: ${marker} must appear exactly once`);
        if (i <= 60) {
          const heading = `DENSE_HEAD_${number}`;
          assert.equal(text.split(heading).length - 1, 1, `${size}/${orientation}: ${heading} must appear exactly once`);
        }
      }
      assert.deepEqual(await snapshot(page), before);
    }
    console.log("PASS: dense content remains intact across page boundaries on inch and metric paper");

    // A wide default font must be used by the pagination probe as well as the
    // output. Otherwise text wraps into more lines only after reaching paper.
    const monoIds = await page.evaluate(async () => {
      const rows = Array.from({ length: 90 }, (_, i) => {
        const number = String(i + 1).padStart(3, "0");
        return `<p style="margin:0">MONO_ROW_${number} ${"i".repeat(78)} MONO_END_${number}</p>`;
      }).join("");
      const note = window.createNote({ title: "Custom font pagination", content: rows +
        '<table><tr><th>COMPOSER_HEADER</th><td>COMPOSER_CELL</td></tr></table>' +
        `<pre>COMPOSER_CODE ${"wrapped sample ".repeat(16)}</pre>` });
      const leaf = note.leaves.find(item => item.id === note.activeLeafId);
      leaf.defaultFontFamily = note.defaultFontFamily = '"Courier New",monospace';
      await window.selectNote(note.id);
      document.getElementById("layoutPrintBtn").click();
      return { noteId: note.id, monoLeafId: leaf.id };
    });
    await configure(page, "folio", "portrait", "thesis");
    before = await snapshot(page);
    const previewFont = await page.evaluate(() => getComputedStyle(document.querySelector("#pagesContainer .page-content-slot")).fontFamily);
    assert.match(previewFont, /Courier New/i, "Print View must use the selected default font");
    const monoPages = await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true }));
    const checkMonoRows = (pages, label) => {
      const text = pages.flatMap(pg => pg.items.map(entry => entry.text)).join(" ");
      for (let i = 1; i <= 90; i++) {
        const number = String(i).padStart(3, "0");
        for (const marker of [`MONO_ROW_${number}`, `MONO_END_${number}`]) {
          assert.equal(text.split(marker).length - 1, 1, `${label}: ${marker} must appear exactly once`);
        }
      }
    };
    assert.ok(monoPages.length > 1);
    checkMonoRows(monoPages, "custom font PDF");
    assert.deepEqual(await snapshot(page), before);
    await page.evaluate(() => document.getElementById("layoutWebBtn").click());
    await page.waitForTimeout(250);
    assert.match(await page.evaluate(() => getComputedStyle(document.getElementById("noteBody")).fontFamily), /Courier New/i,
      "Web View must use the same selected default font");
    before = await snapshot(page);
    checkMonoRows(await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true })), "custom font PDF from Web View");
    assert.deepEqual(await snapshot(page), before);

    // Note Composer may use a different Leaf for layout than the active Leaf.
    // Its measurement and printed page must use the layout Leaf's default font.
    const otherFontLeafId = await page.evaluate(noteId => window._createLeaf(noteId, "Other font").id, monoIds.noteId);
    await page.evaluate(({ noteId, monoLeafId }) => {
      window._openNoteComposer(noteId);
      document.querySelectorAll("[data-composer-check]").forEach(input => { input.checked = input.dataset.composerCheck === monoLeafId; });
      document.getElementById("noteComposerLayout").value = monoLeafId;
      document.getElementById("noteComposerToc").checked = false;
      document.getElementById("noteComposerTitles").checked = false;
      document.getElementById("noteComposerPreview").click();
    }, monoIds);
    await page.waitForSelector(".note-composer-preview-wrap .print-page-card");
    const composerPreview = await page.evaluate(() => {
      const card = document.querySelector(".note-composer-preview-wrap .print-page-card"), slot = card.querySelector(".page-content-slot");
      const rect = card.getBoundingClientRect(), body = slot.getBoundingClientRect(), scale = rect.width / (215.9 * 96 / 25.4);
      window.__composerContentStyles = root => {
        const table = root.querySelector("table"), cell = table.querySelector("td"), code = root.querySelector("pre");
        const t = getComputedStyle(table), c = getComputedStyle(cell), p = getComputedStyle(code);
        return { tableWidth: table.getBoundingClientRect().width / table.closest(".page-content-slot").getBoundingClientRect().width,
          tableLayout: t.tableLayout, tableFont: t.fontSize, cellPadding: parseFloat(c.paddingLeft), cellFont: c.fontSize,
          cellWrap: c.overflowWrap, codeFont: p.fontSize, codeWhiteSpace: p.whiteSpace, codeWrap: p.overflowWrap };
      };
      return { font: getComputedStyle(slot).fontFamily, left: (body.left - rect.left) / scale,
        right: (rect.right - body.right) / scale, top: (body.top - rect.top) / scale,
        bottom: (rect.bottom - body.bottom) / scale,
        contentStyles: window.__composerContentStyles(document.querySelector(".note-composer-preview-pages")) };
    });
    assert.match(composerPreview.font, /Courier New/i, "Composer preview must use the layout Leaf's font");
    for (const [edge, mm] of Object.entries(margins.thesis)) {
      near(composerPreview[edge], mm * PX_PER_MM, 0.3, `Composer preview ${edge} margin`);
    }
    await page.evaluate(() => document.getElementById("noteComposerPreviewClose").click());
    await page.evaluate(({ noteId, monoLeafId, otherFontLeafId }) => {
      const previous = window.print;
      window.print = () => { window.__composerFont = getComputedStyle(document.querySelector("body > #printSheet .page-content-slot")).fontFamily; };
      try {
        window._printComposedNote(noteId, { order: [monoLeafId, otherFontLeafId], selectedLeafIds: [monoLeafId],
          layoutLeafId: monoLeafId, includeToc: false, includeLeafTitles: false });
      } finally { window.print = previous; }
    }, { ...monoIds, otherFontLeafId });
    const composerFont = await page.evaluate(() => window.__composerFont);
    assert.match(composerFont, /Courier New/i, "Composer must use the layout Leaf's selected font");
    await page.emulateMedia({ media: "print" });
    const composerPhysicalStyles = await page.evaluate(() => window.__composerContentStyles(document.querySelector("body > #printSheet")));
    await page.emulateMedia({ media: null });
    for (const key of ["tableLayout", "tableFont", "cellFont", "cellWrap", "codeFont", "codeWhiteSpace", "codeWrap"]) {
      assert.equal(composerPreview.contentStyles[key], composerPhysicalStyles[key], `Composer ${key} preview/print parity`);
    }
    near(composerPreview.contentStyles.tableWidth, composerPhysicalStyles.tableWidth, 0.003, "Composer table width parity");
    near(composerPreview.contentStyles.cellPadding, composerPhysicalStyles.cellPadding, 0.1, "Composer table cell padding parity");
    before = await snapshot(page);
    const composedMonoPages = await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true }));
    checkMonoRows(composedMonoPages, "custom font composed PDF");
    assert.deepEqual(await snapshot(page), before);
    console.log("PASS: custom default fonts do not clip regular or composed PDF output");

    await page.evaluate(async () => {
      const blocks = Array.from({ length: 20 }, (_, i) => {
        const number = String(i + 1).padStart(3, "0");
        return `<pre>CODESTART_${number} ${"snippet ".repeat(35)} CODEEND_${number}</pre>`;
      }).join("");
      const note = window.createNote({ title: "Wrapped code", content: blocks });
      await window.selectNote(note.id);
      document.getElementById("layoutPrintBtn").click();
    });
    await configure(page, "folio", "portrait", "thesis");
    before = await snapshot(page);
    const codePages = await readPdf(pdfjs, await page.pdf({ preferCSSPageSize: true }));
    assert.ok(codePages.length > 1);
    const codeText = codePages.flatMap(pg => pg.items.map(entry => entry.text)).join(" ");
    assert.equal(codeText.split("snippet").length - 1, 700, "wrapped code must not be cut off at the right or bottom edge");
    for (let i = 1; i <= 20; i++) {
      const number = String(i).padStart(3, "0");
      assert.equal(codeText.split(`CODESTART_${number}`).length - 1, 1);
      assert.equal(codeText.split(`CODEEND_${number}`).length - 1, 1);
    }
    assert.deepEqual(await snapshot(page), before);
    console.log("PASS: wrapped preformatted content survives the physical page margins");

    // An imported inline page-break marker must stay legal inside its
    // paragraph and still split a browser print of the standalone HTML.
    await page.evaluate(async () => {
      const note = window.createNote({ title: "Inline break", content:
        '<p>INLINE_BEFORE<span data-page-break="1" class="docx-native-page-break"></span>INLINE_AFTER</p>' });
      await window.selectNote(note.id);
    });
    before = await snapshot(page);
    const inlineHtml = (await download(page, "docExportHtmlBtn")).bytes.toString("utf8");
    await htmlPage.setContent(inlineHtml);
    const inlinePdf = await readPdf(pdfjs, await htmlPage.pdf({ preferCSSPageSize: true }));
    assert.equal(inlinePdf.length, 2);
    item(inlinePdf[0], "INLINE_BEFORE");
    item(inlinePdf[1], "INLINE_AFTER");
    assert.deepEqual(await snapshot(page), before);
    console.log("PASS: inline and block page breaks in styled HTML print on the correct pages");
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
