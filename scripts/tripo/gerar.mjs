// Gera o GLB de um personagem da Corrida a partir do GLB bruto do Tripo (malha única, sem esqueleto).
//
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp
//   pip install numpy scipy pillow
//   node scripts/tripo/gerar.mjs antonella "caminho/girl character 3d model.glb" [saida.glb]
//   node scripts/tripo/gerar.mjs dj|ness caminho/bruto.glb [saida.glb]
//
// 1-reduzir.mjs        5 milhões → centenas de milhares de triângulos
// 2-<personagem>.py    separa o que veio colado, tapa buracos e limpa a textura
// 3-exportar.mjs       redução final, esqueleto, pesos (<personagem>.mjs) e os clipes de clipes.mjs
//
// As articulações e as sementes de cor foram medidas em cada modelo: para outro, é preciso medir de novo.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [,, quem, bruto, saida = fileURLToPath(new URL(`../../jogos/modelos/${quem}.glb`, import.meta.url))] = process.argv;
if (!['antonella', 'dj', 'ness'].includes(quem) || !bruto) { console.error('Uso: node scripts/tripo/gerar.mjs antonella|dj|ness bruto.glb [saida.glb]'); process.exit(1); }
const aqui = (n) => fileURLToPath(new URL(n, import.meta.url)); const pasta = mkdtempSync(join(tmpdir(), `${quem}-`));
const roda = (cmd, ...args) => execFileSync(cmd, args, { stdio: 'inherit' });
try {
  roda(process.execPath, '--max-old-space-size=8000', aqui('1-reduzir.mjs'), resolve(bruto), pasta, quem !== 'antonella' ? '300000' : '500000'); // (no DJ, 500 mil deixava pontas na testa)
  roda('python3', aqui(`2-${quem}.py`), pasta);
  roda(process.execPath, aqui('3-exportar.mjs'), quem, pasta, resolve(saida));
} finally { rmSync(pasta, { recursive: true, force: true }); }
