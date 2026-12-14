/*
 * P61 - ButterflAI actions that missed the phone editor.
 *
 * 1. "Insert" and "Add to open Leaf" asked the saved layout where the document
 *    was, not the live surface. On a phone in Mobile View the saved layout is
 *    often "print", #pagesContainer is empty, and the insert stopped with
 *    "No active document is available." The surface question is now
 *    isPaginatedPrintActive(), and #noteBody is the fallback.
 * 2. A reply that landed in the note sat under the AI half sheet: the editor
 *    keeps its height while the sheet covers the lower half, and the end of the
 *    note cannot scroll above the sheet edge. On a phone the sheet now closes
 *    after a reply is applied, so the writer lands on the changed text.
 * 3. A reply saved as a new note opened behind the sheet. On a phone the sheet
 *    now closes, so the writer lands in the new note.
 *
 * Idempotent, latin1, string replacements only.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'latin1');
const write = (p, s) => fs.writeFileSync(path.join(ROOT, p), s, 'latin1');

function replaceOnce(source, oldText, newText, label) {
  const count = source.split(oldText).length - 1;
  if (count !== 1) throw new Error(`${label}: expected 1 match, found ${count}`);
  return source.replace(oldText, newText);
}

// ── 1. bundle-10: the insert surface and the reveal ─────────────────────────
{
  const file = 'assets/bundle-10.js';
  let js = read(file);
  if (js.includes('P61 - a phone writes the reply into #noteBody')) {
    console.log('P61 bundle-10 already present, nothing to do.');
  } else {
    js = replaceOnce(
      js,
      '    const roots = getEditorLayout() === "print"\n' +
        '      ? Array.from(document.querySelectorAll("#pagesContainer .page-content-slot"))\n' +
        '      : [bodyEl()].filter(Boolean);\n',
      '    // P61 - a phone in Mobile View empties #pagesContainer and edits\n' +
        '    // #noteBody, so the saved Leaf Print layout must not decide where the\n' +
        '    // reply can land.\n' +
        '    const printRoots = isPaginatedPrintActive()\n' +
        '      ? Array.from(document.querySelectorAll("#pagesContainer .page-content-slot"))\n' +
        '      : [];\n' +
        '    const flowRoot = bodyEl();\n' +
        '    const roots = printRoots.length ? printRoots : [flowRoot].filter(Boolean);\n',
      'bundle-10 insert roots'
    );

    js = replaceOnce(
      js,
      '    insertHTMLAtCaret(cleanHtml);\n' +
        '    save();\n' +
        '    paperussModules.require("editor.history").snapshot(note.id, true);\n' +
        '    return { ok: true, message: "Inserted response into the document." };',
      '    insertHTMLAtCaret(cleanHtml);\n' +
        '    save();\n' +
        '    paperussModules.require("editor.history").snapshot(note.id, true);\n' +
        '    paperussPhoneRevealAiInsert(root);\n' +
        '    return { ok: true, message: "Inserted response into the document." };',
      'bundle-10 insert reveal'
    );

    js = replaceOnce(
      js,
      '  function paperussAiInsertResponseHtml(html) {',
      '  /* P61 - a phone writes the reply into #noteBody, which the AI half sheet\n' +
        '     covers. Close the sheet after the insert so the writer lands on the\n' +
        '     text that changed, then bring it into view. */\n' +
        '  function paperussPhoneRevealAiInsert(root) {\n' +
        '    if (!(window.innerWidth <= 640)) return;\n' +
        '    try { if (typeof window.closeDrawer === "function") window.closeDrawer(); } catch (_) {}\n' +
        '    const target = root && (root.lastElementChild || root);\n' +
        '    if (target) { try { target.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (_) {} }\n' +
        '  }\n\n' +
        '  function paperussAiInsertResponseHtml(html) {',
      'bundle-10 reveal helper'
    );

    js = replaceOnce(
      js,
      '    createResponseNote: (title, html) => {\n' +
        '      if (paperussAiWorkspaceLoading()) throw new Error(PAPERUSS_AI_LOADING_MESSAGE);\n' +
        '      return createNote({\n' +
        '        title,\n' +
        '        content: sanitizeForStorage(html),\n' +
        '        tags: ["butterflai-response"]\n' +
        '      });\n' +
        '    }',
      '    createResponseNote: (title, html) => {\n' +
        '      if (paperussAiWorkspaceLoading()) throw new Error(PAPERUSS_AI_LOADING_MESSAGE);\n' +
        '      const createdNote = createNote({\n' +
        '        title,\n' +
        '        content: sanitizeForStorage(html),\n' +
        '        tags: ["butterflai-response"]\n' +
        '      });\n' +
        '      // P61 - on a phone the new note opened behind the AI half sheet, so\n' +
        '      // the writer never saw the note that the reply made.\n' +
        '      if (createdNote && window.innerWidth <= 640) {\n' +
        '        try { if (typeof window.closeDrawer === "function") window.closeDrawer(); } catch (_) {}\n' +
        '      }\n' +
        '      return createdNote;\n' +
        '    }',
      'bundle-10 createResponseNote'
    );

    write(file, js);
    console.log('P61 bundle-10 patched.');
  }
}

// ── 2. bundle-13: reveal after an applied reply ────────────────────────────
{
  const file = 'assets/bundle-13.js';
  let js = read(file);
  if (js.includes('paperussButterflaiPhoneRevealAfterApply();')) {
    console.log('P61 bundle-13 already present, nothing to do.');
  } else {
    js = replaceOnce(
      js,
      '  function applyInsert(result) {',
      '  /* P61 - on a phone the drawer is a half sheet over the editor, so an\n' +
        '     applied reply changed text the writer could not see. Close the sheet\n' +
        '     and bring the change into view. A pending inline edit wins over the\n' +
        '     last block, because a replace changes the selection, not the end. */\n' +
        '  function paperussButterflaiPhoneRevealAfterApply() {\n' +
        '    if (!(window.innerWidth <= 640)) return;\n' +
        '    try { closeDrawer(); } catch (_) {}\n' +
        '    const staged = document.querySelector("[data-ai-pending-id]")\n' +
        '      || document.getElementById("noteBody")?.lastElementChild;\n' +
        '    if (!staged) return;\n' +
        '    try { staged.scrollIntoView({ block: "start", behavior: "smooth" }); } catch (_) {}\n' +
        '  }\n\n' +
        '  function applyInsert(result) {',
      'bundle-13 reveal helper'
    );

    js = replaceOnce(
      js,
      '    return window._paperussAiApp?.insertResponseHtml?.(html) || { ok: false, message: "The document editor is unavailable." };',
      '    const inserted = window._paperussAiApp?.insertResponseHtml?.(html) || { ok: false, message: "The document editor is unavailable." };\n' +
        '    if (inserted && inserted.ok) paperussButterflaiPhoneRevealAfterApply();\n' +
        '    return inserted;',
      'bundle-13 applyInsert'
    );

    js = replaceOnce(
      js,
      'if(out?.ok){notify("PapeRuss AI change applied");captureContext({preserveScope:false})}',
      'if(out?.ok){notify("PapeRuss AI change applied");paperussButterflaiPhoneRevealAfterApply();captureContext({preserveScope:false})}',
      'bundle-13 applyResult'
    );

    write(file, js);
    console.log('P61 bundle-13 patched.');
  }
}
