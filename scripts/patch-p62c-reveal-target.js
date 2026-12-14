/*
 * P62c - reveal the reply, not the trailing empty paragraphs.
 *
 * The P62 reveal scrolled to the last child of #noteBody. A note can end with
 * empty paragraphs, so the reply stayed behind the sheet while the scroll ran
 * to the empty end. Both reveal paths now pick the last block that has text
 * or media, and the sheet-height slack from P62 lets it rise above the edge.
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

// -- bundle-10 --------------------------------------------------------------
{
  const file = 'assets/bundle-10.js';
  let js = read(file);
  if (js.includes('P62 - trailing empty paragraphs are not the end of the note')) {
    console.log('P62c bundle-10 already present, nothing to do.');
  } else {
    js = replaceOnce(
      js,
      '  function paperussPhoneRevealAiInsert(root) {\n',
      '  /* P62 - trailing empty paragraphs are not the end of the note. Pick the\n' +
        '     last block that has text or media, so the reveal lands on the reply. */\n' +
        '  function paperussLastContentBlock(root) {\n' +
        '    if (!root) return null;\n' +
        '    const kids = Array.from(root.children || []);\n' +
        '    for (let i = kids.length - 1; i >= 0; i -= 1) {\n' +
        '      const el = kids[i];\n' +
        '      if ((el.textContent || "").trim()) return el;\n' +
        '      if (el.querySelector && el.querySelector("img,table,video,figure,pre,blockquote")) return el;\n' +
        '    }\n' +
        '    return root.lastElementChild || root;\n' +
        '  }\n\n' +
        '  function paperussPhoneRevealAiInsert(root) {\n',
      'bundle-10 content picker'
    );

    js = replaceOnce(
      js,
      '    const target = root && (root.lastElementChild || root);\n    if (!target) return;\n',
      '    const target = paperussLastContentBlock(root);\n    if (!target) return;\n',
      'bundle-10 reveal target'
    );

    write(file, js);
    console.log('P62c bundle-10 patched.');
  }
}

// -- bundle-13 -------------------------------------------------------------
{
  const file = 'assets/bundle-13.js';
  let js = read(file);
  if (js.includes('P62 - trailing empty paragraphs are not the end of the note')) {
    console.log('P62c bundle-13 already present, nothing to do.');
  } else {
    js = replaceOnce(
      js,
      '  function paperussButterflaiRevealAboveSheet(el) {\n',
      '  /* P62 - trailing empty paragraphs are not the end of the note. Pick the\n' +
        '     last block that has text or media, so the reveal lands on the reply. */\n' +
        '  function paperussButterflaiLastContentBlock(root) {\n' +
        '    if (!root) return null;\n' +
        '    const kids = Array.from(root.children || []);\n' +
        '    for (let i = kids.length - 1; i >= 0; i -= 1) {\n' +
        '      const el = kids[i];\n' +
        '      if ((el.textContent || "").trim()) return el;\n' +
        '      if (el.querySelector && el.querySelector("img,table,video,figure,pre,blockquote")) return el;\n' +
        '    }\n' +
        '    return root.lastElementChild || root;\n' +
        '  }\n\n' +
        '  function paperussButterflaiRevealAboveSheet(el) {\n',
      'bundle-13 content picker'
    );

    js = replaceOnce(
      js,
      '    const staged = document.querySelector("[data-ai-pending-id]")\n' +
        '      || document.getElementById("noteBody")?.lastElementChild;\n',
      '    const staged = document.querySelector("[data-ai-pending-id]")\n' +
        '      || paperussButterflaiLastContentBlock(document.getElementById("noteBody"));\n',
      'bundle-13 reveal target'
    );

    write(file, js);
    console.log('P62c bundle-13 patched.');
  }
}
