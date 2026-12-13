/* P41 - ButterflAI is a panel on top of the editor on a phone.
   The editor keeps its full height and the sheet covers its lower half.
   Old P40 pushed the editor up to 368px and left an empty strip. */
const fs = require("fs");

const CSS = "assets/paperuss-docs.css";

const oldRule = `  /* 3. The editor ends where the sheet starts, with no gap and no overlap. */
  body.paperuss-ai-open:has(#paperussAiDrawer.open:not(.expanded)) #editor.mobile-show{
    height:calc(50dvh - 54px - max(0px, var(--paperuss-sat, 0px)))!important
  }`;

const newRule = `  /* 3. The sheet is a panel on top of the editor: the editor keeps its full
        height and the sheet covers its lower half. */
  body.paperuss-ai-open:has(#paperussAiDrawer.open:not(.expanded)) #editor.mobile-show{
    height:calc(100dvh - 54px - max(0px, var(--paperuss-sat, 0px)))!important
  }
  /* The caret can still scroll up out from behind the sheet. */
  body.paperuss-ai-open:has(#paperussAiDrawer.open:not(.expanded)) #editor.mobile-show #editorScrollContainer{
    scroll-padding-bottom:50dvh!important
  }`;

const oldKb = `  body.virtual-keyboard-open.paperuss-ai-open #paperussAiDrawer.open:not(.expanded){
    height:max(0px, calc(100dvh - var(--tablet-kb-offset, 0px)))!important;
    max-height:max(0px, calc(100dvh - var(--tablet-kb-offset, 0px)))!important
  }
  body.virtual-keyboard-open.paperuss-ai-open:has(#paperussAiDrawer.open:not(.expanded)) #editor.mobile-show{
    height:calc(54px + max(0px, var(--paperuss-sat, 0px)))!important;
    opacity:0!important;pointer-events:none!important
  }`;

const newKb = `  /* 4. The keyboard belongs to the prompt, not to the note: the sheet goes
        full height only while the prompt has focus, so typing in the note
        keeps the sheet at half. */
  body.virtual-keyboard-open.paperuss-ai-open:has(#paperussAiPrompt:focus) #paperussAiDrawer.open:not(.expanded){
    height:max(0px, calc(100dvh - var(--tablet-kb-offset, 0px)))!important;
    max-height:max(0px, calc(100dvh - var(--tablet-kb-offset, 0px)))!important
  }
  body.virtual-keyboard-open.paperuss-ai-open:has(#paperussAiPrompt:focus) #editor.mobile-show{
    opacity:0!important;pointer-events:none!important
  }`;

let css = fs.readFileSync(CSS, "latin1");
if (css.includes("The sheet is a panel on top of the editor")) {
  console.log("css: already patched");
} else {
  if (!css.includes(oldRule)) {
    console.log("css: P40 editor rule not found");
  }
  css = css.replace(oldRule, newRule);
  if (css.includes(oldKb)) {
    css = css.replace(oldKb, newKb);
  } else {
    console.log("css: P40 keyboard block not found");
  }
  fs.writeFileSync(CSS, css, "latin1");
  console.log("css: P41 applied, editor keeps full height");
}
