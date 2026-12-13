const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const bundle = fs.readFileSync(path.join(__dirname, "..", "assets", "bundle-10.js"), "latin1");
const css = fs.readFileSync(path.join(__dirname, "..", "assets", "paperuss-docs.css"), "latin1");

test("workspace dashboard is installed as the post-boot launch experience", () => {
  const render = bundle.indexOf("await v4563BootStep('renderCoreUi'");
  const dashboard = bundle.indexOf("await v4563BootStep('installWorkspaceDashboard'");
  assert.ok(render >= 0 && dashboard > render, "dashboard waits until the app shell is rendered");
  assert.match(bundle, /function paperussDashboardInstall\(\)/);
  assert.match(bundle, /window\._paperussWorkspaceDashboard=api/);
  assert.match(bundle, /home\.addEventListener\("click",open\)/);
});

test("dashboard summarizes live workspace data and routes its primary actions", () => {
  assert.match(bundle, /window\._paperussCanopyApp\?\.getNotes\?\.\(\)/);
  assert.match(bundle, /window\._paperussTasks\?\.list\?\.\(\)/);
  assert.match(bundle, /window\._paperussProjects\?\.list\?\.\(\)/);
  assert.match(bundle, /window\.calendarEvents/);
  for (const action of ["new", "ai", "tasks", "calendar", "library"]) {
    assert.ok(bundle.includes(`data-dash-action=\\"${action}\\"`) || bundle.includes(`data-dash-action="${action}"`), `missing dashboard action: ${action}`);
  }
  assert.match(bundle, /data-dash-note/);
  // A recent note always opens in the notes workspace, whatever view is open.
  assert.match(bundle, /window\.selectNote\?\.\(noteId\)/);
  assert.match(bundle, /\.nav-btn\[data-filter="all"\]/);
  assert.match(bundle, /data-dash-music="play"/);
  assert.match(bundle, /window\.paperussZenPlaylist/);
  assert.match(bundle, /p\?\.togglePlay\?\.\(\)/);
  assert.match(bundle, /data-dash-music="open"/);
  assert.match(bundle, /data-dash-update="check"/);
  assert.match(bundle, /data-dash-update="apply"/);
  assert.match(bundle, /checkForPwaUpdate\(true\)/);
  assert.match(bundle, /paperussApplyPwaUpdateNow\(\)/);
  assert.match(bundle, /A new version is downloaded and ready/);
  assert.match(bundle, /accentForTrack\?\.\(t\)/);
  assert.match(bundle, /setInterval\(\(\)=>\{syncMusicCard\(\);syncUpdateCard\(\)\},900\)/);
  assert.match(css, /\.ap-dash-shell:before/);
  assert.match(css, /\.ap-dashboard\.ap-dash-audio-active \.ap-dash-shell:before/);
  assert.match(css, /@keyframes apDashMeshDrift/);
  assert.match(css, /\.ap-dash-music-card/);
  assert.match(css, /\.ap-dash-music-card\{position:fixed/);
  assert.match(css, /bottom:calc\(14px \+ env\(safe-area-inset-bottom/);
  assert.match(css, /\.ap-dash-main\{padding-bottom:145px\}/);
  assert.match(css, /body\.ap-dashboard-open #paperussButterflaiCompanion\{display:none!important/);
});

test("dashboard has responsive editorial styling and a reduced-motion fallback", () => {
  assert.match(css, /\.ap-dashboard\.is-open/);
  assert.match(css, /\.ap-dash-welcome/);
  assert.match(css, /@media\(max-width:760px\)/);
  assert.match(css, /@media\(min-width:761px\) and \(max-width:1100px\)/);
  assert.match(css, /orientation:landscape/);
  assert.match(css, /pointer:coarse/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(css, /@media screen and \(pointer:coarse\) and \(min-width:700px\)/);
  assert.match(css, /#apWorkspaceDashboard\{font-size:clamp\(16px,2\.38095vw,20px\)\}/);
  assert.match(css, /#apWorkspaceDashboard button,#apWorkspaceDashboard \[role="tab"\],#apWorkspaceDashboard select,#apWorkspaceDashboard summary\{min-height:2\.5rem\}/);
  assert.match(css, /@keyframes apDashRise/);
  assert.match(css, /@keyframes apDashBreath/);
  assert.match(css, /:focus-visible/);
  assert.match(bundle, /performance\.now\(\),duration=640/);
});
