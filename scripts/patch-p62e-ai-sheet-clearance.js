/*
 * P62e - put the slack inside the note, not on the desk.
 *
 * Bottom padding on #deskBackdropArea failed in testing. The desk is a flex
 * item about 490px tall, so 454px of padding left a content box of zero and
 * the scroll height no longer followed the note. A bottom margin on
 * #noteBody grows the scroll content instead, the desk keeps its height, and
 * the last line can rise above the sheet. Measured at 390x844: the reply sat
 * at bottom 1451 behind the sheet and at 406 after the reveal.
 *
 * Idempotent, latin1, string replacements only.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const file = 'assets/paperuss-docs.css';
let css = fs.readFileSync(path.join(ROOT, file), 'latin1');

const oldBlock =
  '  body.paperuss-ai-open #editor .desk-backdrop-area,\n' +
  '  body.paperuss-ai-open #editor #deskBackdropArea,\n' +
  '  body.paperuss-ai-open #editor .editor-scroll-container,\n' +
  '  body.paperuss-ai-open #editor #editorScrollContainer{\n' +
  '    padding-bottom:calc(var(--paperuss-ai-sheet-clearance,50dvh) + 32px + max(0px,var(--paperuss-sab,0px)))!important;\n' +
  '    scroll-padding-bottom:calc(var(--paperuss-ai-sheet-clearance,50dvh) + 24px)!important\n' +
  '  }\n';

const newBlock =
  '  body.paperuss-ai-open #editor #noteBody{\n' +
  '    margin-bottom:calc(var(--paperuss-ai-sheet-clearance,50dvh) + 32px + max(0px,var(--paperuss-sab,0px)))!important\n' +
  '  }\n';

const oldComment =
  '   of the note had nowhere to scroll and the last line stayed hidden. While\n' +
  '   the sheet is open the desk scroller keeps the sheet height of slack below\n' +
  '   the last line. The var is measured from the live drawer.\n';

const newComment =
  '   of the note had nowhere to scroll and the last line stayed hidden. While\n' +
  '   the sheet is open the note keeps a bottom margin of the sheet height, so\n' +
  '   the last line can rise above the edge. The var is measured from the live\n' +
  '   drawer.\n';

if (css.includes(newBlock)) {
  console.log('P62e already present, nothing to do.');
} else {
  const count = css.split(oldBlock).length - 1;
  if (count !== 1) throw new Error(`P62e: expected 1 P62 padding block, found ${count}`);
  css = css.replace(oldBlock, newBlock);
  css = css.replace(oldComment, newComment);
  fs.writeFileSync(path.join(ROOT, file), css, 'latin1');
  console.log('P62e CSS patched.');
}
