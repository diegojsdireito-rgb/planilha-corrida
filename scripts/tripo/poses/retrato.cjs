// Retratos dos modelos para a tela de personagens (jogos/arte/<quem>.jpg e <quem>-corpo.jpg), em PNG transparente.
// node retrato.cjs <pasta> [dj|ness]   (com PORT=4215 node scripts/servidor.mjs rodando)
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const quem = process.argv[3] ?? 'dj'; const b = await chromium.launch(); const p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message));
  await p.goto('http://localhost:4215/scripts/tripo/poses/pose.html?m=' + quem); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 30000 });
  for (const [n, ...a] of [['rosto', 'parada', 0, -14, 'normal', 'sorriso', 0, 0.3, 0.875], ['corpo', 'parada', 0, -10, 'normal', 'sorriso', 0, 0.93, 0.5]]) fs.writeFileSync(`${process.argv[2]}/${quem}-${n}.png`, Buffer.from(await p.evaluate((x) => window.quadro(...x), a), 'base64'));
  await b.close();
})();
