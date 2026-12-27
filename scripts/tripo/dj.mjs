// DJ: adulto em T-pose. Articulações medidas na malha (largura 1, frente para +Z).
import { Quaternion } from '../../jogos/vendor/three.module.min.js';
import { V, giro, suave } from './comum.mjs';

export const nome = 'DJ'; export const gerador = 'scripts/tripo'; export const altura = 1.8; export const triangulos = 40000; export const qualidade = 90;
export const clipes = { baixo: 0.52, cintura: 0, encolhe: 0.75, cotoveloReto: true };
export const MALHAS = [{ nome: 'DJ_corpo', material: 'Corpo' }, { nome: 'DJ_roupa', material: 'Escuro' }, { nome: 'DJ_calca', material: 'Claro' }];
export const malhaDe = (r) => (r === 5 ? 1 : r === 6 ? 2 : 0);
export const pisa = () => true;

export const JUNTAS = [
  ['Hips', null, [0, 0.46, 0]], ['Spine', 'Hips', [0, 0.53, 0]], ['Chest', 'Spine', [0, 0.63, -0.005]], ['Neck', 'Chest', [0, 0.785, -0.015]], ['Head', 'Neck', [0, 0.825, -0.008]],
  ...[['Left', 1], ['Right', -1]].flatMap(([n, l]) => [
    [`${n}Shoulder`, 'Chest', [0.05 * l, 0.768, -0.018]], [`${n}Arm`, `${n}Shoulder`, [0.13 * l, 0.757, -0.02]], [`${n}ForeArm`, `${n}Arm`, [0.262 * l, 0.744, -0.016]], [`${n}Hand`, `${n}ForeArm`, [0.41 * l, 0.739, -0.004]],
    [`${n}Thumb`, `${n}Hand`, [0.425 * l, 0.733, 0.014]], [`${n}Fingers`, `${n}Hand`, [0.452 * l, 0.739, -0.006]],
    [`${n}UpLeg`, 'Hips', [0.065 * l, 0.435, 0]], [`${n}Leg`, `${n}UpLeg`, [0.078 * l, 0.25, -0.008]], [`${n}Foot`, `${n}Leg`, [0.101 * l, 0.06, -0.035]], [`${n}Toes`, `${n}Foot`, [0.118 * l, 0.02, 0.03]]]),
];

export function detalhe(r, x, y) { // mais triângulos no rosto e nas mãos
  return Math.max(r === 1 ? 2.2 : 0, Math.abs(x) > 0.41 ? 1.4 : 0, 0.35);
}

export function pesos({ P, I, nv, J }) {
  // o peso do braço passa de 0 a 1 em volta da axila e do ombro, espalhado pela superfície
  const solda = new Map(); const chefe = new Int32Array(nv); const viz = Array.from({ length: nv }, () => new Set());
  for (let i = 0; i < nv; i++) { const k = `${P[i * 3].toFixed(5)},${P[i * 3 + 1].toFixed(5)},${P[i * 3 + 2].toFixed(5)}`; if (!solda.has(k)) solda.set(k, i); chefe[i] = solda.get(k); }
  for (let f = 0; f < I.length; f += 3) for (let a = 0; a < 3; a++) { const p = chefe[I[f + a]]; const q = chefe[I[f + (a + 1) % 3]]; if (p !== q) { viz[p].add(q); viz[q].add(p); } }
  const braco = [1, -1].map((l) => {
    const w = new Float32Array(nv); const fixo = new Uint8Array(nv);
    for (let i = 0; i < nv; i++) {
      const x = P[i * 3] * l; const y = P[i * 3 + 1];
      w[i] = suave(0.095, 0.185, x + (y - 0.757) * 0.35) * suave(0.63, 0.7, y);
      if (x > 0.2 && y > 0.66) { w[i] = 1; fixo[i] = 1; } else if (x < 0.07 || y < 0.6) { w[i] = 0; fixo[i] = 1; }
    }
    for (let it = 0; it < 60; it++) for (let i = 0; i < nv; i++) if (chefe[i] === i && !fixo[i] && viz[i].size) { let s = 0; for (const j of viz[i]) s += w[j]; w[i] = 0.5 * w[i] + 0.5 * s / viz[i].size; }
    for (let i = 0; i < nv; i++) w[i] = w[chefe[i]];
    return w;
  });
  return (i, soma) => {
    const x = P[i * 3]; const y = P[i * 3 + 1]; const z = P[i * 3 + 2]; let resto = 1;
    for (const [k, n, l] of [[0, 'Left', 1], [1, 'Right', -1]]) {
      const b = braco[k][i]; if (b <= 0) continue; const ax = x * l;
      const ante = suave(0.228, 0.296, ax); const mao = suave(0.398, 0.424, ax);
      const pol = mao * suave(0.012, 0.024, z) * suave(0.418, 0.432, ax) * suave(0.462, 0.452, ax); const ded = (mao - pol) * suave(0.444, 0.46, ax);
      soma(`${n}Arm`, b * (1 - ante)); soma(`${n}ForeArm`, b * (ante - mao)); soma(`${n}Thumb`, b * pol); soma(`${n}Fingers`, b * ded); soma(`${n}Hand`, b * (mao - pol - ded)); resto -= b;
    }
    resto = Math.max(0, resto); if (!resto) return;
    // a cabeça começa logo acima da gola, que sobe do queixo para a nuca; a gola fica com o tronco
    const d = y - (0.8226 - 0.626 * z); const meio = suave(0.085, 0.062, Math.abs(x));
    const cabeca = suave(-0.012, 0.012, d) * meio; const pesc = suave(-0.05, -0.008, d) * meio * (1 - cabeca) * suave(0.76, 0.785, y);
    // a barra da blusa e da jaqueta (até y = 0,455) fica com o quadril; as pernas começam embaixo dela
    const perna = suave(0.462, 0.375, y); const tronco = resto * (1 - perna) * (1 - cabeca - pesc); soma('Head', resto * cabeca); soma('Neck', resto * pesc);
    const ombro = suave(0.055, 0.125, Math.abs(x)) * suave(0.66, 0.76, y); soma(x > 0 ? 'LeftShoulder' : 'RightShoulder', tronco * ombro); const v = tronco * (1 - ombro);
    const peito = suave(0.57, 0.67, y); const esp = suave(0.48, 0.57, y) * (1 - peito); soma('Chest', v * peito); soma('Spine', v * esp); soma('Hips', v * (1 - peito - esp));
    if (perna > 0) {
      const esq = suave(-0.016, 0.016, x) * suave(0.36, 0.42, y) + (x > 0 ? 1 : 0) * (1 - suave(0.36, 0.42, y));
      for (const [n, q0] of [['Left', esq], ['Right', 1 - esq]]) {
        const q = resto * perna * q0; const pe = suave(0.075, 0.045, y); const dedo = pe * suave(0.012, 0.045, z); const canela = suave(0.295, 0.205, y);
        soma(`${n}UpLeg`, q * (1 - canela)); soma(`${n}Leg`, q * canela * (1 - pe)); soma(`${n}Foot`, q * canela * (pe - dedo)); soma(`${n}Toes`, q * canela * dedo);
      }
    }
  };
}

export function calibrar(J) { // do braço aberto em T para a pose em A, com a palma virada para o corpo
  const CAL = {}; const A = Math.SQRT1_2; const eixo = V(0, 0, 1);
  for (const [n, l] of [['Left', 1], ['Right', -1]]) {
    CAL[`${n}Shoulder`] = new Quaternion().setFromAxisAngle(eixo, -0.22 * l); // ombros relaxados (em T eles sobem)
    CAL[`${n}UpLeg`] = new Quaternion().setFromAxisAngle(eixo, -0.1 * l); CAL[`${n}Leg`] = CAL[`${n}UpLeg`].clone(); // pés mais juntos do que no arquivo
    const du = J[`${n}Hand`].clone().sub(J[`${n}Arm`]); const q = giro(du, V(0, -1, 0), V(A * l, -A, 0), V(-A * l, -A, 0));
    for (const o of ['Arm', 'ForeArm', 'Hand', 'Thumb']) CAL[n + o] = q.clone();
    CAL[`${n}Fingers`] = giro(du, V(0, -1, 0), V(A * l, -A, 0).multiplyScalar(0.95).add(V(-A * l, -A, 0).multiplyScalar(0.3)), V(-A * l, -A, 0)); // dedos um pouco curvos
  }
  return CAL;
}
