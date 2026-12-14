/*
 * P62b - the P62 desk rule must beat the paginated-sheet rule.
 *
 * #deskBackdropArea carries .is-paginated-sheet, and a desktop rule sets
 * padding 36px 16px 120px with !important on
 * "#editor.is-paginated-sheet .desk-backdrop-area". That selector has one id
 * and two classes, so the P62 rule (one id, one class) lost and the slack
 * stayed at 120px. The editor id on both sides wins the tie, and the same
 * selector now covers #editorScrollContainer, the real scroller on a phone.
 *
 * Idempotent, latin1, string replacements only.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const file = 'assets/paperuss-docs.css';
let css = fs.readFileSync(path.join(ROOT, file), 'latin1');

const oldSelectors =
  '  body.paperuss-ai-open .desk-backdrop-area,\n' +
  '  body.paperuss-ai-open #deskBackdropArea,\n' +
  '  body.paperuss-ai-open .editor-scroll-container,\n' +
  '  body.paperuss-ai-open #editorScrollContainer{\n';

const newSelectors =
  '  body.paperuss-ai-open #editor .desk-backdrop-area,\n' +
  '  body.paperuss-ai-open #editor #deskBackdropArea,\n' +
  '  body.paperuss-ai-open #editor .editor-scroll-container,\n' +
  '  body.paperuss-ai-open #editor #editorScrollContainer{\n';

if (css.includes(newSelectors)) {
  console.log('P62b already present, nothing to do.');
} else {
  const count = css.split(oldSelectors).length - 1;
  if (count !== 1) throw new Error(`P62b: expected 1 P62 selector block, found ${count}`);
  css = css.replace(oldSelectors, newSelectors);
  fs.writeFileSync(path.join(ROOT, file), css, 'latin1');
  console.log('P62b CSS patched.');
}
