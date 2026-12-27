// Os sete clipes dos personagens. Cada um é uma função do tempo que devolve a rotação de cada osso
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
const PI2 = 2 * Math.PI;

// `baixo`: da pose em A até o braço solto ao lado do corpo (a roupa e o quadril são largos);
// `cintura`: a parada fica com as mãos na cintura do arquivo; `encolhe`: quanto as pernas
// dobram na cambalhota; `cotoveloReto`: na corrida o antebraço vai para a frente, não para fora
export function criarClipes({ baixo: BAIXO = 0.5, cintura = 1, encolhe = 1, cotoveloReto = false } = {}) {
  const bracos = (abre = 0, frente = 0, cot = -0.3) => ({ LeftArm: [frente, 0, -BAIXO + abre], RightArm: [frente, 0, BAIXO - abre], LeftForeArm: [cot, 0, 0], RightForeArm: [cot, 0, 0] });
  const DE_PE = { ...bracos(), Spine: [0.01, 0, 0] };

  const CLIPES = {
    parada: { dur: 3, ciclo: true, pose: (t) => { // mãos na cintura, como no desenho, respirando de leve
      const w = Math.sin(PI2 * t / 3); const b = Math.sin(2 * PI2 * t / 3);
      return { ...(cintura ? { cintura: 1 } : DE_PE), Spine: [0.008 * b, 0, 0.008 * w], Chest: [-0.012 * b, 0, 0.006 * w], Neck: [0, 0.03 * Math.sin(PI2 * t / 3 + 0.8), 0], Head: [0.012 * b, 0.07 * Math.sin(PI2 * t / 3 + 0.8), 0.03 * w],
        HairBack1: [0.012 * b, 0, 0.012 * w], HairBack2: [0.01 * b, 0, 0.015 * Math.sin(PI2 * t / 3 - 0.8)], HairBack3: [0.015 * b, 0, 0.02 * Math.sin(PI2 * t / 3 - 1.4)], HairFront2: [0, 0, 0.012 * w] };
    } },
    correr: { dur: 0.64, ciclo: true, pose: (t) => {
      const f = PI2 * t / 0.64;
      const r = { alt: 0.012 + 0.016 * Math.cos(2 * f - 0.2), Hips: [0.03, 0.16 * Math.sin(f), 0.05 * Math.cos(f)],
        Spine: [0.1, -0.12 * Math.sin(f), -0.03 * Math.cos(f)], Chest: [0.05 + 0.02 * Math.cos(2 * f), -0.16 * Math.sin(f), -0.02 * Math.cos(f)],
        Neck: [-0.04, 0.05 * Math.sin(f), 0], Head: [-0.08 + 0.02 * Math.sin(2 * f), 0.07 * Math.sin(f), 0],
        HairBack1: [0.17 + 0.05 * Math.cos(2 * f - 1.4), 0, 0.06 * Math.sin(f - 0.7)], HairBack2: [0.12 + 0.08 * Math.cos(2 * f - 2.2), 0, 0.08 * Math.sin(f - 1.3)], HairBack3: [0.12 + 0.12 * Math.cos(2 * f - 3), 0, 0.1 * Math.sin(f - 1.9)],
        HairFront1: [0.02, 0, 0.03 * Math.sin(f - 0.5)], HairFront2: [-0.06 + 0.05 * Math.cos(2 * f - 1), 0, 0.06 * Math.sin(f - 1)] };
      for (const [n, ph, l] of [['Left', 0, 1], ['Right', Math.PI, -1]]) {
        const sw = Math.sin(f + ph); const cw = Math.cos(f + ph);
        r[`${n}UpLeg`] = [-0.2 - 0.62 * sw - 0.12 * Math.max(0, sw) ** 2 + 0.1 * Math.max(0, -sw) ** 2, 0, l * 0.02];
        r[`${n}Leg`] = [0.16 + 1.3 * Math.max(0, cw) ** 1.25 + 0.3 * Math.max(0, -sw) * Math.max(0, -cw) + 0.3 * Math.max(0, sw) ** 3, 0, 0];
        r[`${n}Foot`] = [0.4 * Math.max(0, -sw) ** 1.5 - 0.22 * Math.max(0, sw) ** 2 + 0.15 * Math.max(0, cw), 0, 0];
        r[`${n}Toes`] = [-0.3 * Math.max(0, -sw) ** 2, 0, 0];
        const aw = Math.sin(f + ph + Math.PI - 0.15);
        r[`${n}Arm`] = [-0.05 - 0.7 * aw, l * 0.15 * Math.max(0, aw), l * (-BAIXO + 0.12 + 0.1 * Math.max(0, -aw))];
        const dobra = 1.3 + 0.3 * Math.max(0, aw) - 0.25 * Math.max(0, -aw); r[`${n}ForeArm`] = cotoveloReto ? flexao(l, dobra) : [-dobra, 0, 0];
      }
      return r;
    } },
    pular: { dur: 1, ciclo: false, pose: chaves([
      [0, DE_PE],
      [0.14, { ...bracos(0.1, 0.6, -0.3), Spine: [0.3, 0, 0], Head: [-0.2, 0, 0], LeftUpLeg: [-0.75, 0, 0.03], RightUpLeg: [-0.75, 0, -0.03], LeftLeg: [1.3, 0, 0], RightLeg: [1.3, 0, 0], LeftFoot: [-0.5, 0, 0], RightFoot: [-0.5, 0, 0], HairBack1: [0.05, 0, 0] }],
      [0.24, { ...bracos(0.25, -2.2, -0.3), alt: 0.06, Spine: [0.03, 0, 0], Head: [-0.12, 0, 0], LeftUpLeg: [0.12, 0, 0.02], RightUpLeg: [0.05, 0, -0.02], LeftLeg: [0.08, 0, 0], RightLeg: [0.12, 0, 0], LeftFoot: [0.5, 0, 0], RightFoot: [0.45, 0, 0], HairBack1: [-0.04, 0, 0], HairBack2: [-0.05, 0, 0] }],
      [0.48, { ...bracos(0.35, -1.4, -0.8), alt: 0.42, Spine: [0.18, 0, 0], Head: [-0.08, 0, 0], LeftUpLeg: [-1.05, 0, 0.06], RightUpLeg: [-0.75, 0, -0.06], LeftLeg: [1.4, 0, 0], RightLeg: [1.25, 0, 0], LeftFoot: [0.2, 0, 0], RightFoot: [0.2, 0, 0], HairBack1: [0.1, 0, 0], HairBack2: [0.1, 0, 0], HairBack3: [0.1, 0, 0] }],
      [0.68, { ...bracos(0.85, -0.5, -0.4), alt: 0.16, Spine: [0.06, 0, 0], Head: [-0.06, 0, 0], LeftUpLeg: [-0.45, 0, 0.05], RightUpLeg: [-0.4, 0, -0.05], LeftLeg: [0.5, 0, 0], RightLeg: [0.45, 0, 0], LeftFoot: [0.1, 0, 0], RightFoot: [0.1, 0, 0], HairBack1: [0.24, 0, 0], HairBack2: [0.24, 0, 0], HairBack3: [0.25, 0, 0] }],
      [0.76, { ...bracos(0.6, -0.4, -0.4), alt: 0, Spine: [0.12, 0, 0], LeftUpLeg: [-0.35, 0, 0.05], RightUpLeg: [-0.35, 0, -0.05], LeftLeg: [0.4, 0, 0], RightLeg: [0.4, 0, 0], LeftFoot: [-0.05, 0, 0], RightFoot: [-0.05, 0, 0], HairBack1: [0.2, 0, 0], HairBack2: [0.22, 0, 0], HairBack3: [0.25, 0, 0] }],
      [0.86, { ...bracos(0.4, -0.35, -0.5), Spine: [0.36, 0, 0], Head: [-0.25, 0, 0], LeftUpLeg: [-0.8, 0, 0.06], RightUpLeg: [-0.8, 0, -0.06], LeftLeg: [1.3, 0, 0], RightLeg: [1.3, 0, 0], LeftFoot: [-0.45, 0, 0], RightFoot: [-0.45, 0, 0] }],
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
  };
  return CLIPES;
}
