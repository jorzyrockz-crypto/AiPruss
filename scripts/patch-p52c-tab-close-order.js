/* P52c - close the home after the nav click. The phone "all" nav opens the
   home by design (P43), so closing first let it come straight back. Idempotent. */
const fs = require("fs");
const JS = "assets/bundle-10.js";
let js = fs.readFileSync(JS, "latin1");

if (js.includes("P52c - close the home after")) {
  console.log("js: P52c already applied");
  process.exit(0);
}

const oldBlock = `      drawer(false);
      openNoteList();
      var homePanel = window._paperussWorkspaceDashboard;
      if (homePanel && typeof homePanel.close === "function") homePanel.close();
      if (key === "tasks") {
        var tasksBtn = navButton("tasks");
        if (tasksBtn) tasksBtn.click();
      } else {
        var allBtn = navButton("all");
        if (allBtn) allBtn.click();
      }
      setTimeout(syncActive, 120);`;

const newBlock = `      drawer(false);
      openNoteList();
      if (key === "tasks") {
        var tasksBtn = navButton("tasks");
        if (tasksBtn) tasksBtn.click();
      } else {
        var allBtn = navButton("all");
        if (allBtn) allBtn.click();
      }
      /* P52c - close the home after the nav click: the phone "all" nav opens it. */
      var homePanel = window._paperussWorkspaceDashboard;
      if (homePanel && typeof homePanel.close === "function") homePanel.close();
      setTimeout(syncActive, 120);`;

if (!js.includes(oldBlock)) {
  console.error("js: P52b tab block not found");
  process.exit(1);
}

js = js.replace(oldBlock, newBlock);
fs.writeFileSync(JS, js, "latin1");
console.log("js: home closes after the tab nav click");
