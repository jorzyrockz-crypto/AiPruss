/*
 * P62 - the AI half sheet leaves room to read.
 *
 * P61 closed the sheet after an insert, because the end of the note could not
 * scroll above the sheet edge. The cause was scroll room, not the reveal: the
 * phone desk rule pins padding to a fixed 80px, so the note had nowhere to go.
 *
 * P62 keeps the sheet open and adds the sheet height as slack below the last
 * line while the sheet is open, then scrolls the changed block above the sheet
 * edge. The slack is measured from the live drawer, so an expanded sheet and a
 * short screen both get the right room.
 *
 * Idempotent, latin1, string replacements only. The CSS is appended, never
 * rewritten.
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

// -- 1. CSS: desk slack while the sheet is open -----------------------------
{
  const file = 'assets/paperuss-docs.css';
  let css = read(file);
  if (css.includes('P62 - THE AI SHEET LEAVES ROOM TO READ')) {
    console.log('P62 CSS already present, nothing to do.');
  } else {
    if (!css.endsWith('\n')) css += '\n';
    css += `
/* ========================================================
   P62 - THE AI SHEET LEAVES ROOM TO READ
   The ButterflAI sheet covers the lower half of a phone screen, so the end
   of the note had nowhere to scroll and the last line stayed hidden. While
   the sheet is open the desk scroller keeps the sheet height of slack below
   the last line. The var is measured from the live drawer.
   ======================================================== */
@media (max-width:640px){
  body.paperuss-ai-open .desk-backdrop-area,
  body.paperuss-ai-open #deskBackdropArea,
  body.paperuss-ai-open .editor-scroll-container,
  body.paperuss-ai-open #editorScrollContainer{
    padding-bottom:calc(var(--paperuss-ai-sheet-clearance,50dvh) + 32px + max(0px,var(--paperuss-sab,0px)))!important;
    scroll-padding-bottom:calc(var(--paperuss-ai-sheet-clearance,50dvh) + 24px)!important
  }
}
`;
    write(file, css);
    console.log('P62 CSS patched.');
  }
}

// -- 2. bundle-10: keep the sheet open after an insert ----------------------
{
  const file = 'assets/bundle-10.js';
  let js = read(file);
  if (js.includes('P62 - the sheet covers the lower half of a phone screen')) {
    console.log('P62 bundle-10 already present, nothing to do.');
  } else {
    const oldBlock =
      '  /* P61 - a phone writes the reply into #noteBody, which the AI half sheet\n' +
      '     covers. Close the sheet after the insert so the writer lands on the\n' +
      '     text that changed, then bring it into view. */\n' +
      '  function paperussPhoneRevealAiInsert(root) {\n' +
      '    if (!(window.innerWidth <= 640)) return;\n' +
      '    try { if (typeof window.closeDrawer === "function") window.closeDrawer(); } catch (_) {}\n' +
      '    const target = root && (root.lastElementChild || root);\n' +
      '    if (target) { try { target.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (_) {} }\n' +
      '  }\n';

    const newBlock =
      '  /* P62 - the sheet covers the lower half of a phone screen. Keep it open\n' +
      '     and raise the changed text above its top edge. The P62 CSS rule puts\n' +
      '     the sheet height of slack below the last line, so the end of the note\n' +
      '     can scroll clear of the edge. */\n' +
      '  function paperussPhoneRevealAiInsert(root) {\n' +
      '    if (!(window.innerWidth <= 640)) return;\n' +
      '    const target = root && (root.lastElementChild || root);\n' +
      '    if (!target) return;\n' +
      '    const drawer = document.getElementById("paperussAiDrawer");\n' +
      '    const sheetTop = drawer && drawer.classList.contains("open")\n' +
      '      ? drawer.getBoundingClientRect().top : window.innerHeight;\n' +
      '    const scroller = document.getElementById("deskBackdropArea")\n' +
      '      || document.getElementById("editorScrollContainer");\n' +
      '    if (!scroller) { try { target.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (_) {} return; }\n' +
      '    const area = scroller.getBoundingClientRect();\n' +
      '    const box = target.getBoundingClientRect();\n' +
      '    const topLimit = area.top + 12;\n' +
      '    const bottomLimit = Math.min(area.bottom, sheetTop - 16);\n' +
      '    if (!(bottomLimit > topLimit)) return;\n' +
      '    let next = scroller.scrollTop;\n' +
      '    if (box.bottom > bottomLimit) next += box.bottom - bottomLimit;\n' +
      '    else if (box.top < topLimit) next -= topLimit - box.top;\n' +
      '    if (next === scroller.scrollTop) return;\n' +
      '    try { scroller.scrollTo({ top: next, behavior: "smooth" }); } catch (_) { scroller.scrollTop = next; }\n' +
      '  }\n';

    js = replaceOnce(js, oldBlock, newBlock, 'bundle-10 reveal helper');
    write(file, js);
    console.log('P62 bundle-10 patched.');
  }
}

// -- 3. bundle-13: measure the sheet, keep it open, reveal above it ---------
{
  const file = 'assets/bundle-13.js';
  let js = read(file);
  if (js.includes('P62 - the AI drawer is a half sheet over the phone editor')) {
    console.log('P62 bundle-13 already present, nothing to do.');
  } else {
    const oldBlock =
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
      '  }\n';

    const newBlock =
      '  /* P62 - the AI drawer is a half sheet over the phone editor. While it is\n' +
      '     open the desk keeps the sheet height of slack below the last line, so\n' +
      '     the end of the note can scroll above the sheet edge. */\n' +
      '  function paperussButterflaiSyncSheetClearance() {\n' +
      '    const body = document.body;\n' +
      '    if (!body) return;\n' +
      '    const drawer = document.getElementById("paperussAiDrawer");\n' +
      '    if (!(window.innerWidth <= 640) || !drawer || !drawer.classList.contains("open")) {\n' +
      '      body.style.removeProperty("--paperuss-ai-sheet-clearance");\n' +
      '      return;\n' +
      '    }\n' +
      '    const rect = drawer.getBoundingClientRect();\n' +
      '    if (!(rect.height > 0)) return;\n' +
      '    body.style.setProperty("--paperuss-ai-sheet-clearance",\n' +
      '      Math.round(Math.max(0, window.innerHeight - rect.top)) + "px");\n' +
      '  }\n\n' +
      '  /* P62 - bring a changed block above the sheet edge. A pending inline edit\n' +
      '     wins over the last block, because a replace changes the selection, not\n' +
      '     the end. */\n' +
      '  function paperussButterflaiRevealAboveSheet(el) {\n' +
      '    if (!(window.innerWidth <= 640) || !el) return;\n' +
      '    paperussButterflaiSyncSheetClearance();\n' +
      '    const drawer = document.getElementById("paperussAiDrawer");\n' +
      '    const sheetTop = drawer && drawer.classList.contains("open")\n' +
      '      ? drawer.getBoundingClientRect().top : window.innerHeight;\n' +
      '    const scroller = document.getElementById("deskBackdropArea")\n' +
      '      || document.getElementById("editorScrollContainer");\n' +
      '    if (!scroller) { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (_) {} return; }\n' +
      '    const area = scroller.getBoundingClientRect();\n' +
      '    const box = el.getBoundingClientRect();\n' +
      '    const topLimit = area.top + 12;\n' +
      '    const bottomLimit = Math.min(area.bottom, sheetTop - 16);\n' +
      '    if (!(bottomLimit > topLimit)) return;\n' +
      '    let next = scroller.scrollTop;\n' +
      '    if (box.bottom > bottomLimit) next += box.bottom - bottomLimit;\n' +
      '    else if (box.top < topLimit) next -= topLimit - box.top;\n' +
      '    if (next === scroller.scrollTop) return;\n' +
      '    try { scroller.scrollTo({ top: next, behavior: "smooth" }); } catch (_) { scroller.scrollTop = next; }\n' +
      '  }\n\n' +
      '  function paperussButterflaiPhoneRevealAfterApply() {\n' +
      '    if (!(window.innerWidth <= 640)) return;\n' +
      '    const staged = document.querySelector("[data-ai-pending-id]")\n' +
      '      || document.getElementById("noteBody")?.lastElementChild;\n' +
      '    paperussButterflaiRevealAboveSheet(staged);\n' +
      '  }\n\n' +
      '  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {\n' +
      '    window.addEventListener("resize", () => paperussButterflaiSyncSheetClearance());\n' +
      '  }\n';

    js = replaceOnce(js, oldBlock, newBlock, 'bundle-13 reveal helpers');

    js = replaceOnce(
      js,
      '      if (window.innerWidth > 640) d.querySelector("#paperussAiPrompt")?.focus();\n',
      '      if (window.innerWidth > 640) d.querySelector("#paperussAiPrompt")?.focus();\n' +
        '      paperussButterflaiSyncSheetClearance();\n',
      'bundle-13 openDrawer sync'
    );

    js = replaceOnce(
      js,
      '    document.body.classList.remove("paperuss-ai-open", "paperuss-ai-split-view");\n',
      '    document.body.classList.remove("paperuss-ai-open", "paperuss-ai-split-view");\n' +
        '    paperussButterflaiSyncSheetClearance();\n',
      'bundle-13 closeDrawer sync'
    );

    write(file, js);
    console.log('P62 bundle-13 patched.');
  }
}
