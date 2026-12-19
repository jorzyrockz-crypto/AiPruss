/* P109 - enhance the Christmas and Starfield living canvas effects.

   Christmas: more snow (soft far flakes and larger near flakes with a halo),
   and 14 twinkling four-point star glints in gold, red and ice blue.
   Starfield: 140 stars instead of 65, a faint cool sky tint, bright stars
   with a halo and four-point glint, and slow drift. Cyberpunk stays as is.

   Idempotent, latin1. Keeps the existing line endings. */
const fs = require("fs");
const path = require("path");

const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");
const js = fs.readFileSync(jsFile, "latin1");
const EOL = js.includes("\r\r\n") ? "\r\r\n" : js.includes("\r\n") ? "\r\n" : "\n";
const join = (lines) => lines.join(EOL);

/* ---- createParticles: Starfield / cyberpunk ---- */
const starSpawnOld = join([
  '      } else if (activeFx === "cyberpunk" || activeFx === "stars") {',
  "        for (let i = 0; i < 65; i++) {",
  "          this.particles.push({",
  "            x: Math.random() * w,",
  "            y: Math.random() * h,",
  "            size: 0.8 + Math.random() * 1.8,",
  "            alpha: Math.random(),",
  "            pulse: 0.01 + Math.random() * 0.025,",
  '            color: activeFx === "cyberpunk" ? (Math.random() < 0.5 ? "#06b6d4" : "#ec4899") : "#ffffff"',
  "          });",
  "        }"
]);
const starSpawnNew = join([
  '      } else if (activeFx === "cyberpunk" || activeFx === "stars") {',
  '        const starCount = activeFx === "stars" ? 140 : 65;',
  "        for (let i = 0; i < starCount; i++) {",
  '          if (activeFx === "stars") {',
  "            const bright = i < 14;",
  "            this.particles.push({",
  "              x: Math.random() * w,",
  "              y: Math.random() * h,",
  "              bright,",
  "              size: bright ? 1.6 + Math.random() * 1.4 : 0.5 + Math.random() * 1.4,",
  "              alpha: 0.35 + Math.random() * 0.65,",
  "              pulse: (bright ? 0.006 + Math.random() * 0.012 : 0.012 + Math.random() * 0.03) * (Math.random() < 0.5 ? -1 : 1),",
  "              speedX: (Math.random() - 0.5) * 0.06,",
  "              speedY: (Math.random() - 0.5) * 0.04,",
  '              color: Math.random() < 0.7 ? "255, 255, 255" : (Math.random() < 0.5 ? "191, 219, 254" : "254, 240, 199")',
  "            });",
  "          } else {",
  "            this.particles.push({",
  "              x: Math.random() * w,",
  "              y: Math.random() * h,",
  "              size: 0.8 + Math.random() * 1.8,",
  "              alpha: Math.random(),",
  "              pulse: 0.01 + Math.random() * 0.025,",
  '              color: Math.random() < 0.5 ? "#06b6d4" : "#ec4899"',
  "            });",
  "          }",
  "        }"
]);

/* ---- createParticles: Christmas ---- */
const xmasSpawnOld = join([
  '      } else if (activeFx === "christmas") {',
  "        for (let i = 0; i < 45; i++) {",
  "          const sparkle = i < 9;",
  "          this.particles.push({",
  "            x: Math.random() * w,",
  "            y: Math.random() * h,",
  "            sparkle,",
  "            size: sparkle ? 1.2 + Math.random() * 1.8 : 1.6 + Math.random() * 2.8,",
  "            speedY: sparkle ? 0 : 0.6 + Math.random() * 1.4,",
  "            swing: 8 + Math.random() * 18,",
  "            angle: Math.random() * Math.PI * 2,",
  "            alpha: sparkle ? 0.15 + Math.random() * 0.4 : 0.35 + Math.random() * 0.45,",
  "            pulse: (Math.random() < 0.5 ? -1 : 1) * (0.012 + Math.random() * 0.012),",
  '            color: sparkle ? (Math.random() < 0.5 ? "251, 191, 36" : "248, 113, 113") : "255, 255, 255"',
  "          });",
  "        }"
]);
const xmasSpawnNew = join([
  '      } else if (activeFx === "christmas") {',
  '        const flakeColors = ["255, 255, 255", "224, 242, 254", "254, 240, 199"];',
  "        for (let i = 0; i < 60; i++) {",
  "          const star = i < 14;",
  "          const near = !star && i < 24;",
  '          const starColors = ["251, 191, 36", "248, 113, 113", "191, 219, 254"];',
  "          this.particles.push({",
  "            x: Math.random() * w,",
  "            y: Math.random() * h,",
  "            star,",
  "            near,",
  "            size: star ? 1.6 + Math.random() * 2 : (near ? 3.2 + Math.random() * 2.6 : 1.4 + Math.random() * 2.2),",
  "            speedY: star ? 0 : (near ? 1.1 + Math.random() * 1.3 : 0.5 + Math.random() * 1.1),",
  "            swing: 8 + Math.random() * 20,",
  "            angle: Math.random() * Math.PI * 2,",
  "            alpha: star ? 0.4 + Math.random() * 0.4 : (near ? 0.12 + Math.random() * 0.16 : 0.4 + Math.random() * 0.45),",
  "            pulse: (Math.random() < 0.5 ? -1 : 1) * (0.012 + Math.random() * 0.014),",
  "            color: star ? starColors[i % starColors.length] : flakeColors[i % flakeColors.length]",
  "          });",
  "        }"
]);

/* ---- renderFrame: Starfield / cyberpunk ---- */
const starFrameOld = join([
  '      } else if (activeFx === "cyberpunk" || activeFx === "stars") {',
  "        this.particles.forEach(p => {",
  "          p.alpha += p.pulse;",
  "          if (p.alpha > 1 || p.alpha < 0.1) p.pulse *= -1;",
  "          ctx.fillStyle = p.color ? `${p.color}${Math.round(Math.max(0.1, Math.min(0.9, p.alpha))*255).toString(16).padStart(2,'0')}` : `rgba(255, 255, 255, ${p.alpha})`;",
  "          ctx.beginPath();",
  "          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);",
  "          ctx.fill();",
  "        });"
]);
const starFrameNew = join([
  '      } else if (activeFx === "cyberpunk" || activeFx === "stars") {',
  '        if (activeFx === "stars") {',
  "          const sky = ctx.createLinearGradient(0, 0, w, h);",
  '          sky.addColorStop(0, "rgba(30, 58, 138, 0.10)");',
  '          sky.addColorStop(0.5, "rgba(76, 29, 149, 0.06)");',
  '          sky.addColorStop(1, "rgba(15, 23, 42, 0.08)");',
  "          ctx.fillStyle = sky;",
  "          ctx.fillRect(0, 0, w, h);",
  "        }",
  "        this.particles.forEach(p => {",
  '          if (activeFx === "stars") {',
  "            p.alpha += p.pulse;",
  "            if (p.alpha > 1) { p.alpha = 1; p.pulse *= -1; }",
  "            if (p.alpha < 0.08) { p.alpha = 0.08; p.pulse *= -1; }",
  "            p.x += p.speedX;",
  "            p.y += p.speedY;",
  "            if (p.x < -2) p.x = w + 2; else if (p.x > w + 2) p.x = -2;",
  "            if (p.y < -2) p.y = h + 2; else if (p.y > h + 2) p.y = -2;",
  "            if (p.bright) {",
  "              ctx.fillStyle = `rgba(${p.color}, ${p.alpha * 0.22})`;",
  "              ctx.beginPath();",
  "              ctx.arc(p.x, p.y, p.size * 3.2, 0, Math.PI * 2);",
  "              ctx.fill();",
  "              const arm = p.size * (3.5 + p.alpha * 3);",
  "              ctx.strokeStyle = `rgba(${p.color}, ${p.alpha * 0.7})`;",
  "              ctx.lineWidth = 0.9;",
  "              ctx.beginPath();",
  "              ctx.moveTo(p.x - arm, p.y);",
  "              ctx.lineTo(p.x + arm, p.y);",
  "              ctx.moveTo(p.x, p.y - arm);",
  "              ctx.lineTo(p.x, p.y + arm);",
  "              ctx.stroke();",
  "            }",
  "            ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;",
  "            ctx.beginPath();",
  "            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);",
  "            ctx.fill();",
  "          } else {",
  "            p.alpha += p.pulse;",
  "            if (p.alpha > 1 || p.alpha < 0.1) p.pulse *= -1;",
  "            ctx.fillStyle = `${p.color}${Math.round(Math.max(0.1, Math.min(0.9, p.alpha))*255).toString(16).padStart(2,'0')}`;",
  "            ctx.beginPath();",
  "            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);",
  "            ctx.fill();",
  "          }",
  "        });"
]);

/* ---- renderFrame: Christmas ---- */
const xmasFrameOld = join([
  '      } else if (activeFx === "christmas") {',
  "        this.particles.forEach(p => {",
  "          if (p.sparkle) {",
  "            p.alpha += p.pulse;",
  "            if (p.alpha > 0.7 || p.alpha < 0.15) p.pulse *= -1;",
  "            ctx.fillStyle = `rgba(${p.color}, ${Math.max(0.05, p.alpha)})`;",
  "            ctx.beginPath();",
  "            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);",
  "            ctx.fill();",
  "          } else {",
  "            p.y += p.speedY;",
  "            p.angle += 0.012;",
  "            if (p.y > h + 8) p.y = -8;",
  "            const x = p.x + Math.sin(p.angle) * p.swing;",
  "            ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;",
  "            ctx.beginPath();",
  "            ctx.arc(x, p.y, p.size, 0, Math.PI * 2);",
  "            ctx.fill();",
  "          }",
  "        });"
]);
const xmasFrameNew = join([
  '      } else if (activeFx === "christmas") {',
  "        this.particles.forEach(p => {",
  "          if (p.star) {",
  "            p.alpha += p.pulse;",
  "            if (p.alpha > 0.85 || p.alpha < 0.2) p.pulse *= -1;",
  "            const glow = Math.max(0.08, p.alpha);",
  "            const arm = p.size * 3.4;",
  "            ctx.strokeStyle = `rgba(${p.color}, ${glow})`;",
  "            ctx.lineWidth = 1.1;",
  "            ctx.beginPath();",
  "            ctx.moveTo(p.x - arm, p.y);",
  "            ctx.lineTo(p.x + arm, p.y);",
  "            ctx.moveTo(p.x, p.y - arm);",
  "            ctx.lineTo(p.x, p.y + arm);",
  "            ctx.stroke();",
  "            ctx.fillStyle = `rgba(255, 255, 255, ${glow})`;",
  "            ctx.beginPath();",
  "            ctx.arc(p.x, p.y, p.size * 0.7, 0, Math.PI * 2);",
  "            ctx.fill();",
  "          } else {",
  "            p.y += p.speedY;",
  "            p.angle += p.near ? 0.02 : 0.012;",
  "            if (p.y > h + 10) p.y = -10;",
  "            const x = p.x + Math.sin(p.angle) * p.swing;",
  "            if (p.near) {",
  "              ctx.fillStyle = `rgba(${p.color}, ${p.alpha * 0.5})`;",
  "              ctx.beginPath();",
  "              ctx.arc(x, p.y, p.size * 2.1, 0, Math.PI * 2);",
  "              ctx.fill();",
  "            }",
  "            ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;",
  "            ctx.beginPath();",
  "            ctx.arc(x, p.y, p.size, 0, Math.PI * 2);",
  "            ctx.fill();",
  "          }",
  "        });"
]);

if (js.includes(starFrameNew) && js.includes(xmasFrameNew)) {
  console.log("P109 already current: 0 edit(s)");
  process.exit(0);
}
const must = [
  [starSpawnOld, "stars spawn"],
  [xmasSpawnOld, "christmas spawn"],
  [starFrameOld, "stars render"],
  [xmasFrameOld, "christmas render"]
];
must.forEach(([s, name]) => {
  if (js.split(s).length !== 2) throw new Error("P109 expected one " + name + " block");
});

let next = js
  .replace(starSpawnOld, starSpawnNew)
  .replace(xmasSpawnOld, xmasSpawnNew)
  .replace(starFrameOld, starFrameNew)
  .replace(xmasFrameOld, xmasFrameNew);
fs.writeFileSync(jsFile, next, "latin1");
console.log("P109 rewritten: enhanced Christmas and Starfield effects.");
