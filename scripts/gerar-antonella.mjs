// Gera a versão antiga da Antonella, montada só com código, em jogos/modelos/antonella-codigo.glb (o jogo
// usa a de scripts/antonella-tripo/gerar.mjs): sobe o servidor local, abre scripts/gerar-antonella.html no
// Chromium (Playwright), monta a menina com código e grava o GLB exportado pelo GLTFExporter.
// Uso: node scripts/gerar-antonella.mjs   (precisa do Playwright com o Chromium instalado)
import { createRequire } from 'node:module';
import { spawn, execSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch { playwright = require(`${execSync('npm root -g').toString().trim()}/playwright`); }

const raiz = fileURLToPath(new URL('..', import.meta.url));
const PORTA = 4219;
const servidor = spawn(process.execPath, ['scripts/servidor.mjs'], { cwd: raiz, env: { ...process.env, PORT: String(PORTA) }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));
const navegador = await playwright.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const pagina = await navegador.newPage();
  const erros = [];
  pagina.on('pageerror', (e) => erros.push(String(e)));
  pagina.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  await pagina.goto(`http://localhost:${PORTA}/scripts/gerar-antonella.html`);
  await pagina.waitForFunction(() => window.pronto, null, { timeout: 60000 });
  const { base64, triangulos, clipes } = await pagina.evaluate(() => window.gerarGLB());
  if (erros.length) throw new Error(erros.join('\n'));
  const destino = new URL('../jogos/modelos/antonella-codigo.glb', import.meta.url);
  mkdirSync(new URL('.', destino), { recursive: true });
  const dados = Buffer.from(base64, 'base64');
  writeFileSync(destino, dados);
  console.log(`antonella-codigo.glb: ${(dados.length / 1024).toFixed(0)} KB, ${triangulos} triângulos, clipes: ${clipes.join(', ')}`);
} finally {
  await navegador.close();
  servidor.kill();
}
