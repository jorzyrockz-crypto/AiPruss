/* P46 - the ButterflAI head is one row, and four actions move into a more
   menu beside the close button.
   Before: the brand and the note chip sat on two lines, and four icons shared
   the top line. Now: mark, name, chip, more, close on one line. History,
   memory, expand and settings live in the more menu. On a wide screen the
   menu is opened out again, so the layout there does not change. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const JS = "assets/bundle-13.js";

const cssBlock = `
/* ========================================================
   P46 - ONE ROW HEAD AND A MORE MENU FOR BUTTERFLAI
   The phone head showed the brand above the note chip, with four action icons
   beside the close button. It is now one row, and the four actions sit in a
   more menu that opens under the button. A wide screen keeps the four icons
   in the row, because the menu wrapper unfolds there.
   ======================================================== */
/* Wide screens: the wrapper and the menu step aside, the more button hides. */
#paperussAiDrawer .paperuss-ai-more-wrap,
#paperussAiDrawer .paperuss-ai-more-menu{
  display:contents!important
}
#paperussAiDrawer .paperuss-ai-more-btn{
  display:none!important
}

@media (max-width:640px){
  /* 1. One row: mark, name, note chip, more, close. */
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-head,
  body.paperuss-ai-open #paperussAiDrawer.open:not(.expanded) .paperuss-ai-head{
    display:flex!important;
    align-items:center!important;
    column-gap:8px!important;
    row-gap:0!important;
    height:auto!important;
    max-height:none!important;
    padding:16px 12px 10px!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-brand,
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-title-wrap,
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-head-actions{
    display:flex!important;
    align-items:center!important;
    gap:8px!important;
    min-width:0!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-brand{
    flex:1 1 auto!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-head strong{
    flex:0 0 auto!important;
    font-size:15px!important;
    line-height:1.25!important;
    white-space:nowrap!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-context-badge{
    flex:0 1 auto!important;
    min-width:0!important;
    height:28px!important;
    padding:0 10px!important;
    border-radius:99px!important;
    white-space:nowrap!important;
    overflow:hidden!important;
    text-overflow:ellipsis!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-context-badge #paperussAiContextName{
    min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap
  }
  body.paperuss-ai-open #paperussAiDrawer [data-ai-close],
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-btn{
    flex:0 0 auto!important;
    width:36px!important;min-width:36px!important;height:36px!important
  }
  /* 2. The more menu opens under its button. */
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-wrap{
    display:flex!important;
    position:relative!important;
    flex:0 0 auto!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-btn{
    display:inline-flex!important;align-items:center!important;justify-content:center!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-menu{
    display:none;
    position:absolute;
    top:calc(100% + 6px);
    right:0;
    z-index:30;
    flex-direction:column;
    gap:2px;
    padding:6px;
    border:1px solid var(--border);
    border-radius:12px;
    background:var(--surface,#fff);
    box-shadow:0 12px 28px rgba(15,23,42,.16)
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-wrap.open .paperuss-ai-more-menu{
    display:flex
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-more-menu .paperuss-ai-head-btn{
    width:40px!important;min-width:40px!important;height:40px!important
  }
}
`;

let css = fs.readFileSync(CSS, "latin1");
if (css.includes("P46 - ONE ROW HEAD AND A MORE MENU")) {
  console.log("css: already patched");
} else {
  fs.writeFileSync(CSS, css + cssBlock, "latin1");
  console.log("css: appended P46 block");
}

let js = fs.readFileSync(JS, "latin1");

if (js.includes("P46 - the four actions sit in a more menu")) {
  console.log("js: already patched");
} else {
  const headOpen = '<div class="paperuss-ai-head-actions">';
  const moreMarkup = [
    headOpen,
    '        <div class="paperuss-ai-more-wrap">',
    '          <button type="button" class="paperuss-ai-head-btn paperuss-ai-more-btn" data-ai-more aria-controls="paperussAiMoreMenu" aria-expanded="false" aria-label="More assistant actions" title="More actions"><i data-lucide="more-horizontal"></i></button>',
    '          <div class="paperuss-ai-more-menu" id="paperussAiMoreMenu" role="menu" aria-label="More assistant actions">',
  ].join("\r\n");

  const closeRe = /(\r?\n)(\s*)<button type="button" class="paperuss-ai-head-btn" data-ai-close title="Close Assistant">/;

  if (!js.includes(headOpen) || !closeRe.test(js)) {
    console.log("js: head markup not found");
  } else {
    js = js.replace(headOpen, moreMarkup);
    js = js.replace(closeRe, function (hit, eol, pad) {
      return eol + pad + "</div>" + eol + pad + "</div>" + eol + pad +
        '<button type="button" class="paperuss-ai-head-btn" data-ai-close title="Close Assistant">';
    });

    js += `

/* P46 - the four actions sit in a more menu on a phone. The buttons keep their
   own handlers; this code only opens and closes the panel. */
(function initPaperussAiMoreMenu() {
  if (window.__paperussAiMoreMenu) return;
  window.__paperussAiMoreMenu = true;
  function wrap() { return document.querySelector("#paperussAiDrawer .paperuss-ai-more-wrap"); }
  function close() {
    var w = wrap();
    if (!w || !w.classList.contains("open")) return;
    w.classList.remove("open");
    var b = w.querySelector("[data-ai-more]");
    if (b) b.setAttribute("aria-expanded", "false");
  }
  document.addEventListener("click", function (e) {
    var w = wrap();
    if (!w || !e.target || !e.target.closest) return;
    var toggle = e.target.closest("[data-ai-more]");
    if (toggle) {
      e.preventDefault();
      var open = w.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      return;
    }
    var menu = w.querySelector(".paperuss-ai-more-menu");
    if (menu && menu.contains(e.target)) { close(); return; }
    if (!w.contains(e.target)) close();
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") close();
  });
  window._paperussAiMoreMenuClose = close;
})();
`;
    fs.writeFileSync(JS, js, "latin1");
    console.log("js: more menu added to the head");
  }
}
