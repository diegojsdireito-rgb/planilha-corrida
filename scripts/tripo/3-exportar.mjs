// Passo 3: reduz a malha separada (mais densa no rosto e nas mãos), põe o esqueleto com pesos por
// região, assa os clipes e grava o GLB. As medidas de cada personagem ficam em antonella.mjs, dj.mjs…
// Uso: node 3-exportar.mjs <personagem> <pasta de trabalho> <saida.glb>
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier as M } from 'meshoptimizer';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import * as T from '../../jogos/vendor/three.module.min.js';
import { criarClipes } from './clipes.mjs';
import { V } from './comum.mjs';

const [,, quem, pasta, saida] = process.argv;
const Q = await import(`./${quem}.mjs`); const CLIPES = criarClipes(Q.clipes); const alvo = Q.triangulos;
await M.ready;
const le = (n, A) => { const b = readFileSync(`${pasta}/${n}`); return new A(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
let P = le('sP.bin', Float32Array); let N = le('sN.bin', Float32Array); let U = le('sU.bin', Float32Array); let I = le('sI.bin', Uint32Array); const Rf = le('sR.bin', Uint8Array);
let nv = P.length / 3;
let reg = new Uint8Array(nv); for (let f = 0; f < Rf.length; f++) for (let k = 0; k < 3; k++) reg[I[f * 3 + k]] = Rf[f];

// ---------- esqueleto: articulações medidas na malha (altura 1, frente para +Z) ----------
const { JUNTAS } = Q;
const J = Object.fromEntries(JUNTAS.map(([n, , p]) => [n, V(...p)])); const idx = Object.fromEntries(JUNTAS.map(([n], i) => [n, i]));

// ---------- redução: a posição pesa mais no rosto e nas mãos ----------
{
  const k = 6; const at = new Float32Array(nv * k);
  for (let i = 0; i < nv; i++) {
    const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; const r = reg[i];
    const e = Q.detalhe(r, x, y, z);
    at.set([N[i * 3] * 0.012, N[i * 3 + 1] * 0.012, N[i * 3 + 2] * 0.012, x * e, y * e, z * e], i * k);
  }
  const [K, erro] = M.simplifyWithAttributes(I, P, 3, at, k, [1, 1, 1, 1, 1, 1], null, Number(alvo) * 3, 0.05, ['LockBorder']);
  const [mapa, n] = M.compactMesh(K); const pega = (A, w) => { const s = new A.constructor(n * w); mapa.forEach((d, i) => { if (d !== 0xffffffff) for (let j = 0; j < w; j++) s[d * w + j] = A[i * w + j]; }); return s; };
  P = pega(P, 3); N = pega(N, 3); U = pega(U, 2); reg = pega(reg, 1); I = K; nv = n;
  console.log(`${I.length / 3} triângulos, ${nv} vértices (erro ${erro.toExponential(1)})`);
}

// ---------- pesos ----------
const peso = Q.pesos({ P, I, nv, reg, J });
const JT = new Uint8Array(nv * 4); const WT = new Float32Array(nv * 4);
for (let i = 0; i < nv; i++) {
  const w = {}; peso(i, (n, v) => { if (v > 1e-4) w[n] = (w[n] ?? 0) + v; });
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4); const tot = top.reduce((a, [, v]) => a + v, 0);
  top.forEach(([n, v], k) => { JT[i * 4 + k] = idx[n]; WT[i * 4 + k] = v / tot; });
}

// ---------- pose de referência dos braços: das mãos na cintura para uma pose em A ----------
const CAL = Q.calibrar(J);

// ---------- clipes assados a 30 quadros por segundo ----------
const FPS = 30; const local0 = JUNTAS.map(([n, pai]) => (pai ? J[n].clone().sub(J[pai]) : J[n].clone()));
function resolver(pose) { // rotações locais finais de cada osso
  const G = {}; const L = []; const e = new T.Euler();
  const I_ = new T.Quaternion();
  JUNTAS.forEach(([n, pai], k) => {
    const q = new T.Quaternion().setFromEuler(e.set(...(pose[n] ?? [0, 0, 0]), 'XYZ')); // no espaço da pose em A
    const calP = CAL[pai] ?? I_; const cal = CAL[n] ?? I_;
    // global novo = global(pai) da pose · q · calibração; no referencial do osso pai já calibrado:
    const loc = calP.clone().invert().multiply(q).multiply(cal); const c = pose.cintura ?? 0;
    L[k] = c > 0 && CAL[n] ? loc.slerp(q, c) : loc; G[n] = L[k];
  });
  return L;
}
function globais(L, quadril) {
  const M4 = []; const um = V(1, 1, 1);
  JUNTAS.forEach(([n, pai], k) => { const m = new T.Matrix4().compose(k ? local0[k] : quadril, L[k], um); M4[k] = pai ? M4[idx[pai]].clone().multiply(m) : m; });
  return M4;
}
function maisBaixo(M4) { // menor y da malha nesta pose
  const S = M4.map((m, k) => { const b = J[JUNTAS[k][0]]; return m.clone().multiply(new T.Matrix4().makeTranslation(-b.x, -b.y, -b.z)).elements; }); let min = Infinity;
  for (let i = 0; i < nv; i++) { if (!Q.pisa(reg[i], P[i * 3 + 1])) continue; const x = P[i * 3]; const y = P[i * 3 + 1]; const z = P[i * 3 + 2]; let v = 0; for (let k = 0; k < 4; k++) { const w = WT[i * 4 + k]; if (w) { const s = S[JT[i * 4 + k]]; v += w * (s[1] * x + s[5] * y + s[9] * z + s[13]); } } if (v < min) min = v; }
  return min;
}
const ALTURA = Q.altura; let y0 = Infinity; let y1 = -Infinity; for (let i = 0; i < nv; i++) { y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); }
const esc = ALTURA / (y1 - y0);
const assados = Object.entries(CLIPES).map(([nome, c]) => {
  const n = Math.round(c.dur * (c.fps ?? FPS)); const tempos = []; const rot = JUNTAS.map(() => []); const quadril = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n * c.dur; tempos.push(t); const pose = c.pose(c.ciclo && i === n ? 0 : t); const L = resolver(pose);
    const h = V(0, 0, 0); const m = globais(L, h); h.y = (pose.alt ?? 0) - maisBaixo(m) + y0; h.z = J.Hips.z + (pose.z ?? 0); h.x = pose.x ?? 0;
    quadril.push(-h.x * esc, (h.y - y0) * esc, -h.z * esc);
    L.forEach((q, k) => { const v = [-q.x, q.y, -q.z, q.w]; const a = rot[k]; if (a.length && a.at(-4) * v[0] + a.at(-3) * v[1] + a.at(-2) * v[2] + a.at(-1) * v[3] < 0) v.forEach((x, j) => { v[j] = -x; }); a.push(...v); });
  }
  if (c.liso) for (let v = 0; v < 3; v++) { const y = Array.from({ length: n }, (_, i) => quadril[i * 3 + 1]); for (let i = 0; i <= n; i++) quadril[i * 3 + 1] = (y[(i + n - 1) % n] + 2 * y[i % n] + y[(i + 1) % n]) / 4; } // sem tranco quando muda o pé de apoio
  return { nome, tempos, rot, quadril };
});

// ---------- GLB ----------
const doc = new Document(); const buf = doc.createBuffer(); const acc = (tipo, arr, norm = false) => doc.createAccessor().setType(tipo).setArray(arr).setNormalized(norm).setBuffer(buf);
doc.getRoot().getAsset().generator = Q.gerador;
const jpg = await sharp(`${pasta}/atlas.png`).jpeg({ quality: Q.qualidade, chromaSubsampling: '4:4:4' }).toBuffer();
const tex = doc.createTexture('Atlas').setMimeType('image/jpeg').setImage(jpg);
const mat = (nome, dupla) => doc.createMaterial(nome).setBaseColorTexture(tex).setMetallicFactor(0).setRoughnessFactor(0.75).setDoubleSided(dupla);
const cena = doc.createScene(Q.nome); const raiz = doc.createNode(Q.nome); cena.addChild(raiz); const arm = doc.createNode('Armature'); raiz.addChild(arm);
const nos = JUNTAS.map(([n], k) => { const v = local0[k]; return doc.createNode(n).setTranslation([-v.x * esc, (k ? v.y : v.y - y0) * esc, -v.z * esc]); });
JUNTAS.forEach(([, pai], k) => (pai ? nos[idx[pai]] : arm).addChild(nos[k]));
const ibm = new Float32Array(16 * nos.length); JUNTAS.forEach(([n], k) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, J[n].x * esc, -(J[n].y - y0) * esc, J[n].z * esc, 1], k * 16));
const pele = doc.createSkin('Esqueleto').setSkeleton(nos[0]).setInverseBindMatrices(acc('MAT4', ibm)); nos.forEach((no) => pele.addJoint(no));
const materiais = Q.MALHAS.map((x) => mat(x.material, Boolean(x.dupla)));
for (const [qual, { nome }] of Q.MALHAS.entries()) {
  const material = materiais[qual];
  // onde duas malhas se tocam (o couro cabeludo), a face é da que tiver a maioria dos vértices
  const novo = new Map(); const ind = []; const ordem = [];
  for (let f = 0; f < I.length; f += 3) { const [a0, b0, c0] = [0, 1, 2].map((k) => Q.malhaDe(reg[I[f + k]])); if ((b0 === c0 ? b0 : a0) !== qual) continue; for (let k = 0; k < 3; k++) { const v = I[f + k]; if (!novo.has(v)) { novo.set(v, ordem.length); ordem.push(v); } ind.push(novo.get(v)); } }
  const m = ordem.length; const a = { p: new Float32Array(m * 3), n: new Float32Array(m * 3), u: new Float32Array(m * 2), j: new Uint8Array(m * 4), w: new Uint8Array(m * 4) };
  ordem.forEach((v, i) => {
    a.p.set([-P[v * 3] * esc, (P[v * 3 + 1] - y0) * esc, -P[v * 3 + 2] * esc], i * 3); const nn = V(-N[v * 3], N[v * 3 + 1], -N[v * 3 + 2]).normalize(); a.n.set([nn.x, nn.y, nn.z], i * 3); a.u.set(U.subarray(v * 2, v * 2 + 2), i * 2);
    const q = [0, 1, 2, 3].map((k) => Math.round(WT[v * 4 + k] * 255)); q[0] += 255 - q.reduce((x, y) => x + y, 0); a.w.set(q, i * 4); a.j.set(q.map((x, k) => (x ? JT[v * 4 + k] : 0)), i * 4);
  });
  const prim = doc.createPrimitive().setMaterial(material).setIndices(acc('SCALAR', m > 65535 ? new Uint32Array(ind) : new Uint16Array(ind)))
    .setAttribute('POSITION', acc('VEC3', a.p)).setAttribute('NORMAL', acc('VEC3', a.n)).setAttribute('TEXCOORD_0', acc('VEC2', a.u)).setAttribute('JOINTS_0', acc('VEC4', a.j)).setAttribute('WEIGHTS_0', acc('VEC4', a.w, true));
  raiz.addChild(doc.createNode(nome).setMesh(doc.createMesh(nome).addPrimitive(prim)).setSkin(pele)); console.log(nome, ind.length / 3, 'triângulos', m, 'vértices');
}
for (const { nome, tempos, rot, quadril } of assados) {
  const an = doc.createAnimation(nome); const te = acc('SCALAR', new Float32Array(tempos)); const dois = acc('SCALAR', new Float32Array([0, tempos.at(-1)]));
  const canal = (no, caminho, tipo, v, w) => { const parado = v.every((x, i) => Math.abs(x - v[i % w]) < 1e-6); const s = doc.createAnimationSampler().setInput(parado ? dois : te).setOutput(acc(tipo, new Float32Array(parado ? [...v.slice(0, w), ...v.slice(0, w)] : v))); an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(no).setTargetPath(caminho).setSampler(s)); };
  canal(nos[0], 'translation', 'VEC3', quadril, 3); rot.forEach((v, k) => canal(nos[k], 'rotation', 'VEC4', v, 4));
}
await new NodeIO().write(saida, doc); console.log('gravado', saida);
