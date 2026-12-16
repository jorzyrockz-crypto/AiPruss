const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

// A phone refresh must land on the workspace home and must never paint the
// All Notes list first. These checks pin the early guard and the boot order.

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "PapeRuss-v60.1.0-tablet-edition.html"), "utf8");
const BUNDLE = fs.readFileSync(path.join(ROOT, "assets", "bundle-10.js"), "utf8");

test("P86 the phone boot curtain is set before the stylesheets and scripts", () => {
  const guardAt = HTML.indexOf('id="paperuss-phone-home-first"');
  assert.ok(guardAt > 0, "missing the phone home guard");
  const cssAt = HTML.indexOf('id="paperuss-consolidated-styles-link"');
  const jsAt = HTML.indexOf('src="assets/bundle-10.js');
  assert.ok(guardAt < cssAt, "the guard must run before the main stylesheet");
  assert.ok(guardAt < jsAt, "the guard must run before the app bundle");
  assert.match(HTML, /matchMedia\("\(max-width:640px\)"\)/);
  assert.match(HTML, /classList\.add\("phone-boot-home"\)/);
  assert.match(HTML, /setTimeout\(function \(\) \{ try \{ root\.classList\.remove\("phone-boot-home"\); \} catch \(_\) \{\} \}, 9000\)/);
});

test("P86 the curtain hides every app shell node except the home on a phone", () => {
  const style = HTML.slice(HTML.indexOf('id="paperuss-phone-home-first-style"'));
  assert.match(style, /@media \(max-width:640px\)\{/);
  assert.match(style, /html\.phone-boot-home body > :not\(#apWorkspaceDashboard\):not\(script\):not\(style\):not\(link\)\{visibility:hidden!important\}/);
});

test("P86 the home lifts the curtain on open and close", () => {
  const open = BUNDLE.slice(BUNDLE.indexOf("P86 - the home is on screen") - 60, BUNDLE.indexOf("P86 - the home is on screen") + 220);
  assert.match(open, /try\{document\.documentElement\.classList\.remove\("phone-boot-home"\)\}catch\(_\)\{\}/);
  const close = BUNDLE.slice(BUNDLE.indexOf("P86 - a closed home also lifts") - 60, BUNDLE.indexOf("P86 - a closed home also lifts") + 200);
  assert.match(close, /document\.body\.classList\.remove\("ap-dashboard-open"\)/);
  assert.match(close, /try\{document\.documentElement\.classList\.remove\("phone-boot-home"\)\}catch\(_\)\{\}/);
});

test("P86 the phone boot opens the workspace home, not only the notes list", () => {
  const start = BUNDLE.indexOf("P86 - the first phone screen is the workspace home");
  assert.ok(start > 0, "missing the phone boot home open");
  const block = BUNDLE.slice(BUNDLE.indexOf("await v4563BootStep('phoneBootView'"), start + 500);
  assert.match(block, /showMobileList\(\);/);
  assert.match(block, /var phoneHome=window\._paperussWorkspaceDashboard;/);
  assert.match(block, /if\(phoneHome&&typeof phoneHome\.open==="function"\)phoneHome\.open\(\);/);
  assert.ok(block.indexOf("phoneHome.open()") > block.indexOf("showMobileList()"), "the list is set behind the home");
});

test("P86 a restored phone page opens the home and a failed boot drops the curtain", () => {
  assert.match(BUNDLE, /P86 - a phone page restored from the back-forward cache opens the home\./);
  assert.match(BUNDLE, /window\.addEventListener\("pageshow",function\(event\)\{if\(!event\.persisted\|\|window\.innerWidth>640\)return;var home=window\._paperussWorkspaceDashboard;if\(home&&typeof home\.open==="function"\)home\.open\(\);\}\);/);
  assert.match(BUNDLE, /function v45541FatalBoot\(err\)\{\/\* P86 - a failed boot never keeps the phone boot curtain\. \*\/try\{document\.documentElement\.classList\.remove\("phone-boot-home"\)\}catch\(_\)\{\}/);
});
