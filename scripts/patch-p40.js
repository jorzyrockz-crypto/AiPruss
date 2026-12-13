/* P40 - ButterflAI on a phone: a half sheet that pushes the editor up. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";
const JS = "assets/bundle-13.js";

const cssBlock = `
/* ========================================================
   P40 - BUTTERFLAI ON A PHONE: A HALF SHEET THAT PUSHES THE EDITOR
   The drawer opened as a 374x640 desktop card at the bottom right, so the
   page showed through a 196px strip above it and an 8px gap below. On a
   phone it now rises from the bottom as a half screen sheet and the editor
   ends where the sheet starts. The expand button still gives full screen,
   and the keyboard turns the sheet full height so the composer stays usable.
   ======================================================== */
@media (max-width:640px){
  /* 1. The half sheet: full width, bottom half, rounded top. */
  body.paperuss-ai-open #paperussAiDrawer.open:not(.expanded){
    left:0!important;right:0!important;bottom:0!important;top:auto!important;
    width:100%!important;max-width:100%!important;
    height:50dvh!important;min-height:0!important;max-height:50dvh!important;
    border:0!important;border-top:1px solid var(--paperuss-ai-line,var(--border))!important;
    border-radius:22px 22px 0 0!important;
    box-shadow:0 -12px 36px rgba(0,0,0,.18)!important;
    transform:none!important;opacity:1!important;pointer-events:auto!important
  }
  /* A grab handle marks the sheet edge. The head cannot hold it, so the
     drawer paints it above the header. */
  body.paperuss-ai-open #paperussAiDrawer.open:not(.expanded)::after{
    content:"";position:absolute;top:7px;left:50%;transform:translateX(-50%);
    width:38px;height:4px;border-radius:99px;background:var(--border);
    z-index:5;pointer-events:none
  }
  body.paperuss-ai-open #paperussAiDrawer.open:not(.expanded) .paperuss-ai-head{
    padding-top:16px!important
  }
  /* 2. Thumb-sized head buttons and a readable composer. */
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-head-btn{
    width:40px!important;min-width:40px!important;height:40px!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-messages{
    padding-left:14px!important;padding-right:14px!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-composer{
    padding-left:12px!important;padding-right:12px!important;
    padding-bottom:calc(10px + env(safe-area-inset-bottom,0px))!important
  }
  body.paperuss-ai-open #paperussAiDrawer #paperussAiPrompt{
    font-size:16px!important
  }
  body.paperuss-ai-open #paperussAiDrawer .paperuss-ai-send{
    width:44px!important;min-width:44px!important;height:44px!important
  }
  /* 3. The editor ends where the sheet starts, with no gap and no overlap. */
  body.paperuss-ai-open:has(#paperussAiDrawer.open:not(.expanded)) #editor.mobile-show{
    height:calc(50dvh - 54px - max(0px, var(--paperuss-sat, 0px)))!important
  }
  /* 4. Typing needs the room: the sheet takes the screen and the editor
        waits behind it. */
  body.virtual-keyboard-open.paperuss-ai-open #paperussAiDrawer.open:not(.expanded){
    height:max(0px, calc(100dvh - var(--tablet-kb-offset, 0px)))!important;
    max-height:max(0px, calc(100dvh - var(--tablet-kb-offset, 0px)))!important
  }
  body.virtual-keyboard-open.paperuss-ai-open:has(#paperussAiDrawer.open:not(.expanded)) #editor.mobile-show{
    height:calc(54px + max(0px, var(--paperuss-sat, 0px)))!important;
    opacity:0!important;pointer-events:none!important
  }
}
`;

let css = fs.readFileSync(CSS, "latin1");
if (css.includes("P40 - BUTTERFLAI ON A PHONE")) {
  console.log("css: already patched");
} else {
  fs.writeFileSync(CSS, css + cssBlock, "latin1");
  console.log("css: appended P40 block");
}

/* A phone opens the sheet with the keyboard down. The prompt takes focus
   only on a wide screen, where a keyboard does not eat the other half. */
let js = fs.readFileSync(JS, "latin1");
const oldFocus = 'd.querySelector("#paperussAiPrompt")?.focus();';
const newFocus = 'if (window.innerWidth > 640) d.querySelector("#paperussAiPrompt")?.focus();';
if (js.includes(oldFocus)) {
  js = js.split(oldFocus).join(newFocus);
  fs.writeFileSync(JS, js, "latin1");
  console.log("js: prompt focus is desktop-only");
} else {
  console.log("js: focus line not found or already guarded");
}
