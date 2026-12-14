/* P50 - the starter rows become home-style quick actions.
   Each row gets a tinted 32px icon tile, a label and a small sub-label. Four
   rows show at once; the other five wait behind one "More prompts" row. The
   prompt values and the icons stay the same, so every action still works. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const JS = "assets/bundle-13.js";
const MARK = "P50 - THE STARTER ROWS BECOME QUICK ACTIONS";

const rows = [
  ["scan-text", "Summarize active note", "Key points and takeaways", "Summarize this note and highlight key actionable takeaways."],
  ["sun", "Daily Briefing", "Today, in one calm page", "/briefing"],
  ["music", "Play music", "Zen Sanctuary, a quiet track", "play music"],
  ["book-open", "Story Generator", "A short tale from one line", "/story A time-traveling archivist in ancient Alexandria"],
  ["table", "Literature Review Matrix", "Sources in one table", "/matrix Literature synthesis on this topic"],
  ["book-open-check", "Academic Study Protocol", "Plan a study session", "/study Action Research & Academic Protocol"],
  ["panels-top-left", "Research Slide Deck", "A deck from your paper", "/brief Executive Research Defense Deck"],
  ["flame", "Grill Me", "Sharp questions, one branch", "/grill-me System Architecture & Feature Alignment"],
  ["git-fork", "Variable Matrix", "From idea to variables", "/variables Hypothesis & Variable Mapper"],
];

const row = ([icon, label, sub, prompt]) => `          <button type="button" class="paperuss-ai-starter-chip" data-starter-prompt="${prompt}">
            <span class="paperuss-ai-quick-tile"><i data-lucide="${icon}"></i></span>
            <span class="paperuss-ai-quick-copy"><strong>${label}</strong><small>${sub}</small></span>
          </button>`;

const listMarkup = `<div class="paperuss-ai-starter-list">
${rows.slice(0, 4).map(row).join("\n")}
          <div class="paperuss-ai-quick-more" id="paperussAiQuickMore" hidden>
${rows.slice(4).map(row).join("\n")}
          </div>
          <button type="button" class="paperuss-ai-quick-toggle" data-bf-more-prompts aria-controls="paperussAiQuickMore" aria-expanded="false">
            <span class="paperuss-ai-quick-toggle-label">More prompts</span>
            <i data-lucide="chevron-down"></i>
          </button>
`;

let js = fs.readFileSync(JS, "latin1");
const listAt = js.indexOf('<div class="paperuss-ai-starter-list">');
if (listAt < 0) {
  console.log("js: starter list not found");
  process.exit(1);
}
const closeAt = js.indexOf("</div>", listAt);
if (closeAt < 0) {
  console.log("js: starter list close not found");
  process.exit(1);
}
if (js.slice(listAt, closeAt).includes("paperuss-ai-quick-tile")) {
  console.log("js: already quick rows");
} else {
  js = js.slice(0, listAt) + listMarkup + js.slice(closeAt);
  console.log("js: rebuilt the starter list");
}

// One delegated handler toggles the hidden rows.
const handler = `

/* P50 - four quick actions show; the rest wait behind one row. */
(function initPaperussAiQuickMore() {
  if (window.__paperussAiQuickMore) return;
  window.__paperussAiQuickMore = true;
  document.addEventListener("click", function (e) {
    var btn = e.target && e.target.closest ? e.target.closest("[data-bf-more-prompts]") : null;
    if (!btn) return;
    e.preventDefault();
    var list = btn.closest(".paperuss-ai-starter-list");
    var more = list && list.querySelector(".paperuss-ai-quick-more");
    if (!more) return;
    var open = more.hasAttribute("hidden");
    if (open) more.removeAttribute("hidden");
    else more.setAttribute("hidden", "");
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.classList.toggle("open", open);
    var label = btn.querySelector(".paperuss-ai-quick-toggle-label");
    if (label) label.textContent = open ? "Fewer prompts" : "More prompts";
    if (typeof refreshIcons === "function") refreshIcons();
  });
})();
`;
if (!js.includes("initPaperussAiQuickMore")) {
  js = js.trimEnd() + handler;
  console.log("js: added the more-prompts handler");
}
fs.writeFileSync(JS, js, "latin1");

let css = fs.readFileSync(CSS, "latin1");
if (css.includes(MARK)) {
  console.log("css: already patched");
} else {
  const block = `
/* ========================================================
   ${MARK}
   The starter list was nine flat chips. It is now a short list of quick
   actions in the home shape language: a tinted 32px icon tile, a label and a
   sub-label. Four rows show at once, and one quiet row opens the rest.
   ======================================================== */
#paperussAiDrawer .paperuss-ai-starter-list{
  gap:6px!important;
  margin-top:0!important
}
#paperussAiDrawer .paperuss-ai-starter-list .paperuss-ai-starter-chip{
  min-height:46px!important;
  padding:7px 10px!important;
  gap:10px!important;
  border-radius:12px!important;
  background:color-mix(in srgb,#ffffff 3%,transparent)!important;
  border:1px solid var(--bf-card-line,color-mix(in srgb,var(--border,#e2e8f0) 70%,transparent))!important;
  box-shadow:none!important;
  color:var(--fg,#1e293b)!important;
  font-size:11.5px!important;
  font-weight:600!important;
  transition:background .12s ease,border-color .12s ease!important
}
#paperussAiDrawer .paperuss-ai-starter-list .paperuss-ai-starter-chip:hover{
  background:color-mix(in srgb,#7c5ce6 6%,transparent)!important;
  border-color:color-mix(in srgb,#7c5ce6 30%,var(--bf-card-line,transparent))!important;
  color:var(--fg,#1e293b)!important;
  transform:none!important;
  box-shadow:none!important
}
/* The tinted icon tile. */
#paperussAiDrawer .paperuss-ai-quick-tile{
  display:grid!important;
  place-items:center!important;
  flex:0 0 var(--bf-tile-size,32px)!important;
  width:var(--bf-tile-size,32px)!important;
  height:var(--bf-tile-size,32px)!important;
  border-radius:var(--bf-tile-radius,9px)!important;
  background:color-mix(in srgb,#7c5ce6 12%,transparent)!important;
  color:#7c5ce6!important
}
#paperussAiDrawer .paperuss-ai-quick-tile svg,
#paperussAiDrawer .paperuss-ai-quick-tile i{
  width:15px!important;
  height:15px!important;
  margin:0!important;
  color:inherit!important;
  display:block!important
}
/* The label and the sub-label share one quiet column. */
#paperussAiDrawer .paperuss-ai-quick-copy{
  display:flex!important;
  flex:1 1 auto!important;
  flex-direction:column!important;
  gap:1px!important;
  min-width:0!important;
  text-align:left!important;
  line-height:1.25!important;
  white-space:normal!important
}
#paperussAiDrawer .paperuss-ai-quick-copy strong{
  font-size:11.5px!important;
  font-weight:600!important;
  color:var(--fg,#1e293b)!important;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis
}
#paperussAiDrawer .paperuss-ai-quick-copy small{
  font-size:10px!important;
  font-weight:500!important;
  color:color-mix(in srgb,var(--fg,#1e293b) 55%,transparent)!important;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis
}
/* The quiet row that opens the rest. */
#paperussAiDrawer .paperuss-ai-quick-more[hidden]{
  display:none!important
}
#paperussAiDrawer .paperuss-ai-quick-more{
  display:flex!important;
  flex-direction:column!important;
  gap:6px!important
}
#paperussAiDrawer .paperuss-ai-quick-toggle{
  display:flex!important;
  align-items:center!important;
  justify-content:center!important;
  gap:5px!important;
  width:100%!important;
  min-height:34px!important;
  height:34px!important;
  margin:0!important;
  padding:0 10px!important;
  border:none!important;
  border-radius:9px!important;
  background:transparent!important;
  color:color-mix(in srgb,var(--fg,#1e293b) 62%,transparent)!important;
  font-size:10.5px!important;
  font-weight:650!important;
  cursor:pointer!important
}
#paperussAiDrawer .paperuss-ai-quick-toggle:hover{
  background:color-mix(in srgb,#7c5ce6 7%,transparent)!important
}
#paperussAiDrawer .paperuss-ai-quick-toggle svg,
#paperussAiDrawer .paperuss-ai-quick-toggle i{
  width:13px!important;
  height:13px!important;
  margin:0!important;
  transition:transform .15s ease!important
}
#paperussAiDrawer .paperuss-ai-quick-toggle.open svg,
#paperussAiDrawer .paperuss-ai-quick-toggle.open i{
  transform:rotate(180deg)!important
}
`;
  css = css.trimEnd() + "\n" + block;
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: appended P50 block");
}
