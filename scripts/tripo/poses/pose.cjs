// Fotografa a detetive em cada pose do Detetive. node pose.cjs <pasta> [antonella|ness]   (com PORT=4215 node scripts/servidor.mjs rodando)
const { chromium } = require('playwright'); const fs = require('fs');
const seq = (n, dur, rosto) => Array.from({ length: n }, (_, i) => [dur * i / n, ...rosto(i)]);
const POSES = {
  parada: ['parada', -12, seq(20, 6, (i) => ['normal', i > 9 && i < 13 ? 'sorriso' : 'normal', i === 6 || i === 16 ? 1 : 0])],
  acenar: ['acenar', -8, seq(14, 2, (i) => [i > 3 && i < 9 ? 'felizes' : 'normal', 'sorriso', 0])],
  dancar: ['dancar', 0, seq(16, 2.4, (i) => [i < 9 ? 'felizes' : 'normal', 'sorriso', 0])],
  correr: ['correr', 62, seq(12, 0.64, () => ['normal', 'normal', 0])],
  surpresa: ['cair', -10, [0, 0.05, 0.1, 0.12, 0.12, 0.12, 0.08, 0.03].map((t, i) => [t, i ? 'susto' : 'normal', i ? 'susto' : 'normal', 0])],
};
const quem = process.argv[3] ?? 'antonella';
// carinhas do bate-papo (só a Ness: as da Antonella são ilustradas)
const CARAS = { feliz: ['normal', 'normal', 0], alegre: ['normal', 'sorriso', 0], rindo: ['felizes', 'sorriso', 0], uau: ['susto', 'susto', 0], brava: ['normal', 'triste', 0.5] };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message));
  await p.goto('http://localhost:4215/scripts/tripo/poses/pose.html?m=' + quem); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 30000 });
  for (const [n, [clipe, ang, quadros]] of Object.entries(POSES)) for (const [i, [t, ...r]] of quadros.entries()) {
    fs.writeFileSync(`${process.argv[2]}/${n}-${String(i).padStart(2, '0')}.png`, Buffer.from(await p.evaluate((a) => window.quadro(...a), [clipe, t, ang, ...r]), 'base64'));
  }
  if (quem !== 'antonella') for (const [n, r] of Object.entries(CARAS)) fs.writeFileSync(`${process.argv[2]}/rosto-${n}.png`, Buffer.from(await p.evaluate((a) => window.quadro(...a), ['parada', 0, -8, ...r, 0.27, 0.885]), 'base64'));
  await b.close();
})();
