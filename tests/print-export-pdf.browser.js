/*
 * Optional Chromium physical-PDF regression. Start a static server at the
 * repository root and install playwright-core, pdfjs-dist (4.x or 5.x), and
 * Chromium, then run for example:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/print-export-pdf.browser.js
 *
 * Unlike an intercepted window.print(), Chromium's PDF renderer exercises
 * @media print and actual physical page clipping. PDF.js reads the resulting
 * PDF in memory; no printer or network service is involved.
 */
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

const url = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;
const count = (text, fragment) => text.split(fragment).length - 1;

async function main() {
  const pdfjs = await import(pathToFileURL(require.resolve("pdfjs-dist/legacy/build/pdf.mjs")).href);
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussSurfaceBridges);
    const noteId = await page.evaluate(async () => {
      const words = "PrintText ".repeat(1300);
      const rows = Array.from({ length: 70 }, (_, index) =>
        `<tr><td>UniqueRow-${String(index + 1).padStart(2, "0")}</td><td>Data-${index + 1}</td></tr>`).join("");
      const note = window.createNote({ title: "Physical PDF fidelity", content:
        `<div><strong>START_PDF ${words} DIV_END</strong></div>` +
        `<p><strong>PARAGRAPH_START ${words} END_PDF</strong> <a href="https://example.com">LinkTail</a></p>` +
        `<table><thead><tr><th>Header</th><th>Value</th></tr></thead><tbody>${rows}</tbody></table>` +
        '<div class="page-break" data-page-break="true" contenteditable="false"></div><p>FINAL_MARKER</p>' });
      await window.selectNote(note.id);
      return note.id;
    });
    await page.waitForFunction(id => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return note?.id === id && note.__paperussLazy !== true;
    }, noteId);
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      window.__physicalPdfPages = 0;
      window.addEventListener("beforeprint", () => {
        window.__physicalPdfPages = document.querySelectorAll("body > #printSheet > .print-page-card").length;
      });
    });
    for (const orientation of ["portrait", "landscape"]) {
      if (orientation === "landscape") {
        await page.evaluate(() => {
          document.getElementById("layoutPrintBtn").click();
          document.querySelector('[data-orient-opt="landscape"]').click();
        });
        await page.waitForTimeout(1200);
      }
      const before = await page.evaluate(() => JSON.parse(JSON.stringify(window._paperussSurfaceBridges.getCurrentNote())));
      const bytes = await page.pdf({ printBackground: true, preferCSSPageSize: true });
      const after = await page.evaluate(() => JSON.parse(JSON.stringify(window._paperussSurfaceBridges.getCurrentNote())));
      assert.deepEqual(after, before, `${orientation} PDF generation must not mutate the source Note`);
      const preparedPages = await page.evaluate(() => window.__physicalPdfPages);
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: true }).promise;
      try {
        assert.ok(preparedPages > 2, "fixture must span several physical pages");
        assert.equal(pdf.numPages, preparedPages, "physical page count must match the prepared print cards");
        let text = "";
        for (let index = 1; index <= pdf.numPages; index++) {
          const pdfPage = await pdf.getPage(index);
          const [, , width, height] = pdfPage.view;
          assert.ok(Math.abs(Math.min(width, height) - 595) < 3 && Math.abs(Math.max(width, height) - 842) < 3, "PDF sheets must be A4");
          assert.equal(width > height, orientation === "landscape", "PDF must use the selected orientation");
          const content = await pdfPage.getTextContent();
          text += content.items.map(item => item.str || "").join(" ") + "\n";
        }
        for (const marker of ["START_PDF", "DIV_END", "PARAGRAPH_START", "END_PDF", "LinkTail", "FINAL_MARKER"]) {
          assert.equal(count(text, marker), 1, `${marker} must appear once in the ${orientation} PDF`);
        }
        assert.equal(count(text, "PrintText"), 2600, "long formatted text must not be clipped or duplicated");
        for (let index = 1; index <= 70; index++) {
          const row = `UniqueRow-${String(index).padStart(2, "0")}`;
          assert.equal(count(text, row), 1, `${row} must appear once in the ${orientation} PDF`);
        }
      } finally {
        await pdf.destroy();
      }
      console.log(`PASS: ${preparedPages} ${orientation} PDF pages retain all text and rows without mutating the source Note`);
    }
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
