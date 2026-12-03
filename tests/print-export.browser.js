/*
 * Optional Chromium regression test for Print / Export. Start a static server
 * at the repository root and install playwright-core and Chromium, for example:
 *   PAPERUSS_E2E_URL=http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html \
 *   PAPERUSS_CHROMIUM_EXECUTABLE=/path/to/chromium node tests/print-export.browser.js
 *
 * Print is intercepted after the app prepares its actual print surface; export
 * downloads are read back. No network provider or real printer is used.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright-core");

const url = process.env.PAPERUSS_E2E_URL || "http://127.0.0.1:8000/PapeRuss-v60.1.0-tablet-edition.html";
const executablePath = process.env.PAPERUSS_CHROMIUM_EXECUTABLE || undefined;

async function currentNote(page) {
  return page.evaluate(() => JSON.parse(JSON.stringify(window._paperussSurfaceBridges.getCurrentNote())));
}

async function download(page, buttonId, edit) {
  const pending = page.waitForEvent("download", { timeout: 15000 });
  await page.evaluate(({ buttonId, edit }) => {
    if (edit) {
      const target = edit === "list"
        ? Array.from(document.querySelectorAll("#pagesContainer .page-content-slot ol")).at(-1)?.querySelector("li")
        : Array.from(document.querySelectorAll("#pagesContainer .page-content-slot table")).at(-1)?.querySelector("tbody tr td");
      if (!target) throw new Error(`Could not find ${edit} continuation`);
      target.append(` ${edit.toUpperCase()}_EDIT`);
      target.closest(".page-content-slot").dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
    }
    document.getElementById(buttonId).click();
  }, { buttonId, edit });
  const file = await pending;
  return { name: file.suggestedFilename(), bytes: fs.readFileSync(await file.path()) };
}

async function main() {
  const browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem("paperuss.ai.settings.v1", JSON.stringify({ provider: "demo" })));

  try {
    await page.goto(url, { waitUntil: "load" });
    await page.waitForFunction(() => window._paperussBootRecovery?.status?.().finished && window._paperussSurfaceBridges);
    await page.waitForTimeout(1200);
    const noteId = await page.evaluate(async () => {
      const words = "bold words with café and 🦋 ".repeat(800);
      const image = '<img alt="inline marker" width="12" height="12" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6Z9kAAAAASUVORK5CYII=">';
      const items = Array.from({ length: 75 }, (_, i) => `<li>Numbered item ${i + 1}</li>`).join("");
      const rows = Array.from({ length: 70 }, (_, i) => `<tr><td>Table row ${i + 1}</td><td>Cell ${i + 1}</td></tr>`).join("");
      const content = `<p><strong><span style="color: rgb(10, 20, 30)"><a href="https://example.com/reference">Bold lead ${words}${image}${words}Bold tail</a></span></strong> <em>Italic tail</em> <a href="https://example.com/reference">Reference link</a><br><u>Underline tail</u></p>` +
        `<ol start="7">${items}</ol><table><thead><tr><th>Row heading</th><th>Value heading</th></tr></thead><tbody>${rows}</tbody></table>` +
        '<div class="page-break" data-page-break="true" contenteditable="false"></div><p>Manual-break tail.</p>';
      const note = window.createNote({ title: "Print export fidelity", content });
      await window.selectNote(note.id);
      return note.id;
    });
    await page.waitForFunction(id => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return note?.id === id && note.__paperussLazy !== true;
    }, noteId);
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      window.__paperussPrintCaptures = [];
      window.print = () => {
        window.dispatchEvent(new Event("beforeprint"));
        const sheet = document.querySelector("body > #printSheet");
        const slots = Array.from(sheet?.querySelectorAll(".page-content-slot") || []);
        window.__paperussPrintCaptures.push({
          pages: slots.length,
          html: sheet?.innerHTML || "",
          text: slots.map(slot => slot.textContent).join(""),
          bold: slots.flatMap(slot => Array.from(slot.querySelectorAll("strong"), node => node.textContent)).join(""),
          linkedText: slots.flatMap(slot => Array.from(slot.querySelectorAll('a[href="https://example.com/reference"]'), node => node.textContent)).join(""),
          hasItalic: !!sheet?.querySelector("em"),
          hasUnderline: !!sheet?.querySelector("u"),
          hasLink: !!sheet?.querySelector('a[href="https://example.com/reference"]'),
          hasBreak: !!sheet?.querySelector(".page-content-slot br"),
          images: sheet?.querySelectorAll('img[alt="inline marker"]').length || 0,
          items: sheet?.querySelectorAll(".page-content-slot ol > li").length || 0,
          rows: sheet?.querySelectorAll(".page-content-slot tbody > tr").length || 0,
        });
        window.dispatchEvent(new Event("afterprint"));
      };
    });

    await page.evaluate(() => window._paperussAI.open());
    const beforePrint = await currentNote(page);
    const drawerBefore = await page.evaluate(() => ({ open: window._paperussAI.state.open, visible: document.getElementById("paperussAiDrawer").classList.contains("open") }));
    await page.evaluate(() => document.getElementById("printBtn").click());
    const output = await page.evaluate(() => window.__paperussPrintCaptures.at(-1));
    const expectedInline = await page.evaluate(html => {
      const root = new DOMParser().parseFromString(html, "text/html").body;
      return { bold: root.querySelector("strong").textContent,
        linkedText: Array.from(root.querySelectorAll('a[href="https://example.com/reference"]'), node => node.textContent).join("") };
    }, beforePrint.documentModel.bodyHtml);
    const drawerAfter = await page.evaluate(() => ({ open: window._paperussAI.state.open, visible: document.getElementById("paperussAiDrawer").classList.contains("open") }));
    assert.ok(output.pages > 2, "fixture must span multiple printed pages");
    assert.match(output.bold, /Bold lead/);
    assert.match(output.bold, /Bold tail/);
    assert.equal(output.hasItalic, true);
    assert.equal(output.hasUnderline, true);
    assert.equal(output.hasLink, true);
    assert.equal(output.hasBreak, true);
    assert.equal(output.images, 1, "inline objects must not be lost or duplicated at page boundaries");
    assert.equal(output.items, 75);
    assert.equal(output.rows, 70);
    assert.equal(output.bold, expectedInline.bold, "every continuation must retain bold formatting and exact text");
    assert.equal(output.linkedText, expectedInline.linkedText, "every continuation must retain the link and exact text");
    assert.match(output.text, /Manual-break tail/);
    assert.doesNotMatch(output.html, /data-paperuss-projection-(?:group|part|kind)/);
    assert.deepEqual(await currentNote(page), beforePrint, "printing must not modify the source Note");
    assert.deepEqual(drawerAfter, drawerBefore, "printing must not change the live AI drawer");
    console.log("PASS: rich multi-page output preserves formatting and leaves the live Note and drawer unchanged");

    await page.evaluate(() => window._paperussAI.close());
    await page.evaluate(() => document.getElementById("layoutPrintBtn").click());
    await page.locator("#pagesContainer .page-content-slot").first().waitFor({ state: "visible" });
    await page.waitForTimeout(1200);
    assert.ok(await page.locator("#pagesContainer .page-content-slot ol").count() > 1, "fixture must split the ordered list");
    assert.ok(await page.locator("#pagesContainer .page-content-slot table").count() > 1, "fixture must split the table");
    const printViewBefore = await currentNote(page);
    await page.evaluate(() => document.getElementById("printBtn").click());
    assert.deepEqual(await currentNote(page), printViewBefore, "printing an untouched Print projection must not modify the Note");
    await page.evaluate(() => document.getElementById("layoutWebBtn").click());
    assert.deepEqual((await currentNote(page)).documentModel, printViewBefore.documentModel, "switching views must not save pagination fragments");
    await page.evaluate(() => document.getElementById("layoutPrintBtn").click());
    await page.locator("#pagesContainer .page-content-slot").first().waitFor({ state: "visible" });
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      const bold = Array.from(document.querySelectorAll("#pagesContainer .page-content-slot strong")).find(el => el.textContent.includes("Bold lead"));
      if (!bold) throw new Error("The Print projection lost bold formatting");
      bold.append(" LIVE_EDIT");
      bold.closest(".page-content-slot").dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
      document.getElementById("printBtn").click();
    });
    const afterEditAndPrint = await currentNote(page);
    const persistedShape = await page.evaluate(() => {
      const html = window._paperussSurfaceBridges.getCurrentNote().documentModel.bodyHtml;
      const root = new DOMParser().parseFromString(html, "text/html").body;
      return { paragraphs: root.querySelectorAll(":scope > p").length, lists: root.querySelectorAll(":scope > ol").length,
        items: root.querySelectorAll(":scope > ol > li").length, tables: root.querySelectorAll("table").length,
        rows: root.querySelectorAll("table > tbody > tr").length, breaks: root.querySelectorAll("[data-page-break]").length,
        images: root.querySelectorAll('img[alt="inline marker"]').length,
        linkedText: Array.from(root.querySelectorAll('a[href="https://example.com/reference"]'), node => node.textContent).join(""),
        text: root.textContent, html };
    });
    assert.equal(persistedShape.paragraphs, 2, "pagination must not create extra stored paragraphs");
    assert.equal(persistedShape.lists, 1, "pagination must not split the saved list");
    assert.equal(persistedShape.items, 75);
    assert.equal(persistedShape.tables, 1, "pagination must not split the saved table");
    assert.equal(persistedShape.rows, 70);
    assert.equal(persistedShape.breaks, 1);
    assert.equal(persistedShape.images, 1);
    assert.equal(persistedShape.linkedText, expectedInline.linkedText, "editing one continuation must preserve all the other linked text");
    assert.match(persistedShape.text, /LIVE_EDIT/);
    assert.match(persistedShape.html, /<strong>/);
    assert.match(persistedShape.html, /<em>Italic tail<\/em>/);
    assert.match(persistedShape.html, /href="https:\/\/example\.com\/reference"/);
    assert.doesNotMatch(persistedShape.html, /data-paperuss-projection-/);
    assert.notEqual(afterEditAndPrint.documentModel.bodyHtml, beforePrint.documentModel.bodyHtml);
    console.log("PASS: a Print-view edit is saved without persisting pagination fragments");

    const html = await download(page, "docExportHtmlBtn", "list");
    assert.match(html.name, /\.html$/);
    assert.match(html.bytes.toString("utf8"), /LIST_EDIT/, "HTML must include an edit made immediately before export");
    let shape = await page.evaluate(() => {
      const root = new DOMParser().parseFromString(window._paperussSurfaceBridges.getCurrentNote().documentModel.bodyHtml, "text/html").body;
      return { lists: root.querySelectorAll(":scope > ol").length, items: root.querySelectorAll(":scope > ol > li").length, text: root.textContent };
    });
    assert.equal(shape.lists, 1);
    assert.equal(shape.items, 75);
    assert.match(shape.text, /LIST_EDIT/);

    const markdown = await download(page, "docExportMdBtn", "table");
    assert.match(markdown.name, /\.md$/);
    assert.match(markdown.bytes.toString("utf8"), /TABLE_EDIT/, "Markdown must include the latest table edit");
    shape = await page.evaluate(() => {
      const root = new DOMParser().parseFromString(window._paperussSurfaceBridges.getCurrentNote().documentModel.bodyHtml, "text/html").body;
      return { tables: root.querySelectorAll("table").length, rows: root.querySelectorAll("table > tbody > tr").length, text: root.textContent };
    });
    assert.equal(shape.tables, 1);
    assert.equal(shape.rows, 70);
    assert.match(shape.text, /TABLE_EDIT/);

    const pendingHeaderExport = page.waitForEvent("download", { timeout: 15000 });
    await page.evaluate(() => {
      const header = Array.from(document.querySelectorAll("#pagesContainer .page-content-slot table")).at(-1)?.querySelector("thead th");
      if (!header) throw new Error("Could not find a repeated table header");
      header.append(" HEADER_EDIT");
      header.closest(".page-content-slot").dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
      document.getElementById("docExportHtmlBtn").click();
    });
    const headerExport = await pendingHeaderExport;
    assert.match(fs.readFileSync(await headerExport.path(), "utf8"), /HEADER_EDIT/, "edits to a repeated header must reach export");
    const headerShape = await page.evaluate(() => {
      const html = window._paperussSurfaceBridges.getCurrentNote().documentModel.bodyHtml;
      const root = new DOMParser().parseFromString(html, "text/html").body;
      return { tables: root.querySelectorAll("table").length, rows: root.querySelectorAll("tbody > tr").length,
        headers: Array.from(root.querySelectorAll("thead th"), node => node.textContent), html };
    });
    assert.equal(headerShape.tables, 1, "editing a repeated header must not split the saved table");
    assert.equal(headerShape.rows, 70);
    assert.deepEqual(headerShape.headers, ["Row heading HEADER_EDIT", "Value heading"]);
    assert.doesNotMatch(headerShape.html, /data-paperuss-projection-/);
    await page.waitForTimeout(900);
    const stable = await currentNote(page);
    for (const [id, extension] of [["docExportHtmlBtn", /\.html$/], ["docExportMdBtn", /\.md$/], ["docExportTxtBtn", /\.txt$/], ["docExportBtn", /\.docx?$/]]) {
      const file = await download(page, id);
      assert.match(file.name, extension);
      assert.ok(file.bytes.length > 0);
      const exported = /\.docx$/i.test(file.name) ? await page.evaluate(async bytes => {
        const data = new Uint8Array(bytes);
        const zip = typeof window.JSZip.loadAsync === "function" ? await window.JSZip.loadAsync(data) : new window.JSZip(data);
        const chunk = zip.file("word/afchunk.mht");
        return typeof chunk.async === "function" ? await chunk.async("string") : chunk.asText();
      }, Array.from(file.bytes)) : file.bytes.toString("utf8");
      const text = exported.replace(/=\r?\n/g, ""); // Word's MHTML uses quoted-printable soft breaks.
      for (const marker of ["LIVE_EDIT", "LIST_EDIT", "TABLE_EDIT", "HEADER_EDIT"]) {
        assert.match(text, new RegExp(marker), `${id} must contain ${marker}`);
      }
      assert.doesNotMatch(text, /data-paperuss-projection-/);
      assert.deepEqual(await currentNote(page), stable, `${id} must not modify the source Note`);
    }
    console.log("PASS: HTML, Markdown, text and Word exports retain edits and preserve the source Note");

    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
        async write(items) { window.__copiedDocument = await (await items[0].getType("text/html")).text(); },
        async writeText(text) { window.__copiedDocument = text; },
      } });
      const bold = document.querySelector("#pagesContainer .page-content-slot strong");
      bold.append(" COPY_EDIT");
      bold.closest(".page-content-slot").dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
      document.getElementById("docCopyGoogleBtn").click();
    });
    await page.waitForFunction(() => typeof window.__copiedDocument === "string");
    assert.match(await page.evaluate(() => window.__copiedDocument), /COPY_EDIT/, "copy must include an immediate Print-view edit");

    await page.evaluate(id => {
      const bold = document.querySelector("#pagesContainer .page-content-slot strong");
      bold.append(" COMPOSE_EDIT");
      bold.closest(".page-content-slot").dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
      window._printComposedNote(id, { includeToc: false, includeLeafTitles: false });
    }, noteId);
    const composed = await page.evaluate(() => window.__paperussPrintCaptures.at(-1));
    assert.match(composed.text, /COMPOSE_EDIT/, "composed Note output must include pending Print-view edits");
    assert.doesNotMatch(composed.html, /data-paperuss-projection-/);

    const pendingBackup = page.waitForEvent("download", { timeout: 15000 });
    await page.evaluate(() => {
      const bold = document.querySelector("#pagesContainer .page-content-slot strong");
      bold.append(" BACKUP_EDIT");
      bold.closest(".page-content-slot").dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
      document.getElementById("exportBtn").click();
    });
    const backup = await pendingBackup;
    assert.match(backup.suggestedFilename(), /\.pruss$/);
    const backupPayload = JSON.parse(fs.readFileSync(await backup.path(), "utf8"));
    const backupNote = backupPayload.tree.notes.find(note => note.id === noteId);
    assert.match(backupNote.documentModel.bodyHtml, /BACKUP_EDIT/, "library backup must include pending Print-view edits");
    assert.doesNotMatch(backupNote.documentModel.bodyHtml, /data-paperuss-projection-/);
    console.log("PASS: copy, composed printing and library backup flush pending Print-view edits");

    // Hold startup hydration to make sure neither the button handlers nor the
    // native beforeprint fallback output or mutate an incomplete Note stub.
    await page.waitForFunction(async id => {
      try {
        const db = await window._paperussStorage.open();
        const rows = await new Promise((resolve, reject) => {
          const request = db.transaction("leaves", "readonly").objectStore("leaves").index("noteId").getAll(id);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        return rows.some(row => String(row.data?.documentModel?.bodyHtml || "").includes("BACKUP_EDIT"));
      } catch (_) { return false; }
    }, noteId, { timeout: 15000 });
    const savedBodyBeforeReload = (await currentNote(page)).documentModel.bodyHtml;
    await page.evaluate(() => sessionStorage.setItem("print-test-delay-hydration", "1"));
    await page.addInitScript(() => {
      if (sessionStorage.getItem("print-test-delay-hydration") !== "1") return;
      sessionStorage.removeItem("print-test-delay-hydration");
      localStorage.removeItem("paperuss:refresh-recovery:v1");
      let storage;
      const gate = new Promise(resolve => { window.__printTestResumeHydration = resolve; });
      Object.defineProperty(window, "_paperussStorage", {
        configurable: true,
        get() { return storage; },
        set(api) {
          storage = api;
          const hydrate = api.hydrateNote;
          api.hydrateNote = (...args) => gate.then(() => hydrate(...args));
        },
      });
    });
    await page.reload({ waitUntil: "load" });
    await page.waitForFunction(id => {
      const note = window._paperussSurfaceBridges?.getCurrentNote?.();
      return note?.id === id && note.__paperussLazy === true && window.__printTestResumeHydration;
    }, noteId, { timeout: 15000 });
    const lazyResult = await page.evaluate(id => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      const before = JSON.stringify(note);
      const attempted = [];
      window.print = () => attempted.push("print");
      window.__originalAnchorClick = HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click = function () { if (this.download) attempted.push(this.download); };
      for (const button of ["printBtn", "docExportBtn", "docExportHtmlBtn", "docExportMdBtn", "docExportTxtBtn", "docCopyGoogleBtn"]) {
        document.getElementById(button).click();
      }
      window._printComposedNote(id);
      window.dispatchEvent(new Event("beforeprint"));
      return { attempted, unchanged: before === JSON.stringify(note), printing: document.body.classList.contains("paperuss-printing"),
        pages: document.querySelectorAll("body > #printSheet .print-page-card").length };
    }, noteId);
    assert.deepEqual(lazyResult.attempted, [], "incomplete Notes must not be printed or exported");
    assert.equal(lazyResult.unchanged, true);
    assert.equal(lazyResult.printing, false);
    assert.equal(lazyResult.pages, 0);
    await page.getByText("The workspace is still loading. Please try again when the Note opens.", { exact: true }).last().waitFor();
    await page.evaluate(() => {
      HTMLAnchorElement.prototype.click = window.__originalAnchorClick;
      window.__printTestResumeHydration();
    });
    await page.waitForFunction(id => {
      const note = window._paperussSurfaceBridges?.getCurrentNote?.();
      return note?.id === id && note.__paperussLazy !== true && window._paperussBootRecovery?.status?.().coreReady;
    }, noteId, { timeout: 15000 });
    const restoredBody = (await currentNote(page)).documentModel.bodyHtml;
    assert.match(restoredBody, /BACKUP_EDIT/, "hydration must restore the complete saved Note");
    assert.equal(restoredBody, savedBodyBeforeReload, "edited document structure must survive a reload without pagination artifacts");
    console.log("PASS: printing and document export wait for Note hydration");

    // Splitting a reversed list must count from the original total, not the
    // number of items on its first page, and must honor LI value overrides.
    const unicodeText = "漢字👩‍🔬e\u0301".repeat(650);
    const reversedId = await page.evaluate(async text => {
      const items = Array.from({ length: 75 }, (_, index) =>
        `<li${index === 40 ? ' value="60"' : ""}>Reversed item ${index + 1}</li>`).join("");
      const note = window.createNote({ title: "Reversed print list", content: `<p><strong>${text}</strong></p><ol reversed>${items}</ol>` });
      await window.selectNote(note.id);
      window.print = () => {
        window.dispatchEvent(new Event("beforeprint"));
        window.__unicodePrintChunks = Array.from(document.querySelectorAll("body > #printSheet .page-content-slot strong"), node => node.textContent);
        window.__unicodePrintStyles = Array.from(document.querySelectorAll("body > #printSheet .page-content-slot p"), node => node.style.lineHeight);
        window.__reversedPrintChunks = Array.from(document.querySelectorAll("body > #printSheet .page-content-slot ol[reversed]"), list => ({
          start: list.getAttribute("start"),
          items: Array.from(list.children, item => ({ text: item.textContent, value: item.getAttribute("value") })),
        }));
        window.dispatchEvent(new Event("afterprint"));
      };
      return note.id;
    }, unicodeText);
    await page.waitForFunction(id => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return note?.id === id && note.__paperussLazy !== true;
    }, reversedId);
    await page.waitForTimeout(1200);
    const beforeReversed = await currentNote(page);
    await page.evaluate(() => document.getElementById("printBtn").click());
    const unicodeChunks = await page.evaluate(() => window.__unicodePrintChunks);
    assert.ok(unicodeChunks.length > 1, "unbroken Unicode text must span pages");
    assert.equal(unicodeChunks.join(""), unicodeText, "unbroken Unicode text and formatting must survive pagination");
    const boundaries = new Set([0, ...Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(unicodeText),
      item => item.index + item.segment.length)]);
    let offset = 0;
    for (const chunk of unicodeChunks) {
      offset += chunk.length;
      assert.ok(boundaries.has(offset), "page boundaries must not split a grapheme");
    }
    const chunks = await page.evaluate(() => window.__reversedPrintChunks);
    assert.ok(chunks.length > 1, "reversed-list fixture must span pages");
    let expectedNumber = 75;
    const labels = [];
    for (const chunk of chunks) {
      assert.equal(Number(chunk.start), expectedNumber, "each reversed continuation must start at its original ordinal");
      for (const item of chunk.items) {
        if (item.value !== null) expectedNumber = Number(item.value);
        expectedNumber--;
        labels.push(item.text);
      }
    }
    assert.deepEqual(labels, Array.from({ length: 75 }, (_, index) => `Reversed item ${index + 1}`));
    assert.deepEqual(await currentNote(page), beforeReversed);
    console.log("PASS: unbroken Unicode and reversed list numbering survive page breaks");

    // A block-formatting command applied to a later continuation must not be
    // silently discarded when the projected pieces are serialized.
    await page.evaluate(() => document.getElementById("layoutPrintBtn").click());
    await page.locator("#pagesContainer .page-content-slot").first().waitFor({ state: "visible" });
    await page.waitForTimeout(1200);
    await page.evaluate(() => {
      const paragraphs = Array.from(document.querySelectorAll('#pagesContainer .page-content-slot p[data-paperuss-projection-kind="text"]'));
      const paragraph = paragraphs[1], text = paragraph?.querySelector("strong")?.firstChild;
      if (!text || text.nodeType !== Node.TEXT_NODE) throw new Error("Could not find a paragraph continuation to format");
      paragraph.closest(".page-content-slot").focus();
      const range = document.createRange();
      range.setStart(text, Math.min(5, text.length));
      range.collapse(true);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      window._paperussEditorPolishV35.rememberToolbarSelection();
      window._paperussEditorPolishV35.applyCommand("linespacing", "2");
    });
    const formatted = await page.evaluate(() => {
      const html = window._paperussSurfaceBridges.getCurrentNote().documentModel.bodyHtml;
      const root = new DOMParser().parseFromString(html, "text/html").body;
      return { text: Array.from(root.querySelectorAll("p strong"), node => node.textContent).join(""),
        styles: Array.from(root.querySelectorAll("p"), node => node.style.lineHeight),
        items: root.querySelectorAll("ol > li").length, html };
    });
    assert.equal(formatted.text, unicodeText);
    assert.ok(formatted.styles.includes("2"), "paragraph formatting on a continuation must be preserved");
    assert.equal(formatted.items, 75);
    assert.doesNotMatch(formatted.html, /data-paperuss-projection-/);
    const beforeFormattedPrint = await currentNote(page);
    await page.evaluate(() => document.getElementById("printBtn").click());
    assert.ok((await page.evaluate(() => window.__unicodePrintStyles)).includes("2"), "printed output must retain the edited paragraph style");
    assert.equal((await page.evaluate(() => window.__unicodePrintChunks)).join(""), unicodeText);
    assert.deepEqual(await currentNote(page), beforeFormattedPrint);
    console.log("PASS: paragraph-formatting edits on continuations are preserved in the source and print output");

    const singleRowId = await page.evaluate(async () => {
      const blocks = Array.from({ length: 80 }, (_, index) => `<p>Block-${String(index).padStart(2, "0")}</p>`).join("");
      const note = window.createNote({ title: "One tall table row", content:
        `<h2 data-test="long-heading"><strong>HEADING_START ${"HEADING_WORD ".repeat(400)}HEADING_END</strong></h2>` +
        `<div data-test="long-div"><strong>DIV_START ${"DIV_TEXT ".repeat(1000)}DIV_END</strong></div>` +
        `<table><thead><tr><th>First</th><th>Second</th></tr></thead><tbody><tr><td>${blocks}</td><td>123</td></tr></tbody></table>` });
      await window.selectNote(note.id);
      document.getElementById("layoutPrintBtn").click();
      window.print = () => {
        window.dispatchEvent(new Event("beforeprint"));
        const sheet = document.querySelector("body > #printSheet");
        window.__singleRowOutput = { html: sheet.innerHTML, text: sheet.textContent };
        window.dispatchEvent(new Event("afterprint"));
      };
      return note.id;
    });
    await page.waitForFunction(id => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return note?.id === id && note.__paperussLazy !== true;
    }, singleRowId);
    await page.locator("#pagesContainer .page-content-slot").first().waitFor({ state: "visible" });
    await page.waitForTimeout(1200);
    assert.ok(await page.locator("#pagesContainer .page-content-slot table").count() > 1, "single-row table fixture must split across pages");
    assert.ok(await page.locator('#pagesContainer .page-content-slot div[data-test="long-div"]').count() > 1, "inline DIV fixture must split across pages");
    assert.ok(await page.locator('#pagesContainer .page-content-slot h2[data-test="long-heading"]').count() > 1, "heading fixture must split across pages");
    await page.evaluate(() => {
      const heading = document.querySelectorAll('#pagesContainer .page-content-slot h2[data-test="long-heading"]')[1];
      if (!heading?.querySelector("strong")) throw new Error("Could not find the heading continuation");
      heading.querySelector("strong").append(" HEADING_EDIT");
      heading.closest(".page-content-slot").dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
      const div = document.querySelectorAll('#pagesContainer .page-content-slot div[data-test="long-div"]')[1];
      const bold = div?.querySelector("strong");
      if (!bold) throw new Error("Could not find the DIV continuation");
      bold.append(" DIV_EDIT");
      div.closest(".page-content-slot").dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
      const cell = Array.from(document.querySelectorAll("#pagesContainer .page-content-slot table")).at(-1)?.querySelector("tbody td");
      if (!cell) throw new Error("Could not find the tall-row continuation");
      cell.append(" SINGLE_ROW_EDIT");
      cell.closest(".page-content-slot").dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: "x" }));
      document.getElementById("printBtn").click();
    });
    const singleShape = await page.evaluate(() => {
      const html = window._paperussSurfaceBridges.getCurrentNote().documentModel.bodyHtml;
      const root = new DOMParser().parseFromString(html, "text/html").body;
      const cells = root.querySelectorAll("tbody > tr > td");
      return { tables: root.querySelectorAll("table").length, rows: root.querySelectorAll("tbody > tr").length,
        paragraphs: root.querySelectorAll("tbody td p").length, numericCell: cells[1]?.textContent,
        divs: root.querySelectorAll('div[data-test="long-div"]').length,
        headings: root.querySelectorAll('h2[data-test="long-heading"]').length, text: root.textContent, html };
    });
    assert.equal(singleShape.tables, 1);
    assert.equal(singleShape.rows, 1);
    assert.equal(singleShape.paragraphs, 80);
    assert.equal(singleShape.numericCell, "123", "numeric metadata from an empty continuation must not split a row");
    assert.equal(singleShape.divs, 1, "an edited DIV continuation must rejoin the source block");
    assert.equal(singleShape.headings, 1, "an edited heading continuation must rejoin the source block");
    assert.equal(singleShape.text.split("DIV_TEXT").length - 1, 1000);
    assert.equal(singleShape.text.split("HEADING_WORD").length - 1, 400);
    assert.match(singleShape.text, /DIV_EDIT/);
    assert.match(singleShape.text, /HEADING_EDIT/);
    assert.match(singleShape.text, /SINGLE_ROW_EDIT/);
    assert.doesNotMatch(singleShape.html, /data-paperuss-projection-/);
    const singleOutput = await page.evaluate(() => window.__singleRowOutput);
    for (let index = 0; index < 80; index++) {
      const label = `Block-${String(index).padStart(2, "0")}`;
      assert.equal(singleOutput.text.split(label).length - 1, 1, `${label} must occur exactly once in print output`);
    }
    assert.match(singleOutput.text, /SINGLE_ROW_EDIT/);
    assert.match(singleOutput.text, /DIV_START/);
    assert.match(singleOutput.text, /DIV_EDIT/);
    assert.match(singleOutput.text, /DIV_END/);
    assert.match(singleOutput.text, /HEADING_START/);
    assert.match(singleOutput.text, /HEADING_EDIT/);
    assert.match(singleOutput.text, /HEADING_END/);
    assert.equal(singleOutput.text.split("DIV_TEXT").length - 1, 1000);
    assert.equal(singleOutput.text.split("HEADING_WORD").length - 1, 400);
    const beforeSingleReprint = await currentNote(page);
    await page.evaluate(() => document.getElementById("printBtn").click());
    assert.deepEqual(await currentNote(page), beforeSingleReprint);
    console.log("PASS: edited heading, DIV and single-row table continuations reassemble without losing content");

    const composerId = await page.evaluate(async () => {
      const note = window.createNote({ title: "Composer mutation check", content: "<p><strong>COMPOSER_SOURCE</strong></p>" });
      await window.selectNote(note.id);
      document.getElementById("layoutWebBtn").click();
      window.print = () => {
        window.dispatchEvent(new Event("beforeprint"));
        window.__composerText = document.querySelector("body > #printSheet").textContent;
        window.dispatchEvent(new Event("afterprint"));
      };
      return note.id;
    });
    await page.waitForFunction(id => {
      const note = window._paperussSurfaceBridges.getCurrentNote();
      return note?.id === id && note.__paperussLazy !== true;
    }, composerId);
    await page.waitForTimeout(800);
    const composerBefore = await currentNote(page);
    await page.evaluate(id => {
      window._openNoteComposer(id);
      document.getElementById("noteComposerPreview").click();
    }, composerId);
    assert.deepEqual(await currentNote(page), composerBefore, "previewing unchanged composer settings must not edit the Note");
    await page.evaluate(() => document.getElementById("noteComposerPreviewPrint").click());
    assert.match(await page.evaluate(() => window.__composerText), /COMPOSER_SOURCE/);
    assert.deepEqual(await currentNote(page), composerBefore, "printing an unchanged composition must not edit the Note");
    await page.evaluate(id => window._printComposedNote(id, { includeToc: false }), composerId);
    const changedSettings = await currentNote(page);
    assert.equal(changedSettings.composerSettings.includeToc, false, "explicit composition changes must still be saved");
    assert.deepEqual(changedSettings.documentModel, composerBefore.documentModel);
    await page.evaluate(id => window._printComposedNote(id, { includeToc: false }), composerId);
    assert.deepEqual(await currentNote(page), changedSettings, "reprinting the same composition must not change its timestamp");
    console.log("PASS: composition preview and repeat printing leave an unchanged Note untouched");

    assert.deepEqual(errors, []);
  } finally {
    await context.close();
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
