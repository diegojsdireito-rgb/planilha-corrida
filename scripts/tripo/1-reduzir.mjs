// Passo 1: lê o GLB bruto do Tripo (milhões de triângulos, sem esqueleto), reduz para uma malha média
// e guarda tudo em arquivos simples para o passo 2. Uso: node 1-reduzir.mjs bruto.glb <pasta de trabalho>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier as M } from 'meshoptimizer';
import { writeFileSync } from 'node:fs';

const [,, entrada, pasta, alvo = '500000'] = process.argv;
await M.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(entrada);
const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
const P = prim.getAttribute('POSITION').getArray(); const N = prim.getAttribute('NORMAL').getArray(); const U = prim.getAttribute('TEXCOORD_0').getArray();
const I = new Uint32Array(prim.getIndices().getArray());
const [J, erro] = M.simplify(I, P, 3, Number(alvo) * 3, 0.01, []);
const [mapa, n] = M.compactMesh(J); // J passa a apontar para os vértices que sobraram
const pega = (A, k) => { const s = new Float32Array(n * k); mapa.forEach((d, i) => { if (d !== 0xffffffff) for (let j = 0; j < k; j++) s[d * k + j] = A[i * k + j]; }); return s; };
writeFileSync(`${pasta}/mP.bin`, pega(P, 3)); writeFileSync(`${pasta}/mN.bin`, pega(N, 3)); writeFileSync(`${pasta}/mU.bin`, pega(U, 2)); writeFileSync(`${pasta}/mI.bin`, J);
writeFileSync(`${pasta}/base.jpg`, doc.getRoot().listMaterials()[0].getBaseColorTexture().getImage());
console.log(`${I.length / 3} → ${J.length / 3} triângulos (erro ${erro.toExponential(1)}), ${n} vértices`);
