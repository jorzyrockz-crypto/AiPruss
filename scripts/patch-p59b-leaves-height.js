/*
 * P59b - The Leaves Architect sheet keeps its height cap.
 * Another rule set max-height:none on a phone, so the sheet grew past the
 * screen. The dialog id wins that tie. Idempotent, latin1, append only.
 */
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
const MARKER = 'P59b - THE LEAVES ARCHITECT SHEET KEEPS ITS HEIGHT CAP';
let css = fs.readFileSync(file, 'latin1');
if (css.includes(MARKER)) {
  console.log('P59b already present, nothing to do.');
  process.exit(0);
}
const block = `
/* ========================================================
   ${MARKER}
   A later phone rule set max-height:none on every dialog, so the sheet grew
   5px past the screen. The dialog id wins that tie.
   ======================================================== */
@media (max-width:640px){
  #leavesArchitectOverlay .paperuss-leaves-architect-modal{
    max-height:calc(100dvh - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;
    overflow:hidden!important
  }
}
`;
fs.writeFileSync(file, css.replace(/\s*$/, '\n') + block, 'latin1');
console.log('P59b appended.');
