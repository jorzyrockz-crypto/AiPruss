/* P43 - phone polish:
   1. No boxes on the editor top bar buttons.
   2. The format toolbar and the stat bar stay on the bottom edge when the
      app bar hides.
   3. A smaller living companion.
   4. The All Notes entry lands on the home workspace on a phone. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const JS = "assets/bundle-10.js";

const cssBlock = `
/* ========================================================
   P43 - PHONE POLISH: A FLAT TOP BAR, A PINNED BOTTOM, A SMALLER COMPANION
   The menu, back and more buttons wore a grey box and a teal border on the
   document bar. When the app bar hid, the editor grew from the top and left a
   54px hole at the bottom, so the format toolbar and the stat bar jumped up.
   The living companion was 72px wide on a 390px screen.
   ======================================================== */
@media (max-width:640px){
  /* 1. A flat top bar: the icons stand alone. */
  .header.document-open.mobile-editor-visible .menu-toggle,
  .header.document-open.mobile-editor-visible .header-document-zone .back-btn,
  .header.document-open.mobile-editor-visible #editorMoreBtn{
    background:transparent!important;
    border-color:transparent!important;
    box-shadow:none!important
  }
  /* 2. The editor keeps the bottom edge when the app bar hides, so the
        format toolbar and the stat bar stay put. */
  body.phone-header-hidden #editor.mobile-show{
    top:0!important;height:100dvh!important
  }
  body.phone-header-hidden.paperuss-ai-open:has(#paperussAiDrawer.open:not(.expanded)) #editor.mobile-show{
    height:100dvh!important
  }
  /* 3. A smaller companion, clear of the tab bar and the stat bar. */
  #paperussButterflaiCompanion{
    width:48px!important;height:48px!important;
    right:14px!important;bottom:70px!important
  }
  #paperussButterflaiCompanion .butterflai-flight-body{
    width:48px!important;height:48px!important
  }
  #paperussButterflaiCompanion .butterflai-flight-body svg{
    width:34px!important;height:34px!important
  }
}
`;

let css = fs.readFileSync(CSS, "latin1");
if (css.includes("P43 - PHONE POLISH")) {
  console.log("css: already patched");
} else {
  fs.writeFileSync(CSS, css + cssBlock, "latin1");
  console.log("css: appended P43 block");
}

/* 4. The All Notes entry opens the home workspace on a phone. */
let js = fs.readFileSync(JS, "latin1");
/* The file mixes CR, LF and CRLF, so match on the code and not the layout. */
const anchor = /closeSidebarMobile\(\);\s*\};\s*\}\);\s*const sortSelect = document\.getElementById\("sortSelect"\);/;
const added = [
  "",
  "        /* P43 - on a phone the All Notes entry is the home workspace. */",
  '        if (window.innerWidth <= 640 && clickedFilter === "all") {',
  "          showMobileList();",
  "          var phoneHome = window._paperussWorkspaceDashboard;",
  '          if (phoneHome && typeof phoneHome.open === "function") phoneHome.open();',
  "        }",
].join("\r\n");

if (js.includes("P43 - on a phone the All Notes entry")) {
  console.log("js: already patched");
} else if (!anchor.test(js)) {
  console.log("js: sidebar handler anchor not found");
} else {
  js = js.replace(anchor, (hit) => "closeSidebarMobile();" + added + hit.slice("closeSidebarMobile();".length));
  fs.writeFileSync(JS, js, "latin1");
  console.log("js: All Notes opens the home workspace on a phone");
}
