/*
 * P55b - The Home music pill keeps its place.
 * The card rises with a transform animation, which replaced the
 * translateX(-50%) that centred it. A fixed left and right edge with no
 * transform holds the pill on screen at any width.
 * Idempotent, latin1, append only.
 */
const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, '..', 'assets', 'paperuss-docs.css');
const MARKER = 'P55b - THE HOME MUSIC PILL KEEPS ITS PLACE';
let css = fs.readFileSync(file, 'latin1');
if (css.includes(MARKER)) {
  console.log('P55b already present, nothing to do.');
  process.exit(0);
}
const block = `
/* ========================================================
   ${MARKER}
   The card rises with a transform animation, which replaced the
   translateX(-50%) that centred it, so its left edge sat at the middle of
   the screen. Fixed edges with no transform hold it in place.
   ======================================================== */
@media (max-width:640px){
  body.ap-dashboard-open #apWorkspaceDashboard .ap-dash-music-card,
  body.ap-dashboard-open #apWorkspaceDashboard .ap-dash-music-card:hover,
  body:has(#apWorkspaceDashboard.is-open) #apWorkspaceDashboard .ap-dash-music-card,
  body:has(#apWorkspaceDashboard.is-open) #apWorkspaceDashboard .ap-dash-music-card:hover{
    left:9px!important;
    right:9px!important;
    width:auto!important;
    max-width:none!important;
    margin:0!important;
    transform:none!important
  }
}
`;
fs.writeFileSync(file, css.replace(/\s*$/, '\n') + block, 'latin1');
console.log('P55b appended.');
