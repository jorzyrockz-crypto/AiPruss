/* P86 - a phone refresh lands on the workspace home, never the all notes view.
   The boot painted the app shell (the All Notes list) until the home opened
   over it, and phoneBootView asked for the notes list as the phone start
   screen. The shell now waits hidden on a phone until the home opens, the
   phone boot opens the home, a page restored from the back-forward cache
   opens the home again, and a failed boot or a 9 s failsafe drops the
   curtain. Idempotent. */
const fs = require("fs");
const HTML = "PapeRuss-v60.1.0-tablet-edition.html";
const JS = "assets/bundle-10.js";

let html = fs.readFileSync(HTML, "latin1");
let js = fs.readFileSync(JS, "latin1");
let changed = false;

/* 1. The early guard. It sits before the stylesheets and the scripts so the
   first paint on a phone cannot show the list. */
if (!html.includes("paperuss-phone-home-first")) {
  const guard = [
    '  <!-- P86 - a phone enters through the workspace home. The shell stays hidden until the home is open, so the all notes view never paints first. -->',
    '  <script id="paperuss-phone-home-first">',
    '  (function () {',
    '    try {',
    '      var mq = window.matchMedia && window.matchMedia("(max-width:640px)");',
    '      if (!mq || !mq.matches) return;',
    '      var root = document.documentElement;',
    '      root.classList.add("phone-boot-home");',
    '      setTimeout(function () { try { root.classList.remove("phone-boot-home"); } catch (_) {} }, 9000);',
    '    } catch (_) {}',
    '  })();',
    '  </script>',
    '  <style id="paperuss-phone-home-first-style">',
    '  @media (max-width:640px){',
    '    html.phone-boot-home body > :not(#apWorkspaceDashboard):not(script):not(style):not(link){visibility:hidden!important}',
    '  }',
    '  </style>',
  ].join("\n");

  const vp = html.match(/<meta name="viewport"[^>]*>/);
  if (!vp) {
    console.error("html: viewport meta not found");
    process.exit(1);
  }
  const lineEnd = html.indexOf("\n", vp.index + vp[0].length);
  if (lineEnd < 0) {
    console.error("html: viewport line end not found");
    process.exit(1);
  }
  const at = lineEnd + 1;
  html = html.slice(0, at) + guard + "\n" + html.slice(at);
  changed = true;
}

/* 2. The home lifts the curtain when it opens, and when it closes. */
const openAnchor = "const open=()=>{if(!panel)return;paperussDashRememberFocus();";
if (!js.includes("P86 - the home is on screen")) {
  if (!js.includes(openAnchor)) {
    console.error("js: home open anchor not found");
    process.exit(1);
  }
  js = js.replace(
    openAnchor,
    "const open=()=>{if(!panel)return;/* P86 - the home is on screen: lift the phone boot curtain. */" +
      'try{document.documentElement.classList.remove("phone-boot-home")}catch(_){}paperussDashRememberFocus();'
  );
  changed = true;
}

const closeAnchor = 'document.body.classList.remove("ap-dashboard-open");if(playerSyncTimer)';
if (!js.includes("P86 - a closed home also lifts")) {
  if (!js.includes(closeAnchor)) {
    console.error("js: home close anchor not found");
    process.exit(1);
  }
  js = js.replace(
    closeAnchor,
    'document.body.classList.remove("ap-dashboard-open");/* P86 - a closed home also lifts the boot curtain. */' +
      'try{document.documentElement.classList.remove("phone-boot-home")}catch(_){}if(playerSyncTimer)'
  );
  changed = true;
}

/* 3. A phone page restored from the back-forward cache does not run boot again. */
const apiAnchor = "const api={open,close,refresh:show};window._paperussWorkspaceDashboard=api;";
if (!js.includes("P86 - a phone page restored from the back-forward cache")) {
  if (!js.includes(apiAnchor)) {
    console.error("js: dashboard api anchor not found");
    process.exit(1);
  }
  js = js.replace(
    apiAnchor,
    apiAnchor +
      '\n    /* P86 - a phone page restored from the back-forward cache opens the home. */\n' +
      '    window.addEventListener("pageshow",function(event){if(!event.persisted||window.innerWidth>640)return;var home=window._paperussWorkspaceDashboard;if(home&&typeof home.open==="function")home.open();});'
  );
  changed = true;
}

/* 4. The phone boot opens the home instead of stopping at the notes list. */
const bootOld = [
  "    // A phone starts on its notes list; no resize event fires at startup.",
  "    await v4563BootStep('phoneBootView',()=>{",
  '      if(window.innerWidth<=640&&typeof showMobileList==="function")showMobileList();',
].join("\n");
const bootNew = [
  "    // P86 - a phone starts on the workspace home; the notes list waits behind",
  "    // it as the screen that a closed home returns to.",
  "    await v4563BootStep('phoneBootView',()=>{",
  "      if(window.innerWidth<=640){",
  '        if(typeof showMobileList==="function")showMobileList();',
  "        /* P86 - the first phone screen is the workspace home, never the list. */",
  "        var phoneHome=window._paperussWorkspaceDashboard;",
  '        if(phoneHome&&typeof phoneHome.open==="function")phoneHome.open();',
  '        try{document.documentElement.classList.remove("phone-boot-home")}catch(_){}',
  "      }",
].join("\n");
if (!js.includes("P86 - the first phone screen is the workspace home")) {
  if (!js.includes(bootOld)) {
    console.error("js: phoneBootView block not found");
    process.exit(1);
  }
  js = js.replace(bootOld, bootNew);
  changed = true;
}

/* 5. A failed boot never keeps the curtain up. */
const fatalAnchor = "function v45541FatalBoot(err){";
if (!js.includes("P86 - a failed boot never keeps")) {
  if (!js.includes(fatalAnchor)) {
    console.error("js: fatal boot anchor not found");
    process.exit(1);
  }
  js = js.replace(
    fatalAnchor,
    fatalAnchor +
      '/* P86 - a failed boot never keeps the phone boot curtain. */try{document.documentElement.classList.remove("phone-boot-home")}catch(_){}'
  );
  changed = true;
}

if (html !== fs.readFileSync(HTML, "latin1")) fs.writeFileSync(HTML, html, "latin1");
if (js !== fs.readFileSync(JS, "latin1")) fs.writeFileSync(JS, js, "latin1");
console.log(changed ? "P86 applied: a phone refresh lands on the workspace home" : "P86 already applied");
