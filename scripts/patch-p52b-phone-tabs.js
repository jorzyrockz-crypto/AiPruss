/* P52b - a phone tab opens its own list again. P45 sent both Notes and Tasks
   to the workspace home card, so the todo hub was two taps away and the home
   covered the list. The home stays the first screen and the Home button still
   opens it. Idempotent. */
const fs = require("fs");
const JS = "assets/bundle-10.js";
let js = fs.readFileSync(JS, "latin1");

if (js.includes("P52 - a tab opens its own list")) {
  console.log("js: P52b already applied");
  process.exit(0);
}

const oldBlock = `      /* P45 - Notes and Tasks open the home workspace on their card. */
      drawer(false);
      openNoteList();
      var homePanel = window._paperussWorkspaceDashboard;
      if (key === "tasks") {
        var tasksBtn = navButton("tasks");
        if (tasksBtn) tasksBtn.click();
      } else {
        var allBtn = navButton("all");
        if (allBtn) allBtn.click();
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

const newBlock = `      /* P52 - a tab opens its own list, not the home card. The home stays the
         first screen and the Home button still opens it. */
      drawer(false);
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

if (!js.includes(oldBlock)) {
  console.error("js: P45 tab block not found");
  process.exit(1);
}

js = js.replace(oldBlock, newBlock);
fs.writeFileSync(JS, js, "latin1");
console.log("js: notes and tasks tabs open their own list");
