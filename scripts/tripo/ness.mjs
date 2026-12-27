// Ness: adulta em T-pose, de cabelo comprido solto. Articulações medidas na malha (altura 1, frente para +Z).
import { Quaternion } from '../../jogos/vendor/three.module.min.js';
import { V, giro, suave } from './comum.mjs';

export const nome = 'Ness'; export const gerador = 'scripts/tripo'; export const altura = 1.65; export const triangulos = 42000; export const qualidade = 90;
export const clipes = { baixo: 0.56, cintura: 0, encolhe: 0.85, cotoveloReto: true };
export const MALHAS = [{ nome: 'Ness_corpo', material: 'Corpo' }, { nome: 'Ness_cabelo', material: 'Cabelo', dupla: true }, { nome: 'Ness_roupa', material: 'Escuro' }];
export const malhaDe = (r) => (r === 0 ? 1 : r === 5 ? 2 : 0);
export const pisa = () => true;

export const JUNTAS = [
  ['Hips', null, [0, 0.5, -0.015]], ['Spine', 'Hips', [0, 0.57, -0.015]], ['Chest', 'Spine', [0, 0.66, -0.02]], ['Neck', 'Chest', [-0.005, 0.79, -0.028]], ['Head', 'Neck', [-0.01, 0.83, -0.015]],
  ...[['Left', 1], ['Right', -1]].flatMap(([n, l]) => [
    [`${n}Shoulder`, 'Chest', [0.045 * l, 0.77, -0.03]], [`${n}Arm`, `${n}Shoulder`, [0.112 * l, 0.757, -0.03]], [`${n}ForeArm`, `${n}Arm`, [0.225 * l, 0.756, -0.03]], [`${n}Hand`, `${n}ForeArm`, [0.345 * l, 0.756, -0.032]],
    [`${n}Thumb`, `${n}Hand`, [0.365 * l, 0.75, -0.01]], [`${n}Fingers`, `${n}Hand`, [0.397 * l, 0.756, -0.036]],
    [`${n}UpLeg`, 'Hips', [0.06 * l, 0.46, -0.015]], [`${n}Leg`, `${n}UpLeg`, [0.066 * l, 0.27, -0.02]], [`${n}Foot`, `${n}Leg`, [0.067 * l, 0.06, -0.035]], [`${n}Toes`, `${n}Foot`, [0.068 * l, 0.022, 0.035]]]),
  ['HairBack1', 'Head', [0, 0.82, -0.06]], ['HairBack2', 'HairBack1', [0, 0.75, -0.075]], ['HairBack3', 'HairBack2', [0, 0.69, -0.08]],
  ['HairFront1', 'Head', [0, 0.82, 0.03]], ['HairFront2', 'HairFront1', [0, 0.72, 0.06]],
];

export function detalhe(r, x, y) { // mais triângulos no rosto e nas mãos
  return Math.max(r === 1 && y > 0.8 ? 2.6 : 0, Math.abs(x) > 0.34 ? 1.5 : 0, r === 0 ? 0.1 : 0.35);
}

export function pesos({ P, I, nv, reg, J }) {
  // o peso do braço passa de 0 a 1 em volta da axila e do ombro, espalhado pela superfície
  const solda = new Map(); const chefe = new Int32Array(nv); const viz = Array.from({ length: nv }, () => new Set());
  for (let i = 0; i < nv; i++) { const k = `${P[i * 3].toFixed(5)},${P[i * 3 + 1].toFixed(5)},${P[i * 3 + 2].toFixed(5)}`; if (!solda.has(k)) solda.set(k, i); chefe[i] = solda.get(k); }
  for (let f = 0; f < I.length; f += 3) for (let a = 0; a < 3; a++) { const p = chefe[I[f + a]]; const q = chefe[I[f + (a + 1) % 3]]; if (p !== q) { viz[p].add(q); viz[q].add(p); } }
  const cabelo = new Uint8Array(nv); for (let i = 0; i < nv; i++) if (reg[i] === 0) cabelo[chefe[i]] = 1;
  const braco = [1, -1].map((l) => {
    const w = new Float32Array(nv); const fixo = new Uint8Array(nv);
    for (let i = 0; i < nv; i++) {
      const x = P[i * 3] * l; const y = P[i * 3 + 1];
      w[i] = suave(0.08, 0.15, x + (y - 0.757) * 0.35) * suave(0.655, 0.715, y);
      if (cabelo[chefe[i]] || x < 0.06 || y < 0.62) { w[i] = 0; fixo[i] = 1; } else if (x > 0.165 && y > 0.68) { w[i] = 1; fixo[i] = 1; } // o cabelo nunca vai com o braço
    }
    for (let it = 0; it < 50; it++) for (let i = 0; i < nv; i++) if (chefe[i] === i && !fixo[i] && viz[i].size) { let s = 0; for (const j of viz[i]) s += w[j]; w[i] = 0.5 * w[i] + 0.5 * s / viz[i].size; }
    for (let i = 0; i < nv; i++) w[i] = w[chefe[i]];
    return w;
  });
  return (i, soma) => {
    const x = P[i * 3]; const y = P[i * 3 + 1]; const z = P[i * 3 + 2]; let resto = 1;
    for (const [k, n, l] of [[0, 'Left', 1], [1, 'Right', -1]]) {
      const b = braco[k][i]; if (b <= 0) continue; const ax = x * l;
      const ante = suave(0.194, 0.256, ax); const mao = suave(0.336, 0.356, ax);
      const pol = mao * suave(-0.016, -0.006, z) * suave(0.355, 0.37, ax) * suave(0.418, 0.412, ax) * suave(0.757, 0.75, y); const ded = (mao - pol) * suave(0.388, 0.406, ax);
      soma(`${n}Arm`, b * (1 - ante)); soma(`${n}ForeArm`, b * (ante - mao)); soma(`${n}Thumb`, b * pol); soma(`${n}Fingers`, b * ded); soma(`${n}Hand`, b * (mao - pol - ded)); resto -= b;
    }
    resto = Math.max(0, resto); if (!resto) return;
    const peito = suave(0.6, 0.7, y); const esp = suave(0.52, 0.6, y) * (1 - peito); const tronco = (v) => { soma('Chest', v * peito); soma('Spine', v * esp); soma('Hips', v * (1 - peito - esp)); };
    if (cabelo[chefe[i]]) { // do queixo para baixo o cabelo descansa no tronco e balança um pouco nas pontas
      const cab = suave(0.77, 0.86, y); soma('Head', resto * cab); const v = resto * (1 - cab); const tras = suave(0.02, -0.03, z);
      const solto = 0.6 * suave(0.8, 0.68, y) * tras + 0.3 * suave(0.78, 0.64, y) * (1 - tras); tronco(v * (1 - solto));
      const b2 = suave(0.77, 0.72, y); const b3 = suave(0.71, 0.66, y); const f2 = suave(0.75, 0.68, y); const vt = v * solto * tras; const vf = v * solto * (1 - tras);
      soma('HairBack1', vt * (1 - b2)); soma('HairBack2', vt * b2 * (1 - b3)); soma('HairBack3', vt * b2 * b3); soma('HairFront1', vf * (1 - f2)); soma('HairFront2', vf * f2); return;
    }
    const cabeca = reg[i] === 1 ? 1 : suave(0.805, 0.83, y); const pesc = suave(0.77, 0.8, y) * (1 - cabeca); // a gola alta dobra com o pescoço
    // a barra da jaqueta e a bolsa ficam com o quadril; as pernas começam embaixo delas
    const perna = z > 0.052 && y > 0.465 ? 0 : suave(0.485, 0.4, y); const t = resto * (1 - perna) * (1 - cabeca - pesc); soma('Head', resto * cabeca); soma('Neck', resto * pesc);
    const ombro = suave(0.045, 0.1, Math.abs(x)) * suave(0.68, 0.76, y) * (1 - cabeca - pesc); soma(x > 0 ? 'LeftShoulder' : 'RightShoulder', t * ombro); tronco(t * (1 - ombro));
    if (perna > 0) {
      const esq = suave(-0.014, 0.014, x) * suave(0.42, 0.47, y) + (x > 0 ? 1 : 0) * (1 - suave(0.42, 0.47, y));
      for (const [n, q0] of [['Left', esq], ['Right', 1 - esq]]) {
        const q = resto * perna * q0; const pe = suave(0.078, 0.048, y); const dedo = pe * suave(0.015, 0.055, z); const canela = suave(0.315, 0.225, y);
        soma(`${n}UpLeg`, q * (1 - canela)); soma(`${n}Leg`, q * canela * (1 - pe)); soma(`${n}Foot`, q * canela * (pe - dedo)); soma(`${n}Toes`, q * canela * dedo);
      }
    }
  };
}

export function calibrar(J) { // do braço aberto em T para a pose em A, com a palma virada para o corpo
  const CAL = {}; const A = Math.SQRT1_2; const eixo = V(0, 0, 1);
  CAL.Head = new Quaternion().setFromAxisAngle(V(0, 1, 0), 0.24); // no arquivo ela olha um pouco para o lado
  for (const [n, l] of [['Left', 1], ['Right', -1]]) {
    CAL[`${n}Shoulder`] = new Quaternion().setFromAxisAngle(eixo, -0.22 * l); // ombros relaxados (em T eles sobem)
    CAL[`${n}UpLeg`] = new Quaternion().setFromAxisAngle(eixo, -0.02 * l); CAL[`${n}Leg`] = CAL[`${n}UpLeg`].clone(); // pés mais juntos do que no arquivo
    const du = J[`${n}Hand`].clone().sub(J[`${n}Arm`]); const q = giro(du, V(0, -1, 0), V(A * l, -A, 0), V(-A * l, -A, 0));
    for (const o of ['Arm', 'ForeArm', 'Hand', 'Thumb']) CAL[n + o] = q.clone();
    CAL[`${n}Fingers`] = giro(du, V(0, -1, 0), V(A * l, -A, 0).multiplyScalar(0.95).add(V(-A * l, -A, 0).multiplyScalar(0.3)), V(-A * l, -A, 0)); // dedos um pouco curvos
  }
  return CAL;
}
