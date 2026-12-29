// Os clipes (sete do jogo e dois extras, para o skate e o patinete) dos personagens. Cada um é uma função do tempo que devolve a rotação de cada osso
// (Euler XYZ em radianos, de frente para +Z e o lado esquerdo em +X) e a altura do ponto
// mais baixo do corpo em relação ao chão (`alt`); o exportador põe o quadril na altura certa.
// Braços: a referência é uma pose em A (45°), não a pose do arquivo; `cintura: 1` traz de volta
// as mãos na cintura do modelo original.
import { Euler, Matrix4, Quaternion, Vector3 } from '../../jogos/vendor/three.module.min.js';

const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mistura = (a, b, w) => { const r = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const vazio = Array.isArray(a[k] ?? b[k]) ? [0, 0, 0] : 0; const x = a[k] ?? vazio; const y = b[k] ?? vazio; r[k] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * w) : x + (y - x) * w; } return r; };
const chaves = (lista) => (t) => { for (let k = 1; k < lista.length; k++) if (t <= lista[k][0]) return mistura(lista[k - 1][1], lista[k][1], suave(lista[k - 1][0], lista[k][0], t)); return lista.at(-1)[1]; };
// braço apontado por direção: `para` é para onde o braço vai e `dobra`, para que lado o cotovelo fecha
const braco = (l, para, dobra) => {
  const base = (d, n) => { const a = new Vector3(...d).normalize(); const v = new Vector3(...n); const b = v.addScaledVector(a, -v.dot(a)).normalize(); return new Matrix4().makeBasis(a, b, a.clone().cross(b)); };
  const e = new Euler().setFromRotationMatrix(base(para, dobra).multiply(base([l, -1, 0], [0, 0, 1]).transpose()), 'XYZ'); return [e.x, e.y, e.z];
};
const flexao = (l, a) => { const e = new Euler().setFromQuaternion(new Quaternion().setFromAxisAngle(new Vector3(-Math.SQRT1_2, -Math.SQRT1_2 * l, 0), a), 'XYZ'); return [e.x, e.y, e.z]; };
// coxa que balança reta para a frente e para trás, seja qual for o giro da bacia (sem isso os joelhos se
// juntam e os pés se afastam); `abre` é a inclinação da perna inteira para o lado
const perna = (bacia, frente, abre) => {
  const q = new Quaternion().setFromEuler(new Euler(...bacia, 'XYZ')).invert().multiply(new Quaternion().setFromEuler(new Euler(0, 0, abre))).multiply(new Quaternion().setFromEuler(new Euler(frente, 0, 0)));
  const e = new Euler().setFromQuaternion(q, 'XYZ'); return [e.x, e.y, e.z];
};
const PI2 = 2 * Math.PI;
const GRAU = Math.PI / 180;
// curva fechada que passa pelos pontos [fase, valor] (Catmull-Rom), para os ângulos de uma passada
const volta = (pts) => (p) => {
  const n = pts.length; const x = ((p % 1) + 1) % 1; let k = 0; while (k < n - 1 && pts[k + 1][0] <= x) k++;
  const at = (i) => { const j = ((i % n) + n) % n; return [pts[j][0] + Math.floor(i / n), pts[j][1]]; };
  const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)]; const h = c[0] - b[0]; const u = (x - b[0]) / h;
  const mb = (c[1] - a[1]) / (c[0] - a[0]) * h; const mc = (d[1] - b[1]) / (d[0] - b[0]) * h;
  return (2 * u ** 3 - 3 * u ** 2 + 1) * b[1] + (u ** 3 - 2 * u ** 2 + u) * mb + (-2 * u ** 3 + 3 * u ** 2) * c[1] + (u ** 3 - u ** 2) * mc;
};
// uma passada de arrancada, do toque do pé no chão (0) até o próximo toque do mesmo pé (1). A impulsão é em
// 0,31 e, até o outro pé tocar (0,5), o corpo está no ar: é esse voo que separa correr de andar.
const COXA = volta([[0, 38], [0.09, 26], [0.2, -6], [0.31, -36], [0.4, -28], [0.52, 10], [0.65, 62], [0.76, 84], [0.88, 62]]);
const JOELHO = volta([[0, 20], [0.1, 44], [0.2, 32], [0.31, 12], [0.41, 74], [0.54, 126], [0.66, 116], [0.78, 74], [0.91, 24]]);
const PE = volta([[0, -4], [0.1, -20], [0.2, -8], [0.31, 38], [0.42, 32], [0.58, 12], [0.8, -10], [0.92, -10]]);
const DEDOS = volta([[0, 0], [0.16, 0], [0.27, -34], [0.34, -8], [0.48, 0], [0.8, 0]]);
const OMBRO = volta([[0, -66], [0.12, -50], [0.3, 6], [0.5, 58], [0.62, 44], [0.8, -16]]); // o braço vai com a perna do outro lado
const COTOVELO = volta([[0, 100], [0.25, 76], [0.5, 112], [0.75, 80]]);

// `baixo`: da pose em A até o braço solto ao lado do corpo (a roupa e o quadril são largos);
// `cintura`: a parada fica com as mãos na cintura do arquivo; `encolhe`: quanto as pernas
// dobram na cambalhota; `cotoveloReto`: na corrida o antebraço vai para a frente, não para fora
export function criarClipes({ baixo: BAIXO = 0.5, cintura = 1, encolhe = 1, cotoveloReto = false, fecha = 0.02 } = {}) {
  const bracos = (abre = 0, frente = 0, cot = -0.3) => ({ LeftArm: [frente, 0, -BAIXO + abre], RightArm: [frente, 0, BAIXO - abre], LeftForeArm: [cot, 0, 0], RightForeArm: [cot, 0, 0] });
  const DE_PE = { ...bracos(), Spine: [0.01, 0, 0] };

  const MAO_SOLTA = { LeftFingers: [0, 0, -0.45], RightFingers: [0, 0, 0.45] };

  const CLIPES = {
    parada: { dur: 6, ciclo: true, pose: (t) => { // respira, passa o peso de uma perna para a outra e olha em volta
      const w = Math.sin(PI2 * t / 6); const b = Math.sin(PI2 * t / 3); const olha = Math.sin(PI2 * t / 6 + 0.9) + 0.35 * Math.sin(PI2 * t / 2);
      return { ...(cintura ? { cintura: 1 } : { ...DE_PE, LeftArm: [0.03 * b, 0, -BAIXO + 0.03 * w], RightArm: [-0.03 * b, 0, BAIXO + 0.03 * w], LeftForeArm: flexao(1, 0.35 + 0.05 * b), RightForeArm: flexao(-1, 0.35 - 0.05 * b) }), x: 0.014 * w,
        Hips: [0, 0.03 * w, 0.035 * w], LeftUpLeg: [-0.03 - 0.05 * Math.max(0, -w), 0, -0.055 * w], RightUpLeg: [-0.03 - 0.05 * Math.max(0, w), 0, -0.055 * w], LeftLeg: [0.05 + 0.12 * Math.max(0, -w), 0, 0], RightLeg: [0.05 + 0.12 * Math.max(0, w), 0, 0], LeftFoot: [-0.02 - 0.07 * Math.max(0, -w), 0, 0.02 * w], RightFoot: [-0.02 - 0.07 * Math.max(0, w), 0, 0.02 * w],
        Spine: [0.012 * b, 0, -0.03 * w], Chest: [-0.022 * b, 0, -0.012 * w], Neck: [0, 0.05 * olha, 0], Head: [0.015 * b, 0.09 * olha, 0.035 * w],
        ...(cintura ? {} : MAO_SOLTA),
        HairBack1: [0.012 * b, 0, 0.012 * w], HairBack2: [0.01 * b, 0, 0.015 * Math.sin(PI2 * t / 6 - 0.8)], HairBack3: [0.015 * b, 0, 0.02 * Math.sin(PI2 * t / 6 - 1.4)], HairFront2: [0, 0, 0.012 * w] };
    } },
    correr: { dur: 0.64, ciclo: true, fps: 60, liso: true, pose: (t) => {
      const p = t / 0.64; const c = (d, k = 1) => Math.cos(PI2 * k * (p - d)); // p = 0: o pé esquerdo toca o chão
      const meia = (p * 2) % 1; const voo = meia > 0.62 ? Math.sin(Math.PI * (meia - 0.62) / 0.38) : 0; // entre um pé e outro, os dois no ar
      const r = { alt: 0.1 * voo, x: 0.034 * c(0.15),
        // a bacia avança com a perna da frente e sobe do lado que apoia; o peito gira ao contrário e a cabeça fica firme
        Hips: [0.14, -0.26 * c(0.95), 0.13 * c(0.15)], Spine: [0.11 + 0.04 * c(0.12, 2), 0.28 * c(0.97), -0.12 * c(0.15)], Chest: [0.08 + 0.05 * c(0.16, 2), 0.36 * c(0), -0.14 * c(0.18)],
        Neck: [-0.1, -0.15 * c(0), 0.03 * c(0.2)], Head: [-0.15 - 0.06 * c(0.2, 2), -0.12 * c(0.03), 0.09 * c(0.25)],
        HairBack1: [0.2 + 0.12 * c(0.3, 2), 0, 0.3 * c(0.3)], HairBack2: [0.16 + 0.18 * c(0.38, 2), 0, 0.34 * c(0.4)], HairBack3: [0.16 + 0.24 * c(0.46, 2), 0, 0.38 * c(0.5)],
        HairFront1: [0.02 + 0.03 * c(0.3, 2), 0, 0.06 * c(0.3)], HairFront2: [-0.06 + 0.1 * c(0.36, 2), 0, 0.1 * c(0.38)] };
      for (const [n, d, l] of [['Left', 0, 1], ['Right', 0.5, -1]]) {
        const q = p + d; const frente = OMBRO(q - 0.03); const atras = Math.max(0, -frente) / 66;
        r[`${n}UpLeg`] = perna(r.Hips, -COXA(q) * GRAU, -l * fecha);
        r[`${n}Leg`] = [JOELHO(q) * GRAU, 0, 0]; r[`${n}Foot`] = [PE(q) * GRAU, 0, 0]; r[`${n}Toes`] = [DEDOS(q) * GRAU, 0, 0];
        r[`${n}Shoulder`] = [0, -l * 0.2 * Math.sin(frente * GRAU), l * 0.06 * c(0.1, 2)];
        // o cotovelo abre e sobe quando vai para trás: visto de costas, é ele que mostra o balanço
        r[`${n}Arm`] = [-frente * GRAU, -l * (0.28 + 0.25 * Math.max(0, frente) / 58), l * (-BAIXO + 0.42 + 0.26 * atras)];
        r[`${n}ForeArm`] = flexao(l, COTOVELO(q - 0.05) * GRAU); r[`${n}Hand`] = [0, 0, -l * 0.1 + 0.12 * c(0.2 + d)];
        r[`${n}Fingers`] = [0, 0, -l * 1.15]; r[`${n}Thumb`] = [0, 0, -l * 0.35];
      }
      return r;
    } },
    pular: { dur: 1, ciclo: false, pose: chaves([
      [0, DE_PE],
      [0.14, { ...bracos(0.1, 0.6, -0.3), Spine: [0.3, 0, 0], Head: [-0.2, 0, 0], LeftUpLeg: [-0.75, 0, 0.03], RightUpLeg: [-0.75, 0, -0.03], LeftLeg: [1.3, 0, 0], RightLeg: [1.3, 0, 0], LeftFoot: [-0.5, 0, 0], RightFoot: [-0.5, 0, 0], HairBack1: [0.05, 0, 0] }],
      [0.24, { LeftArm: [0.5, 0, -BAIXO + 0.35], RightArm: [-2.1, 0.2, BAIXO - 0.25], LeftForeArm: flexao(1, 1.2), RightForeArm: flexao(-1, 0.7), LeftFingers: [0, 0, -0.7], RightFingers: [0, 0, 0.7], alt: 0.06, Hips: [0.05, 0.14, 0], Spine: [0.08, -0.12, 0], Chest: [0, -0.14, 0], Head: [-0.16, 0.12, 0], LeftUpLeg: [-1.15, 0, 0.02], RightUpLeg: [0.42, 0, -0.02], LeftLeg: [1.35, 0, 0], RightLeg: [0.22, 0, 0], LeftFoot: [0.1, 0, 0], RightFoot: [0.6, 0, 0], RightToes: [-0.2, 0, 0], HairBack1: [-0.04, 0, 0], HairBack2: [-0.05, 0, 0] }],
      [0.48, { LeftArm: [-0.35, 0, -BAIXO + 0.75], RightArm: [-1.1, 0.1, BAIXO - 0.6], LeftForeArm: flexao(1, 0.95), RightForeArm: flexao(-1, 0.9), LeftFingers: [0, 0, -0.7], RightFingers: [0, 0, 0.7], alt: 0.42, Hips: [0.08, 0.06, 0], Spine: [0.18, -0.05, 0], Chest: [0.05, -0.06, 0], Head: [-0.16, 0.05, 0], LeftUpLeg: [-1.2, 0, 0.05], RightUpLeg: [-0.3, 0, -0.05], LeftLeg: [1.25, 0, 0], RightLeg: [1.35, 0, 0], LeftFoot: [0.15, 0, 0], RightFoot: [0.45, 0, 0], HairBack1: [0.1, 0, 0], HairBack2: [0.1, 0, 0], HairBack3: [0.1, 0, 0] }],
      [0.68, { LeftArm: [-0.45, 0, -BAIXO + 0.95], RightArm: [-0.25, 0, BAIXO - 0.85], LeftForeArm: flexao(1, 0.6), RightForeArm: flexao(-1, 0.75), LeftFingers: [0, 0, -0.7], RightFingers: [0, 0, 0.7], alt: 0.16, Spine: [0.1, 0, 0], Head: [0.02, 0, 0], LeftUpLeg: [-0.72, 0, 0.04], RightUpLeg: [-0.15, 0, -0.04], LeftLeg: [0.42, 0, 0], RightLeg: [0.75, 0, 0], LeftFoot: [0.1, 0, 0], RightFoot: [0.3, 0, 0], HairBack1: [0.24, 0, 0], HairBack2: [0.24, 0, 0], HairBack3: [0.25, 0, 0] }],
      [0.76, { LeftArm: [-0.2, 0, -BAIXO + 0.7], RightArm: [-0.4, 0, BAIXO - 0.6], LeftForeArm: flexao(1, 0.8), RightForeArm: flexao(-1, 0.9), LeftFingers: [0, 0, -0.7], RightFingers: [0, 0, 0.7], alt: 0, Spine: [0.14, 0, 0], LeftUpLeg: [-0.6, 0, 0.03], RightUpLeg: [-0.1, 0, -0.04], LeftLeg: [0.42, 0, 0], RightLeg: [0.7, 0, 0], LeftFoot: [0.02, 0, 0], RightFoot: [0.25, 0, 0], HairBack1: [0.2, 0, 0], HairBack2: [0.22, 0, 0], HairBack3: [0.25, 0, 0] }],
      [0.86, { LeftArm: [0.35, 0, -BAIXO + 0.35], RightArm: [-0.55, 0, BAIXO - 0.3], LeftForeArm: flexao(1, 1.1), RightForeArm: flexao(-1, 1.3), LeftFingers: [0, 0, -0.7], RightFingers: [0, 0, 0.7], Spine: [0.26, 0.08, 0], Head: [-0.2, 0, 0], LeftUpLeg: [-0.75, 0, 0.02], RightUpLeg: [-0.2, 0, -0.02], LeftLeg: [1.05, 0, 0], RightLeg: [1.15, 0, 0], LeftFoot: [-0.35, 0, 0], RightFoot: [0.3, 0, 0] }],
      [1, DE_PE],
    ]) },
    cambalhota: { dur: 0.9, ciclo: false, pose: (t) => {
      const g = suave(0, 0.13, t) * (1 - suave(0.76, 0.9, t)); // quanto ela está encolhida
      const u = Math.min(1, Math.max(0, (t - 0.1) / 0.68)); const ang = PI2 * (0.5 - 0.5 * Math.cos(Math.PI * u)); // o jogo usa esta mesma conta
      const bola = { ...bracos(0.2, -1.1, -1.2), Spine: [0.45, 0, 0], Chest: [0.3, 0, 0], Neck: [0.2, 0, 0], Head: [0.22, 0, 0], LeftUpLeg: [-1.65 * encolhe, 0, 0.1], RightUpLeg: [-1.65 * encolhe, 0, -0.1], LeftLeg: [2.0, 0, 0], RightLeg: [2.0, 0, 0], LeftFoot: [0.25, 0, 0], RightFoot: [0.25, 0, 0], HairBack1: [-0.05, 0, 0], HairBack2: [-0.12, 0, 0], HairBack3: [-0.12, 0, 0] };
      const r = mistura(DE_PE, bola, g); r.Hips = [ang, 0, 0];
      r.z = 0.09 * g * Math.sin(ang); // o meio da bolinha fica no lugar enquanto o quadril gira em volta
      return r;
    } },
    cair: { dur: 1.3, ciclo: false, pose: chaves([ // tropeça para trás e senta no chão
      [0, DE_PE],
      [0.12, { ...bracos(0.5, -2.2, -0.4), alt: 0.03, Spine: [-0.25, 0, 0], Chest: [-0.08, 0, 0], Head: [-0.12, 0, 0], LeftUpLeg: [-0.45, 0, 0.04], RightUpLeg: [0.05, 0, -0.04], LeftLeg: [0.55, 0, 0], RightLeg: [0.2, 0, 0], HairBack1: [-0.05, 0, 0] }],
      [0.45, { ...bracos(1.1, -1.1, -0.3), alt: 0.02, Hips: [-0.3, 0, 0], Spine: [-0.05, 0, 0], Head: [0.15, 0, 0], LeftUpLeg: [-0.95, 0, 0.08], RightUpLeg: [-0.75, 0, -0.08], LeftLeg: [0.6, 0, 0], RightLeg: [0.5, 0, 0], HairBack1: [0.15, 0, 0], HairBack2: [0.2, 0, 0], HairBack3: [0.2, 0, 0] }],
      [0.7, { ...bracos(0.5, 0.5, -0.2), Hips: [-0.12, 0, 0], Spine: [-0.08, 0, 0], Head: [0.12, 0, 0], LeftUpLeg: [-1.6, 0, 0.16], RightUpLeg: [-1.56, 0, -0.18], LeftLeg: [0.06, 0, 0], RightLeg: [0.1, 0, 0], HairBack1: [0.1, 0, 0], HairBack2: [0.35, 0, 0], HairBack3: [0.5, 0, 0] }],
      [0.84, { ...bracos(0.5, 0.45, -0.25), Hips: [-0.08, 0, 0], Spine: [0.02, 0, 0], Head: [0.2, 0, 0], LeftUpLeg: [-1.6, 0, 0.16], RightUpLeg: [-1.56, 0, -0.18], LeftLeg: [0.12, 0, 0], RightLeg: [0.16, 0, 0], HairBack1: [0.1, 0, 0], HairBack2: [0.35, 0, 0], HairBack3: [0.5, 0, 0] }],
      [1.3, { ...bracos(0.5, 0.5, -0.2), Hips: [-0.12, 0, 0], Spine: [-0.04, 0, 0], Head: [0.1, 0.1, 0.16], LeftUpLeg: [-1.6, 0, 0.16], RightUpLeg: [-1.56, 0, -0.18], LeftLeg: [0.06, 0, 0], RightLeg: [0.1, 0, 0], HairBack1: [0.1, 0, 0], HairBack2: [0.35, 0, 0], HairBack3: [0.5, 0, 0] }],
    ]) },
    acenar: { dur: 2, ciclo: true, pose: (t) => { // acena com a mão esquerda (o lado sem cabelo na frente)
      const w = Math.sin(Math.PI * t); const a = Math.sin(PI2 * 3 * t);
      return { Hips: [0, 0, 0.02 * w], Spine: [0.01, -0.04, -0.015 * w], Head: [-0.02, 0.08, -0.08 - 0.03 * w],
        LeftShoulder: [0, 0, 0.3], LeftArm: braco(1, [1, -0.45, 0.3], [-0.1, 1, 0.15]), LeftForeArm: flexao(1, 1.3 + 0.3 * a), LeftHand: flexao(1, -0.1 + 0.15 * Math.sin(PI2 * 3 * t - 0.6)),
        RightArm: [0.02, 0, BAIXO - 0.05], RightForeArm: [-0.3, 0, 0],
        HairBack1: [0.01, 0, 0.02 * w], HairBack2: [0.01, 0, 0.03 * Math.sin(Math.PI * t - 0.7) + 0.03 * Math.sin(0.7)] };
    } },
    dancar: { dur: 2.4, ciclo: true, pose: (t) => {
      const b = PI2 * t / 0.6; const s = Math.sin(b / 2); const s2 = -s;
      return { alt: 0, Hips: [0, 0.14 * Math.sin(b / 4), 0.09 * s], Spine: [0.03, -0.1 * Math.sin(b / 4), -0.08 * s], Chest: [0, -0.08 * Math.sin(b / 4), -0.03 * s], Head: [-0.03 + 0.05 * Math.cos(b), 0.15 * s, 0.09 * s],
        LeftUpLeg: [-0.18 - 0.2 * Math.max(0, s) - 0.08 * Math.cos(b), 0, 0.03 - 0.1 * s], RightUpLeg: [-0.18 - 0.2 * Math.max(0, s2) - 0.08 * Math.cos(b), 0, -0.03 - 0.1 * s],
        LeftLeg: [0.34 + 0.35 * Math.max(0, s) + 0.16 * Math.cos(b), 0, 0], RightLeg: [0.34 + 0.35 * Math.max(0, s2) + 0.16 * Math.cos(b), 0, 0],
        LeftFoot: [-0.16 - 0.12 * Math.max(0, s) - 0.08 * Math.cos(b), 0, 0], RightFoot: [-0.16 - 0.12 * Math.max(0, s2) - 0.08 * Math.cos(b), 0, 0],
        LeftShoulder: [0, 0, 0.22 + 0.1 * s], RightShoulder: [0, 0, -(0.22 + 0.1 * s2)], LeftArm: braco(1, [1, -0.45 + 0.2 * s, 0.35], [-0.1, 1, 0.3]), RightArm: braco(-1, [-1, -0.45 + 0.2 * s2, 0.35], [0.1, 1, 0.3]),
        LeftForeArm: flexao(1, 1.1 + 0.3 * Math.sin(b / 2 + 1.2)), RightForeArm: flexao(-1, 1.1 - 0.3 * Math.sin(b / 2 + 1.2)),
        HairBack1: [0.05, 0, -0.07 * Math.sin(b / 2 - 0.7)], HairBack2: [0.05, 0, -0.1 * Math.sin(b / 2 - 1.3)], HairBack3: [0.05, 0, -0.12 * Math.sin(b / 2 - 1.9)], HairFront2: [0, 0, -0.06 * Math.sin(b / 2 - 1)] };
    } },
    // extras: em cima do skate (de lado, joelhos soltos, braços equilibrando) e do patinete (mãos no guidão)
    skate: { dur: 2.4, ciclo: true, pose: (t) => {
      const w = Math.sin(PI2 * t / 2.4); const b = Math.sin(PI2 * t / 1.2 + 0.6);
      return { x: 0.012 * w, Hips: [0.12, 0, 0.03 * w], Spine: [0.14 + 0.02 * b, 0.1, -0.06 * w], Chest: [0.06, 0.12, -0.05 * w], Head: [-0.16, 0.25, 0.05 * w],
        LeftUpLeg: [-0.55 - 0.05 * b, 0.1, 0.3 - 0.03 * w], RightUpLeg: [-0.55 - 0.05 * b, -0.1, -0.3 - 0.03 * w], LeftLeg: [0.85 + 0.09 * b, 0, 0], RightLeg: [0.85 + 0.09 * b, 0, 0], LeftFoot: [-0.4 - 0.04 * b, 0, -0.28], RightFoot: [-0.4 - 0.04 * b, 0, 0.28],
        LeftArm: [-0.25, 0, -BAIXO + 0.66 + 0.14 * w], RightArm: [-0.15, 0, BAIXO - 0.58 + 0.14 * w], LeftForeArm: flexao(1, 0.45 + 0.1 * b), RightForeArm: flexao(-1, 0.6 - 0.1 * b), ...MAO_SOLTA,
        HairBack1: [0.1 + 0.02 * b, 0, 0.05 * w], HairBack2: [0.1, 0, 0.06 * Math.sin(PI2 * t / 2.4 - 0.7)], HairBack3: [0.1, 0, 0.07 * Math.sin(PI2 * t / 2.4 - 1.3)] };
    } },
    patinete: { dur: 2.4, ciclo: true, pose: (t) => {
      const w = Math.sin(PI2 * t / 2.4); const b = Math.sin(PI2 * t / 1.2);
      return { Hips: [0.05, 0, 0.02 * w], Spine: [0.1 + 0.015 * b, 0, -0.03 * w], Chest: [0.04, 0, 0], Head: [-0.12, 0.05 * w, 0.03 * w],
        LeftUpLeg: [-0.42 - 0.03 * b, 0, -0.03], RightUpLeg: [-0.1 - 0.03 * b, 0, 0.03], LeftLeg: [0.5 + 0.06 * b, 0, 0], RightLeg: [0.55 + 0.06 * b, 0, 0], LeftFoot: [-0.12, 0, 0], RightFoot: [0, 0, 0],
        LeftArm: [-0.55, 0, -BAIXO + 0.12], RightArm: [-0.55, 0, BAIXO - 0.12], LeftForeArm: flexao(1, 0.75 + 0.03 * b), RightForeArm: flexao(-1, 0.75 + 0.03 * b), LeftFingers: [0, 0, -1.1], RightFingers: [0, 0, 1.1],
        HairBack1: [0.12 + 0.03 * b, 0, 0.03 * w], HairBack2: [0.12, 0, 0.04 * w], HairBack3: [0.12, 0, 0.05 * w] };
    } },
  };
  return CLIPES;
}
