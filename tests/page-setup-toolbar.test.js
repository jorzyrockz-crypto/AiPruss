const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// The app ships as a browser bundle rather than importable modules, and this
// sandbox has no browser engine. The bar's behaviour is therefore asserted on
// the source it actually runs, plus the cascade as written — both of which have
// already failed silently once (see "retirement" below).

const ROOT = path.join(__dirname, "..");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "utf8");
const CSS = fs.readFileSync(path.join(ROOT, "assets", "paperuss-docs.css"), "utf8");
const SHELL = fs.readFileSync(path.join(ROOT, "PapeRuss-v60.1.0-tablet-edition.html"), "utf8");

function moduleSource() {
  const start = BUNDLE.indexOf("  // src/js/components/PrintSetupToolbar.js");
  const end = BUNDLE.indexOf("  window._paperussPrintSetup = {", start);
  assert.ok(start >= 0 && end > start, "could not locate the page setup toolbar module");
  return BUNDLE.slice(start, end);
}

function bindSource() {
  const start = BUNDLE.indexOf("  function bindPrintSetupToolbar() {");
  const end = BUNDLE.indexOf("  window._paperussPrintSetup", start);
  return BUNDLE.slice(start, end);
}

// ---------------------------------------------------------------- opening ---

test("the bar does not open itself on bind", () => {
  const bind = bindSource();
  assert.match(bind, /syncPrintSetupLauncher\(\);\s*\}\s*$/m);
  // No auto-show path: an arrival must be a click, not a layout change.
  assert.doesNotMatch(bind, /showPrintSetupToolbar\(/, "bind must not show the toolbar unprompted");
  assert.doesNotMatch(bind, /togglePrintSetupToolbar\(\)(?!;)/, "bind must not toggle on its own");
});

test("the settings button is what opens it", () => {
  const bind = bindSource();
  const button = bind.slice(bind.indexOf('document.getElementById("openPrintRibbonModalBtn")'));
  assert.match(button, /onclick\s*=\s*\(\)\s*=>\s*\{[\s\S]*togglePrintSetupToolbar\(\)/);
});

test("only the launcher click opens the bar", () => {
  const mod = moduleSource();
  const callers = [...mod.matchAll(/showPrintSetupToolbar\(/g)].length;
  const toggles = [...mod.matchAll(/togglePrintSetupToolbar\(/g)].length;
  assert.ok(callers >= 1 && toggles >= 1);
  // hide/show are exposed for the app, but nothing schedules a show.
  assert.doesNotMatch(mod, /setTimeout\([^)]*showPrintSetupToolbar/);
  assert.doesNotMatch(mod, /requestAnimationFrame\([^)]*showPrintSetupToolbar/);
});

// --------------------------------------------------------------- closing ---

test("leaving print layout closes an open bar instead of opening one", () => {
  const bind = bindSource();
  assert.match(bind, /if \(isPrintSetupOpen\(\) && !applicable\(\)\) hidePrintSetupToolbar\(\)/);
  assert.doesNotMatch(bind, /if \(applicable\(\)\)\s*showPrintSetupToolbar/);
});

test("the launcher reports whether the bar is open", () => {
  const mod = moduleSource();
  assert.match(mod, /function syncPrintSetupLauncher\(\)/);
  assert.match(mod, /setAttribute\("aria-pressed", open \? "true" : "false"\)/);
  // It is driven from the bar itself, so every close path is covered.
  const hide = mod.slice(mod.indexOf("function hidePrintSetupToolbar()"));
  assert.match(hide.slice(0, 400), /syncPrintSetupLauncher\(\)/);
});

// ------------------------------------------------------------------- icon ---

test("the launcher uses a page-with-gear glyph, not the settings icon", () => {
  const inline = SHELL.slice(
    SHELL.indexOf('<script id="paperuss-declutter-toggles-script">'),
    SHELL.indexOf("</script>", SHELL.indexOf('<script id="paperuss-declutter-toggles-script">')),
  );
  assert.doesNotMatch(inline, /data-lucide="settings"/, "the chevron-into-registry icon is what confused it with app settings");
  assert.match(inline, /paperuss-page-setup-glyph/);
  // A document silhouette plus a gear, so the two meanings stay separable.
  assert.match(inline, /M15 2H6a2 2 0 0 0-2 2v16/, "sheet outline");
  assert.match(inline, /<circle cx="11\.4" cy="14\.2"/, "gear hub");
});

test("the glyph is inline svg, so it cannot fail to resolve", () => {
  const inline = SHELL.slice(
    SHELL.indexOf('<script id="paperuss-declutter-toggles-script">'),
    SHELL.indexOf("</script>", SHELL.indexOf('<script id="paperuss-declutter-toggles-script">')),
  );
  assert.doesNotMatch(inline, /data-lucide=/, "a registry lookup here would blank the button on a partial load");
});

// ------------------------------------------------------- ribbon retirement ---

test("the retired inline row is hidden by state, not by specificity", () => {
  assert.match(BUNDLE, /classList\.add\("is-retired"\)/);
  assert.match(CSS, /#printRibbon\.is-retired|\.print-ribbon\.is-retired/);
});

test("every rule that shows the row respects the retired state", () => {
  // Strip comments, then look at selectors of rules that set display:flex.
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  const stripped = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
  let m;
  while ((m = re.exec(stripped))) rules.push({ sel: m[1].trim(), body: m[2] });
  const enablers = rules.filter((r) => /print-ribbon|printRibbon/.test(r.sel) && /display\s*:\s*flex/.test(r.body));
  assert.ok(enablers.length >= 4, `expected the isolation layers, found ${enablers.length}`);
  const offenders = [];
  for (const rule of enablers) {
    for (const member of rule.sel.split(",")) {
      if (/print-ribbon|printRibbon/.test(member) && !/is-retired/.test(member)) offenders.push(member.trim());
    }
  }
  assert.deepEqual(offenders, [], "these would turn a retired row back on");
});

test("the losing specificity rule is gone", () => {
  assert.doesNotMatch(CSS, /#printRibbon:not\(\.in-modal\)/);
});

test("the cache token was bumped with the assets", () => {
  const tokens = [...SHELL.matchAll(/assets\/(paperuss-docs\.css|bundle-10\.js|bundle-13\.js)\?v=(\d+)/g)].map((x) => x[2]);
  assert.equal(tokens.length, 3);
  assert.equal(new Set(tokens).size, 1, "the three assets move together");
  assert.ok(Number(tokens[0]) >= 6241, "assets changed, so the token must move");
});
