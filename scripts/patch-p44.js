/* P44 - one top navigation on every phone list.
   All Notes, Pinned and Trash showed a logo and a search field, while Todos &
   Projects showed the menu button, the search field and the action cluster.
   Now every list uses the same bar: menu, search, actions. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";

const cssBlock = `
/* ========================================================
   P44 - ONE TOP NAVIGATION ON EVERY PHONE LIST
   The list views showed a logo and a search field, but no menu button and no
   action cluster. Todos & Projects showed the menu, the search and the
   actions. Every list now shows the same bar. The dashboard and the document
   editor keep their own headers.
   ======================================================== */
@media (max-width:640px){
  body:not(.ap-dashboard-open) #appHeader:not(.mobile-editor-visible) #menuToggle{
    display:inline-flex!important
  }
  body:not(.ap-dashboard-open) #appHeader:not(.mobile-editor-visible) .header-left{
    display:none!important
  }
  body:not(.ap-dashboard-open) #appHeader:not(.mobile-editor-visible) .search-wrap{
    flex:1 1 auto!important;max-width:none!important;min-width:0!important
  }
  body:not(.ap-dashboard-open) #appHeader:not(.mobile-editor-visible) .header-actions{
    display:flex!important;margin-left:auto!important
  }
  /* The menu stands alone, like the other icons on the phone top bar. */
  body:not(.ap-dashboard-open) #appHeader:not(.document-open) #menuToggle{
    background:transparent!important;
    border-color:transparent!important;
    box-shadow:none!important
  }
}
`;

let css = fs.readFileSync(CSS, "latin1");
if (css.includes("P44 - ONE TOP NAVIGATION")) {
  console.log("css: already patched");
} else {
  fs.writeFileSync(CSS, css + cssBlock, "latin1");
  console.log("css: appended P44 block");
}
