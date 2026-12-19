/* P106 - Hearth embers and glow on the left and right of the canvas.

   The Hearth living canvas effect spawns embers in the centre. Move the two
   ember clusters and the two warm glows to the left and right edges so the
   centre stays open.

   Idempotent, latin1. Replaces two blocks in assets/bundle-10.js and keeps
   the existing line endings. */
const fs = require("fs");
const path = require("path");

const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");
const js = fs.readFileSync(jsFile, "latin1");
const EOL = js.includes("\r\r\n") ? "\r\r\n" : js.includes("\r\n") ? "\r\n" : "\n";
const join = (lines) => lines.join(EOL);

const oldSpawn = join([
  '      } else if (activeFx === "hearth") {',
  '        for (let i = 0; i < 40; i++) {',
  '          this.particles.push({',
  '            x: (w * 0.5) + (Math.random() * w * 0.6 - w * 0.3),',
  '            y: h + Math.random() * 40,'
]);
const newSpawn = join([
  '      } else if (activeFx === "hearth") {',
  '        for (let i = 0; i < 40; i++) {',
  '          const side = i % 2 ? "right" : "left";',
  '          this.particles.push({',
  '            side,',
  '            x: side === "left" ? Math.random() * w * 0.22 : (w * 0.78) + Math.random() * (w * 0.22),',
  '            y: h + Math.random() * 40,'
]);

const oldFrame = join([
  '      } else if (activeFx === "hearth") {',
  '        const grad = ctx.createRadialGradient(w/2, h, h*0.2, w/2, h, h*0.85);',
  '        grad.addColorStop(0, "rgba(245, 158, 11, 0.12)");',
  '        grad.addColorStop(1, "transparent");',
  '        ctx.fillStyle = grad;',
  '        ctx.fillRect(0, 0, w, h);',
  '',
  '        this.particles.forEach(p => {',
  '          p.y += p.speedY;',
  '          p.x += p.speedX;',
  '          p.alpha -= p.decay;',
  '          if (p.alpha <= 0 || p.y < 0) {',
  '            p.y = h + 10;',
  '            p.x = (w * 0.5) + (Math.random() * w * 0.6 - w * 0.3);',
  '            p.alpha = 0.2 + Math.random() * 0.6;',
  '          }'
]);
const newFrame = join([
  '      } else if (activeFx === "hearth") {',
  '        [w * 0.1, w * 0.9].forEach(cx => {',
  '          const grad = ctx.createRadialGradient(cx, h, h*0.2, cx, h, h*0.55);',
  '          grad.addColorStop(0, "rgba(245, 158, 11, 0.12)");',
  '          grad.addColorStop(1, "transparent");',
  '          ctx.fillStyle = grad;',
  '          ctx.fillRect(0, 0, w, h);',
  '        });',
  '',
  '        this.particles.forEach(p => {',
  '          p.y += p.speedY;',
  '          p.x += p.speedX;',
  '          p.alpha -= p.decay;',
  '          if (p.alpha <= 0 || p.y < 0) {',
  '            p.y = h + 10;',
  '            p.x = p.side === "left" ? Math.random() * w * 0.22 : (w * 0.78) + Math.random() * (w * 0.22);',
  '            p.alpha = 0.2 + Math.random() * 0.6;',
  '          }'
]);

if (js.includes(newSpawn) && js.includes(newFrame)) {
  console.log("P106 already current: 0 edit(s)");
  process.exit(0);
}
if (js.split(oldSpawn).length !== 2) throw new Error("P106 expected one hearth spawn block");
if (js.split(oldFrame).length !== 2) throw new Error("P106 expected one hearth render block");

let next = js.replace(oldSpawn, newSpawn).replace(oldFrame, newFrame);
fs.writeFileSync(jsFile, next, "latin1");
console.log("P106 rewritten: hearth embers and glow on left and right.");
