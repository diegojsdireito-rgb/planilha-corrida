// Antonella: articulações, pesos e calibração dos braços do modelo do Tripo (mãos na cintura, cabelo comprido).
import * as T from '../../jogos/vendor/three.module.min.js';
import { V, giro, suave } from './comum.mjs';

const [CABELO, PELE, TRONCO, BRACO_E, BRACO_D] = [0, 1, 2, 3, 4]; // as regiões gravadas por 2-antonella.py

export const nome = 'Antonella'; export const gerador = 'scripts/antonella-tripo'; export const altura = 1.2; export const triangulos = 44000; export const qualidade = 90;
export const MALHAS = [{ nome: 'Antonella_corpo', material: 'Corpo' }, { nome: 'Antonella_cabelo', material: 'Cabelo', dupla: true }];
export const malhaDe = (r) => (r % 10 === CABELO ? 1 : 0);
// do cabelo, só o alto da cabeça conta para achar o chão: as pontas encostam nele sem erguer o corpo
export const pisa = (r, y) => r % 10 !== CABELO || y > 0.8;

// articulações medidas na malha (altura 1, frente para +Z)
export const JUNTAS = [
  ['Hips', null, [0, 0.4, 0.012]], ['Spine', 'Hips', [0, 0.455, 0.01]], ['Chest', 'Spine', [0, 0.545, 0]], ['Neck', 'Chest', [0, 0.685, 0]], ['Head', 'Neck', [0, 0.745, -0.005]],
  ...[['Left', 1], ['Right', -1]].flatMap(([n, l]) => [
    [`${n}Shoulder`, 'Chest', [0.045 * l, 0.655, -0.01]], [`${n}Arm`, `${n}Shoulder`, [0.107 * l, 0.632, -0.014]], [`${n}ForeArm`, `${n}Arm`, [0.157 * l, 0.545, -0.03]], [`${n}Hand`, `${n}ForeArm`, [0.14 * l, 0.478, 0]],
    [`${n}Thumb`, `${n}Hand`, [0.124 * l, 0.478, -0.012]], [`${n}Fingers`, `${n}Hand`, [0.108 * l, 0.462, 0.053]],
    [`${n}UpLeg`, 'Hips', [0.058 * l, 0.385, 0.012]], [`${n}Leg`, `${n}UpLeg`, [0.066 * l, 0.25, 0.002]], [`${n}Foot`, `${n}Leg`, [0.078 * l, 0.125, -0.018]], [`${n}Toes`, `${n}Foot`, [0.098 * l, 0.035, 0.075]]]),
  ['HairBack1', 'Head', [0, 0.72, -0.07]], ['HairBack2', 'HairBack1', [0, 0.6, -0.085]], ['HairBack3', 'HairBack2', [0, 0.51, -0.08]],
  ['HairFront1', 'Head', [-0.085, 0.71, 0.035]], ['HairFront2', 'HairFront1', [-0.082, 0.62, 0.055]],
];

// quanto a posição pesa na redução: mais no rosto e nas mãos
export function detalhe(r, x, y, z) {
  const rosto = r === PELE ? suave(0.7, 0.75, y) * suave(-0.02, 0.05, z) : 0; const mao = r % 10 >= BRACO_E && y < 0.5 ? 1 : 0;
  return Math.max(rosto * 2.4, mao * 1.6, r === CABELO ? 0 : 0.35);
}

// direção da mão, dos dedos e do polegar no modelo original (mãos abraçando a cintura)
const PALMA = (l) => V(-0.93 * l, 0, -0.35); const MAO = (l) => V(-0.45 * l, -0.25, 0.85).normalize(); const DEDOS = (l) => V(-0.8 * l, -0.2, 0.55).normalize(); const POLEGAR = (l) => V(-0.86 * l, -0.06, -0.5).normalize();


export function pesos({ P, I, nv, reg, J }) { // devolve (i, soma) => soma(osso, peso) para cada vértice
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
  return (i, soma) => {
    const p = pt(i); const r = reg[i] % 10;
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
  };
}

// pose de referência dos braços: das mãos na cintura para uma pose em A
export function calibrar(J) {
  const CAL = {};
  for (const [n, l] of [['Left', 1], ['Right', -1]]) {
    const A = Math.SQRT1_2; const dA = V(A * l, -A, 0); const eixoA = dA.clone().cross(V(0, 0, 1));
    const du = J[`${n}ForeArm`].clone().sub(J[`${n}Arm`]); const df = J[`${n}Hand`].clone().sub(J[`${n}ForeArm`]); const eixo = du.clone().cross(df);
    CAL[`${n}Arm`] = giro(du, eixo, dA, eixoA); CAL[`${n}ForeArm`] = giro(df, eixo, dA, eixoA);
    CAL[`${n}Hand`] = giro(MAO(l), PALMA(l), dA, V(-A * l, -A, 0)); const nA = V(-A * l, -A, 0);
    CAL[`${n}Fingers`] = giro(DEDOS(l), PALMA(l), dA.clone().multiplyScalar(0.95).addScaledVector(nA, 0.3), nA); // dedos quase esticados, um pouco curvos
    CAL[`${n}Thumb`] = giro(POLEGAR(l), MAO(l), dA.clone().multiplyScalar(0.5).addScaledVector(nA, 0.35).add(V(0, 0, 0.8)), dA); // polegar ao lado dos dedos, para a frente
  }
  return CAL;
}

export const clipes = { fecha: 0.085 }; // no arquivo ela está de pernas abertas: na corrida, os pés ficam embaixo dos joelhos
