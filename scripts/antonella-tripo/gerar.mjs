// Gera jogos/modelos/antonella.glb a partir do GLB bruto do Tripo (malha única, sem esqueleto).
//
//   npm i --no-save @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp
//   pip install numpy scipy pillow
//   node scripts/antonella-tripo/gerar.mjs "caminho/girl character 3d model.glb" [saida.glb]
//
// 1-reduzir.mjs   5 milhões → 500 mil triângulos
// 2-separar.py    corta mão/quadril e cabelo/corpo, tapa os buracos e repinta o atlas
// 3-exportar.mjs  44 mil triângulos, esqueleto, pesos e os clipes de clipes.mjs
//
// As sementes e as articulações foram medidas neste modelo: para outro, é preciso medir de novo.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [,, bruto, saida = fileURLToPath(new URL('../../jogos/modelos/antonella.glb', import.meta.url))] = process.argv;
if (!bruto) { console.error('Uso: node scripts/antonella-tripo/gerar.mjs bruto.glb [saida.glb]'); process.exit(1); }
const aqui = (n) => fileURLToPath(new URL(n, import.meta.url)); const pasta = mkdtempSync(join(tmpdir(), 'antonella-'));
const roda = (cmd, ...args) => execFileSync(cmd, args, { stdio: 'inherit' });
try {
  roda(process.execPath, '--max-old-space-size=8000', aqui('1-reduzir.mjs'), resolve(bruto), pasta);
  roda('python3', aqui('2-separar.py'), pasta);
  roda(process.execPath, aqui('3-exportar.mjs'), pasta, resolve(saida));
} finally { rmSync(pasta, { recursive: true, force: true }); }
