/* P45 - the phone tabs lead to the matching card on the home workspace.
   Notes and Tasks used to switch a list view. Now both open the home
   workspace and bring their card into view. The tab bar stays visible on the
   home, so a second tap still works. Search keeps the notes list and the
   search field. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const JS = "assets/bundle-10.js";

const cssBlock = `
/* ========================================================
   P45 - THE PHONE TAB BAR LEADS TO A HOME CARD
   Notes and Tasks open the workspace home on their own card, so the tab bar
   must stay on the home screen. The home gets room at the bottom, and the
   cards scroll under the bar instead of behind it.
   ======================================================== */
@media (max-width:640px){
  body.ap-dashboard-open #phoneTabBar.phone-tab-bar,
  body:has(#apWorkspaceDashboard.is-open) #phoneTabBar.phone-tab-bar{
    display:flex!important
  }
  body.ap-dashboard-open #apWorkspaceDashboard,
  body:has(#apWorkspaceDashboard.is-open) #apWorkspaceDashboard{
    padding-bottom:calc(76px + env(safe-area-inset-bottom,0px))!important
  }
}
`;

let css = fs.readFileSync(CSS, "latin1");
if (css.includes("P45 - THE PHONE TAB BAR LEADS TO A HOME CARD")) {
  console.log("css: already patched");
} else {
  fs.writeFileSync(CSS, css + cssBlock, "latin1");
  console.log("css: appended P45 block");
}

let js = fs.readFileSync(JS, "latin1");

/* The search tab must not land on the home: close it and use the list. */
const searchAnchor = /(\n\s*var all = navButton\("all"\);\s*\n\s*if \(all\) all\.click\(\);)/;
const searchPatched = `\n        var home = window._paperussWorkspaceDashboard;\n        if (home && typeof home.close === "function") home.close();$1`;

if (js.includes("P45")) {
  console.log("js: already patched");
} else {
  if (searchAnchor.test(js)) {
    js = js.replace(searchAnchor, searchPatched);
    console.log("js: search stays on the notes list");
  } else {
    console.log("js: search anchor not found");
  }

  /* Notes and Tasks open the home workspace on their card. */
  const tabAnchor = /(\n\s*openNoteList\(\);\s*\n\s*drawer\(false\);\s*\n\s*var target = navButton\(key === "tasks" \? "tasks" : "all"\);\s*\n\s*if \(target\) target\.click\(\);\s*\n\s*setTimeout\(syncActive, 30\);)/;
  const tabPatched = `
      /* P45 - Notes and Tasks open the home workspace on their card. */
      drawer(false);
      openNoteList();
      var homePanel = window._paperussWorkspaceDashboard;
      if (key === "tasks") {
        var tasksBtn = navButton("tasks");
        if (tasksBtn) tasksBtn.click();
      }
      if (homePanel && typeof homePanel.open === "function") homePanel.open();
      setTimeout(function () {
        var panel = document.getElementById("apWorkspaceDashboard");
        if (!panel) return;
        var card = key === "tasks"
          ? [].slice.call(panel.querySelectorAll(".ap-dash-card, .ap-dash-project-card"))
              .filter(function (item) { return /MAKE TODAY YOURS/i.test(item.textContent || ""); })[0]
          : panel.querySelector(".ap-dash-recent-card");
        if (card) card.scrollIntoView({ block: "start", behavior: "auto" });
        else panel.scrollTop = 0;
      }, 260);
      setTimeout(syncActive, 300);`;

  if (tabAnchor.test(js)) {
    js = js.replace(tabAnchor, tabPatched);
    console.log("js: Notes and Tasks open their home card");
  } else {
    console.log("js: tab anchor not found");
  }

  fs.writeFileSync(JS, js, "latin1");
}
