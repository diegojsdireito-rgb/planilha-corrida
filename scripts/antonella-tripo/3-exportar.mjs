// Passo 3: reduz a malha separada (mais densa no rosto e nas mãos), põe o esqueleto com pesos por
// região, assa os clipes e grava o GLB. Uso: node 3-exportar.mjs <pasta de trabalho> <saida.glb> [triângulos]
import { Document, NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier as M } from 'meshoptimizer';
import sharp from 'sharp';
import { readFileSync } from 'node:fs';
import * as T from '../../jogos/vendor/three.module.min.js';
import { CLIPES } from './clipes.mjs';

const [,, pasta, saida, alvo = '44000'] = process.argv;
await M.ready;
const le = (n, A) => { const b = readFileSync(`${pasta}/${n}`); return new A(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
let P = le('sP.bin', Float32Array); let N = le('sN.bin', Float32Array); let U = le('sU.bin', Float32Array); let I = le('sI.bin', Uint32Array); const Rf = le('sR.bin', Uint8Array);
const [CABELO, PELE, TRONCO, BRACO_E, BRACO_D] = [0, 1, 2, 3, 4];
let nv = P.length / 3;
let reg = new Uint8Array(nv); for (let f = 0; f < Rf.length; f++) for (let k = 0; k < 3; k++) reg[I[f * 3 + k]] = Rf[f];
const V = (...a) => new T.Vector3(...a);
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- esqueleto: articulações medidas na malha (altura 1, frente para +Z) ----------
const JUNTAS = [
  ['Hips', null, [0, 0.4, 0.012]], ['Spine', 'Hips', [0, 0.455, 0.01]], ['Chest', 'Spine', [0, 0.545, 0]], ['Neck', 'Chest', [0, 0.685, 0]], ['Head', 'Neck', [0, 0.745, -0.005]],
  ...[['Left', 1], ['Right', -1]].flatMap(([n, l]) => [
    [`${n}Shoulder`, 'Chest', [0.045 * l, 0.655, -0.01]], [`${n}Arm`, `${n}Shoulder`, [0.107 * l, 0.632, -0.014]], [`${n}ForeArm`, `${n}Arm`, [0.157 * l, 0.545, -0.03]], [`${n}Hand`, `${n}ForeArm`, [0.14 * l, 0.478, 0]],
    [`${n}Thumb`, `${n}Hand`, [0.124 * l, 0.478, -0.012]], [`${n}Fingers`, `${n}Hand`, [0.108 * l, 0.462, 0.053]],
    [`${n}UpLeg`, 'Hips', [0.058 * l, 0.385, 0.012]], [`${n}Leg`, `${n}UpLeg`, [0.066 * l, 0.25, 0.002]], [`${n}Foot`, `${n}Leg`, [0.078 * l, 0.125, -0.018]], [`${n}Toes`, `${n}Foot`, [0.098 * l, 0.035, 0.075]]]),
  ['HairBack1', 'Head', [0, 0.72, -0.07]], ['HairBack2', 'HairBack1', [0, 0.6, -0.085]], ['HairBack3', 'HairBack2', [0, 0.51, -0.08]],
  ['HairFront1', 'Head', [-0.085, 0.71, 0.035]], ['HairFront2', 'HairFront1', [-0.082, 0.62, 0.055]],
];
const J = Object.fromEntries(JUNTAS.map(([n, , p]) => [n, V(...p)])); const idx = Object.fromEntries(JUNTAS.map(([n], i) => [n, i]));

// ---------- redução: a posição pesa mais no rosto e nas mãos ----------
{
  const k = 6; const at = new Float32Array(nv * k);
  for (let i = 0; i < nv; i++) {
    const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; const r = reg[i];
    const rosto = r === PELE ? suave(0.7, 0.75, y) * suave(-0.02, 0.05, z) : 0; const mao = r % 10 >= BRACO_E && y < 0.5 ? 1 : 0;
    const e = Math.max(rosto * 2.4, mao * 1.6, r === CABELO ? 0 : 0.35);
    at.set([N[i * 3] * 0.012, N[i * 3 + 1] * 0.012, N[i * 3 + 2] * 0.012, x * e, y * e, z * e], i * k);
  }
  const [K, erro] = M.simplifyWithAttributes(I, P, 3, at, k, [1, 1, 1, 1, 1, 1], null, Number(alvo) * 3, 0.05, ['LockBorder']);
  const [mapa, n] = M.compactMesh(K); const pega = (A, w) => { const s = new A.constructor(n * w); mapa.forEach((d, i) => { if (d !== 0xffffffff) for (let j = 0; j < w; j++) s[d * w + j] = A[i * w + j]; }); return s; };
  P = pega(P, 3); N = pega(N, 3); U = pega(U, 2); reg = pega(reg, 1); I = K; nv = n;
  console.log(`${I.length / 3} triângulos, ${nv} vértices (erro ${erro.toExponential(1)})`);
}

// direção da mão, dos dedos e do polegar no modelo original (mãos abraçando a cintura)
const PALMA = (l) => V(-0.93 * l, 0, -0.35); const MAO = (l) => V(-0.45 * l, -0.25, 0.85).normalize(); const DEDOS = (l) => V(-0.8 * l, -0.2, 0.55).normalize(); const POLEGAR = (l) => V(-0.86 * l, -0.06, -0.5).normalize();

// ---------- pesos ----------
// vértices soldados por posição E lado do corte, para difundir o peso do braço pela superfície
const viz = Array.from({ length: nv }, () => new Set()); const solda = new Map(); const chefe = new Int32Array(nv);
const grupoR = (r) => (r % 10 === CABELO ? 'c' : r % 10 >= BRACO_E ? 'b' : 't');
for (let i = 0; i < nv; i++) {
  const y = P[i * 3 + 1]; const mao = y < 0.53; // mão e quadril têm a mesma borda no lugar do corte: não soldar
  const k = `${P[i * 3].toFixed(6)},${y.toFixed(6)},${P[i * 3 + 2].toFixed(6)},${reg[i] % 10 === CABELO && y < 0.75 ? 'c' : ''}${mao ? grupoR(reg[i]) : ''}`;
  if (!solda.has(k)) solda.set(k, i); chefe[i] = solda.get(k);
}
for (let f = 0; f < I.length; f += 3) for (let a = 0; a < 3; a++) { const p = chefe[I[f + a]]; const q = chefe[I[f + (a + 1) % 3]]; if (p !== q) { viz[p].add(q); viz[q].add(p); } }
const pt = (i) => V(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
const pesoBraco = [new Float32Array(nv), new Float32Array(nv)];
for (const [k, n, r, l] of [[0, 'Left', BRACO_E, 1], [1, 'Right', BRACO_D, -1]]) {
  const dir = J[`${n}ForeArm`].clone().sub(J[`${n}Arm`]).normalize(); const w = pesoBraco[k]; const fixo = new Uint8Array(nv);
  for (let i = 0; i < nv; i++) {
    const p = pt(i); const t = p.clone().sub(J[`${n}Arm`]).dot(dir); const rr = reg[i] % 10;
    const axila = Math.hypot(p.x * l - 0.088, p.y - 0.575, p.z + 0.02) < 0.048; // zona larga em volta da axila, para a manga abrir sem rasgar
    if (rr === r) { w[i] = suave(-0.035, 0.03, t); if (t > 0.03 || p.y < 0.55) { w[i] = 1; fixo[i] = axila ? 0 : 1; } } else {
      const d = Math.hypot(Math.max(0, 0.105 - p.x * l), Math.max(0, 0.575 - p.y), Math.max(0, p.y - 0.665)); // distância até a cava da manga
      w[i] = 0; if (reg[i] < 10 && !axila && (rr !== TRONCO || d > 0.03 || p.y < 0.55)) fixo[i] = 1; // (o remendo das costas estica por igual entre o braço e o tronco)
    }
  }
  for (let it = 0; it < 300; it++) for (let i = 0; i < nv; i++) if (chefe[i] === i && !fixo[i] && viz[i].size) { let s = 0; for (const j of viz[i]) s += w[j]; w[i] = 0.4 * w[i] + 0.6 * s / viz[i].size; }
  for (let i = 0; i < nv; i++) w[i] = w[chefe[i]];
}
const JT = new Uint8Array(nv * 4); const WT = new Float32Array(nv * 4);
for (let i = 0; i < nv; i++) {
  const p = pt(i); const r = reg[i] % 10; const w = {}; const soma = (n, v) => { if (v > 1e-4) w[n] = (w[n] ?? 0) + v; };
  const { x, y, z } = p; const coluna = (v) => { // tronco, pescoço e cabeça
    const cabeca = Math.max(suave(0.712, 0.752, y), suave(0.032, 0.05, z) * suave(0.7, 0.714, y)); const pesc = suave(0.672, 0.7, y) * (1 - cabeca);
    const resto = v * (1 - cabeca - pesc); soma('Head', v * cabeca); soma('Neck', v * pesc);
    const peito = suave(0.49, 0.575, y); const esp = suave(0.43, 0.49, y) * (1 - peito); soma('Chest', resto * peito); soma('Spine', resto * esp); soma('Hips', resto * (1 - peito - esp));
  };
  const cabelo = (v) => {
    const solto = suave(0.77, 0.69, y); soma('Head', v * (1 - solto)); const fr = suave(-0.005, 0.045, z) * suave(-0.03, -0.055, x); const at = 1 - fr;
    const f2 = suave(0.665, 0.585, y); soma('HairFront1', v * solto * fr * (1 - f2)); soma('HairFront2', v * solto * fr * f2);
    const b2 = suave(0.655, 0.56, y); const b3 = suave(0.55, 0.47, y); soma('HairBack1', v * solto * at * (1 - b2)); soma('HairBack2', v * solto * at * b2 * (1 - b3)); soma('HairBack3', v * solto * at * b2 * b3);
  };
  if (r === CABELO) cabelo(1);
  else if (r === PELE) coluna(1);
  else {
    const be = pesoBraco[0][i]; const bd = pesoBraco[1][i]; let resto = 1;
    for (const [n, b, l] of [['Left', be, 1], ['Right', bd, -1]]) if (b > 0) {
      const E = J[`${n}ForeArm`]; const H = J[`${n}Hand`]; const du = E.clone().sub(J[`${n}Arm`]).normalize(); const df = H.clone().sub(E).normalize();
      const nE = du.clone().add(df).normalize(); const nH = V(-0.6 * l, -0.65, 0.35).normalize();
      const mao = suave(-0.012, 0.014, p.clone().sub(H).dot(nH)) * suave(0.52, 0.5, y); const ante = Math.max(mao, suave(-0.03, 0.03, p.clone().sub(E).dot(nE)));
      const dd = p.clone().sub(J[`${n}Thumb`]).dot(POLEGAR(l)); const pol = mao * suave(-0.004, 0.02, dd) * suave(0.012, -0.014, z); const ded = mao * suave(-0.01, 0.012, p.clone().sub(J[`${n}Fingers`]).dot(DEDOS(l))) * suave(0.03, 0.045, z);
      soma(`${n}Hand`, b * (mao - pol - ded)); soma(`${n}Thumb`, b * pol); soma(`${n}Fingers`, b * ded); soma(`${n}ForeArm`, b * (ante - mao)); soma(`${n}Arm`, b * (1 - ante)); resto -= b;
    }
    resto = Math.max(0, resto);
    if (resto > 0) {
      const perna = suave(0.435, 0.345, y); coluna(resto * (1 - perna));
      const esq = suave(-0.022, 0.022, x);
      for (const [n, v] of [['Left', esq], ['Right', 1 - esq]]) {
        const q = resto * perna * v; const pe = suave(0.158, 0.118, y); const dedo = pe * suave(0.055, 0.095, z) * suave(0.12, 0.09, y); const canela = suave(0.29, 0.215, y);
        soma(`${n}UpLeg`, q * (1 - canela)); soma(`${n}Leg`, q * canela * (1 - pe)); soma(`${n}Foot`, q * canela * (pe - dedo)); soma(`${n}Toes`, q * canela * dedo);
      }
    }
  }
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4); const tot = top.reduce((a, [, v]) => a + v, 0);
  top.forEach(([n, v], k) => { JT[i * 4 + k] = idx[n]; WT[i * 4 + k] = v / tot; });
}

// ---------- pose de referência dos braços: das mãos na cintura para uma pose em A ----------
const quadro = (d, n) => { const a = d.clone().normalize(); const b = n.clone().addScaledVector(a, -n.dot(a)).normalize(); return new T.Matrix4().makeBasis(a, b, a.clone().cross(b)); };
const giro = (d0, n0, d1, n1) => new T.Quaternion().setFromRotationMatrix(quadro(d1, n1).multiply(quadro(d0, n0).transpose()));
const CAL = {};
for (const [n, l] of [['Left', 1], ['Right', -1]]) {
  const A = Math.SQRT1_2; const dA = V(A * l, -A, 0); const eixoA = dA.clone().cross(V(0, 0, 1));
  const du = J[`${n}ForeArm`].clone().sub(J[`${n}Arm`]); const df = J[`${n}Hand`].clone().sub(J[`${n}ForeArm`]); const eixo = du.clone().cross(df);
  CAL[`${n}Arm`] = giro(du, eixo, dA, eixoA); CAL[`${n}ForeArm`] = giro(df, eixo, dA, eixoA);
  CAL[`${n}Hand`] = giro(MAO(l), PALMA(l), dA, V(-A * l, -A, 0)); const nA = V(-A * l, -A, 0);
  CAL[`${n}Fingers`] = giro(DEDOS(l), PALMA(l), dA.clone().multiplyScalar(0.95).addScaledVector(nA, 0.3), nA); // dedos quase esticados, um pouco curvos
  CAL[`${n}Thumb`] = giro(POLEGAR(l), MAO(l), dA.clone().multiplyScalar(0.5).addScaledVector(nA, 0.35).add(V(0, 0, 0.8)), dA); // polegar ao lado dos dedos, para a frente
}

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
function maisBaixo(M4) { // menor y da malha nesta pose (do cabelo, só o alto da cabeça: as pontas encostam no chão sem erguer o corpo)
  const S = M4.map((m, k) => { const b = J[JUNTAS[k][0]]; return m.clone().multiply(new T.Matrix4().makeTranslation(-b.x, -b.y, -b.z)).elements; }); let min = Infinity;
  for (let i = 0; i < nv; i++) { if (reg[i] % 10 === CABELO && !(P[i * 3 + 1] > 0.8)) continue; const x = P[i * 3]; const y = P[i * 3 + 1]; const z = P[i * 3 + 2]; let v = 0; for (let k = 0; k < 4; k++) { const w = WT[i * 4 + k]; if (w) { const s = S[JT[i * 4 + k]]; v += w * (s[1] * x + s[5] * y + s[9] * z + s[13]); } } if (v < min) min = v; }
  return min;
}
const ALTURA = 1.2; let y0 = Infinity; let y1 = -Infinity; for (let i = 0; i < nv; i++) { y0 = Math.min(y0, P[i * 3 + 1]); y1 = Math.max(y1, P[i * 3 + 1]); }
const esc = ALTURA / (y1 - y0);
const assados = Object.entries(CLIPES).map(([nome, c]) => {
  const n = Math.round(c.dur * FPS); const tempos = []; const rot = JUNTAS.map(() => []); const quadril = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n * c.dur; tempos.push(t); const pose = c.pose(c.ciclo && i === n ? 0 : t); const L = resolver(pose);
    const h = V(0, 0, 0); const m = globais(L, h); h.y = (pose.alt ?? 0) - maisBaixo(m) + y0; h.z = J.Hips.z + (pose.z ?? 0);
    quadril.push(-h.x * esc, (h.y - y0) * esc, -h.z * esc);
    L.forEach((q, k) => { const v = [-q.x, q.y, -q.z, q.w]; const a = rot[k]; if (a.length && a.at(-4) * v[0] + a.at(-3) * v[1] + a.at(-2) * v[2] + a.at(-1) * v[3] < 0) v.forEach((x, j) => { v[j] = -x; }); a.push(...v); });
  }
  return { nome, tempos, rot, quadril };
});

// ---------- GLB ----------
const doc = new Document(); const buf = doc.createBuffer(); const acc = (tipo, arr, norm = false) => doc.createAccessor().setType(tipo).setArray(arr).setNormalized(norm).setBuffer(buf);
doc.getRoot().getAsset().generator = 'scripts/antonella-tripo';
const jpg = await sharp(`${pasta}/atlas.png`).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer();
const tex = doc.createTexture('Atlas').setMimeType('image/jpeg').setImage(jpg);
const mat = (nome, dupla) => doc.createMaterial(nome).setBaseColorTexture(tex).setMetallicFactor(0).setRoughnessFactor(0.75).setDoubleSided(dupla);
const matCorpo = mat('Corpo', false); const matCabelo = mat('Cabelo', true);
const cena = doc.createScene('Antonella'); const raiz = doc.createNode('Antonella'); cena.addChild(raiz); const arm = doc.createNode('Armature'); raiz.addChild(arm);
const nos = JUNTAS.map(([n], k) => { const v = local0[k]; return doc.createNode(n).setTranslation([-v.x * esc, (k ? v.y : v.y - y0) * esc, -v.z * esc]); });
JUNTAS.forEach(([, pai], k) => (pai ? nos[idx[pai]] : arm).addChild(nos[k]));
const ibm = new Float32Array(16 * nos.length); JUNTAS.forEach(([n], k) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, J[n].x * esc, -(J[n].y - y0) * esc, J[n].z * esc, 1], k * 16));
const pele = doc.createSkin('Esqueleto').setSkeleton(nos[0]).setInverseBindMatrices(acc('MAT4', ibm)); nos.forEach((no) => pele.addJoint(no));
for (const [nome, material, teste] of [['Antonella_corpo', matCorpo, (r) => r % 10 !== CABELO], ['Antonella_cabelo', matCabelo, (r) => r % 10 === CABELO]]) {
  // no couro cabeludo as duas malhas se tocam: a face é do cabelo se a maioria dos vértices for
  const novo = new Map(); const ind = []; const ordem = [];
  for (let f = 0; f < I.length; f += 3) { const doCabelo = [0, 1, 2].filter((k) => reg[I[f + k]] % 10 === CABELO).length >= 2; if (doCabelo !== teste(CABELO)) continue; for (let k = 0; k < 3; k++) { const v = I[f + k]; if (!novo.has(v)) { novo.set(v, ordem.length); ordem.push(v); } ind.push(novo.get(v)); } }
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
