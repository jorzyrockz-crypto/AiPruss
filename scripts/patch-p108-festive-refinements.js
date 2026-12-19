/* P108 - festive living canvas refinements.

   - New Year: add 10 firework bursts (expanding rays and spark tips) next to
     the confetti and floating sparks.
   - Valentines: make the hearts larger.
   - Holiday: add slow air waves across the backdrop.

   Idempotent, latin1. Keeps the existing line endings. */
const fs = require("fs");
const path = require("path");

const jsFile = path.join(__dirname, "..", "assets", "bundle-10.js");
const js = fs.readFileSync(jsFile, "latin1");
const EOL = js.includes("\r\r\n") ? "\r\r\n" : js.includes("\r\n") ? "\r\n" : "\n";
const join = (lines) => lines.join(EOL);

/* ---- createParticles: New Year ---- */
const nySpawnOld = join([
  '      } else if (activeFx === "newyear") {',
  '        const colors = ["251, 191, 36", "255, 255, 255", "248, 113, 113", "96, 165, 250", "244, 114, 182"];',
  "        for (let i = 0; i < 48; i++) {",
  "          const confetti = i < 30;",
  "          this.particles.push({",
  "            x: Math.random() * w,",
  "            y: Math.random() * h,",
  "            confetti,",
  "            size: confetti ? 2 + Math.random() * 2.5 : 1.4 + Math.random() * 2.2,",
  "            speedY: confetti ? 0.8 + Math.random() * 1.4 : 0.4 + Math.random() * 0.9,",
  "            speedX: confetti ? (Math.random() * 0.8 - 0.4) : (Math.random() * 1.6 - 0.8),",
  "            angle: Math.random() * Math.PI * 2,",
  "            rot: Math.random() * 0.08 - 0.04,",
  "            alpha: 0.4 + Math.random() * 0.5,",
  "            decay: confetti ? 0 : 0.006 + Math.random() * 0.008,",
  "            color: colors[i % colors.length]",
  "          });",
  "        }"
]);
const nySpawnNew = join([
  '      } else if (activeFx === "newyear") {',
  '        const colors = ["251, 191, 36", "255, 255, 255", "248, 113, 113", "96, 165, 250", "244, 114, 182"];',
  "        for (let i = 0; i < 48; i++) {",
  "          const confetti = i < 24;",
  "          const firework = !confetti && i < 34;",
  "          this.particles.push({",
  "            x: firework ? w * (0.1 + Math.random() * 0.8) : Math.random() * w,",
  "            y: firework ? h * (0.12 + Math.random() * 0.42) : Math.random() * h,",
  "            confetti,",
  "            firework,",
  "            size: confetti ? 2 + Math.random() * 2.5 : 1.4 + Math.random() * 2.2,",
  "            speedY: confetti ? 0.8 + Math.random() * 1.4 : (firework ? 0 : 0.4 + Math.random() * 0.9),",
  "            speedX: confetti ? (Math.random() * 0.8 - 0.4) : (firework ? 0 : Math.random() * 1.6 - 0.8),",
  "            angle: Math.random() * Math.PI * 2,",
  "            rot: Math.random() * 0.08 - 0.04,",
  "            alpha: 0.4 + Math.random() * 0.5,",
  "            decay: confetti ? 0 : 0.006 + Math.random() * 0.008,",
  "            life: firework ? Math.random() : 1,",
  "            bursts: 12 + Math.floor(Math.random() * 8),",
  "            color: colors[i % colors.length]",
  "          });",
  "        }"
]);

/* ---- renderFrame: New Year ---- */
const nyFrameOld = join([
  '      } else if (activeFx === "newyear") {',
  "        this.particles.forEach(p => {",
  "          if (p.confetti) {",
  "            p.y += p.speedY;",
  "            p.x += p.speedX + Math.sin(p.y * 0.02) * 0.3;",
  "            p.angle += p.rot;",
  "            if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }",
  "            ctx.save();",
  "            ctx.translate(p.x, p.y);",
  "            ctx.rotate(p.angle);",
  "            ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;",
  "            ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);",
  "            ctx.restore();",
  "          } else {",
  "            p.x += p.speedX;"
]);
const nyFrameNew = join([
  '      } else if (activeFx === "newyear") {',
  '        const nyColors = ["251, 191, 36", "255, 255, 255", "248, 113, 113", "96, 165, 250", "244, 114, 182"];',
  "        this.particles.forEach(p => {",
  "          if (p.confetti) {",
  "            p.y += p.speedY;",
  "            p.x += p.speedX + Math.sin(p.y * 0.02) * 0.3;",
  "            p.angle += p.rot;",
  "            if (p.y > h + 10) { p.y = -10; p.x = Math.random() * w; }",
  "            ctx.save();",
  "            ctx.translate(p.x, p.y);",
  "            ctx.rotate(p.angle);",
  "            ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;",
  "            ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);",
  "            ctx.restore();",
  "          } else if (p.firework) {",
  "            p.life -= 0.011;",
  "            p.angle += 0.012;",
  "            if (p.life <= 0) {",
  "              p.x = w * (0.1 + Math.random() * 0.8);",
  "              p.y = h * (0.12 + Math.random() * 0.42);",
  "              p.life = 1;",
  "              p.bursts = 12 + Math.floor(Math.random() * 8);",
  "              p.color = nyColors[Math.floor(Math.random() * nyColors.length)];",
  "            }",
  "            const age = 1 - p.life;",
  "            const r = Math.max(1, age * h * 0.1);",
  "            const fade = p.life * p.life;",
  "            ctx.strokeStyle = `rgba(${p.color}, ${fade * 0.95})`;",
  "            ctx.lineWidth = 1.6;",
  "            ctx.beginPath();",
  "            for (let k = 0; k < p.bursts; k++) {",
  "              const a = p.angle + (k / p.bursts) * Math.PI * 2;",
  "              const len = r * (0.72 + 0.28 * Math.sin(k * 2.7 + age * 6));",
  "              ctx.moveTo(p.x + Math.cos(a) * len * 0.4, p.y + Math.sin(a) * len * 0.4);",
  "              ctx.lineTo(p.x + Math.cos(a) * len, p.y + Math.sin(a) * len);",
  "            }",
  "            ctx.stroke();",
  "            ctx.fillStyle = `rgba(255, 255, 255, ${fade * 0.85})`;",
  "            for (let k = 0; k < p.bursts; k++) {",
  "              const a = p.angle + (k / p.bursts) * Math.PI * 2;",
  "              const len = r * (0.72 + 0.28 * Math.sin(k * 2.7 + age * 6));",
  "              ctx.beginPath();",
  "              ctx.arc(p.x + Math.cos(a) * len, p.y + Math.sin(a) * len, 1.5, 0, Math.PI * 2);",
  "              ctx.fill();",
  "            }",
  "            ctx.fillStyle = `rgba(${p.color}, ${fade * 0.35})`;",
  "            ctx.beginPath();",
  "            ctx.arc(p.x, p.y, 4 + age * 10, 0, Math.PI * 2);",
  "            ctx.fill();",
  "          } else {",
  "            p.x += p.speedX;"
]);

/* ---- createParticles: Valentines hearts ---- */
const vSpawnOld = join([
  '      } else if (activeFx === "valentines") {',
  '        const colors = ["244, 63, 94", "236, 72, 153", "251, 113, 133", "225, 29, 72"];',
  "        for (let i = 0; i < 34; i++) {",
  "          this.particles.push({",
  "            x: Math.random() * w,",
  "            y: Math.random() * h,",
  "            size: 5 + Math.random() * 8,"
]);
const vSpawnNew = join([
  '      } else if (activeFx === "valentines") {',
  '        const colors = ["244, 63, 94", "236, 72, 153", "251, 113, 133", "225, 29, 72"];',
  "        for (let i = 0; i < 34; i++) {",
  "          this.particles.push({",
  "            x: Math.random() * w,",
  "            y: Math.random() * h,",
  "            size: 9 + Math.random() * 15,"
]);

/* ---- renderFrame: Holiday air waves ---- */
const hFrameOld = join([
  '      } else if (activeFx === "holiday") {',
  "        this.particles.forEach(p => {",
  "          if (p.snow) {"
]);
const hFrameNew = join([
  '      } else if (activeFx === "holiday") {',
  "        this.holidayWaveT = (this.holidayWaveT || 0) + 0.006;",
  "        for (let wi = 0; wi < 4; wi++) {",
  "          const baseY = h * (0.16 + wi * 0.22);",
  "          const amp = 10 + wi * 5;",
  "          const waveAlpha = 0.09 + wi * 0.02;",
  '          ctx.strokeStyle = `rgba(${wi % 2 ? "245, 158, 11" : "255, 255, 255"}, ${waveAlpha})`;',
  "          ctx.lineWidth = 1.2;",
  "          ctx.beginPath();",
  "          for (let x = 0; x <= w; x += 20) {",
  "            const y = baseY + Math.sin(x * 0.006 + this.holidayWaveT + wi * 1.3) * amp + Math.sin(x * 0.013 - this.holidayWaveT * 1.6) * amp * 0.4;",
  "            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);",
  "          }",
  "          ctx.stroke();",
  "        }",
  "        this.particles.forEach(p => {",
  "          if (p.snow) {"
]);

if (js.includes(nyFrameNew) && js.includes(hFrameNew) && js.includes("size: 9 + Math.random() * 15,")) {
  console.log("P108 already current: 0 edit(s)");
  process.exit(0);
}
const must = [
  [nySpawnOld, "newyear spawn"],
  [nyFrameOld, "newyear render"],
  [vSpawnOld, "valentines spawn"],
  [hFrameOld, "holiday render"]
];
must.forEach(([s, name]) => {
  if (js.split(s).length !== 2) throw new Error("P108 expected one " + name + " block");
});

let next = js
  .replace(nySpawnOld, nySpawnNew)
  .replace(nyFrameOld, nyFrameNew)
  .replace(vSpawnOld, vSpawnNew)
  .replace(hFrameOld, hFrameNew);
fs.writeFileSync(jsFile, next, "latin1");
console.log("P108 rewritten: New Year fireworks, larger hearts, Holiday air waves.");
