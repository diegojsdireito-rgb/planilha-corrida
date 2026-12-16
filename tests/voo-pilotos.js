// Pilotos automáticos simples do Céu Aberto, como uma pessoa olhando os instrumentos: decolar, ir até
// um ponto, pousar numa pista (ou na água) e as manobras das missões especiais. Servem aos testes
// (modelo puro) e às verificações no navegador (?demo): os caminhos relativos funcionam nos dois.
import * as V from '../jogos/src/voo.js';
import * as M from '../jogos/src/voo-mundo.js';

export const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
export const difAng = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
export const RAD = Math.PI / 180;

// Transforma a saída de uma fase ({ pitch | y, bank | x, pot, flaps, freio, leme, trem, ... }) nos
// comandos da tela (o "bruto").
export function aplicar(r, i, bruto, taxaArf, ganho = 1) {
  bruto.manche.x = r.x ?? (r.bank !== undefined ? limitar((0.045 * (r.bank - i.inclinacao) - 0.004 * i.taxaRolagem) * (r.ganhoRolagem ?? 1), -(r.maxX ?? 0.75), r.maxX ?? 0.75) : 0);
  bruto.manche.y = r.y ?? (r.pitch !== undefined ? limitar((0.07 * (r.pitch - i.arfagem) - 0.025 * taxaArf) * ganho, -0.8, 0.9) : 0);
  if (r.pot !== undefined) bruto.potencia = limitar(r.pot, 0, 1);
  if (r.flaps !== undefined) bruto.flaps = r.flaps;
  if (r.trem !== undefined) bruto.trem = r.trem;
  bruto.freio = r.freio ? 1 : 0;
  bruto.leme = r.leme ?? 0;
  bruto.manivela = !!r.manivela;
  if (r.fumaca !== undefined) bruto.fumaca = r.fumaca;
}

// Um piloto: a função que o jogo (ou o teste) chama a cada 0,05 s com { av, info, bruto, dt, L }.
export function criarPiloto(plano) {
  let fase = plano.inicio; let arfAnt = null; let t = 0;
  const reg = { fases: [fase], toques: [] };
  const fn = ({ av, info: i, L, bruto, dt }) => {
    t += dt;
    const taxaArf = arfAnt === null ? 0 : (i.arfagem - arfAnt) / Math.max(dt, 1e-3); arfAnt = i.arfagem;
    const ctx = { av, L, reg, t, S: V.tipoDe(av) };
    let r = plano.fases[fase](i, ctx);
    let n = 0;
    while (r.proxima && n++ < 8) { fase = r.proxima; reg.fases.push(fase); r = plano.fases[fase](i, ctx); }
    // o Gavião rola muito rápido: menos ganho nos ailerons, para não ficar balançando
    if (ctx.S.acrobatico && r.bank !== undefined && r.ganhoRolagem === undefined) r.ganhoRolagem = 0.35;
    aplicar(r, i, bruto, taxaArf, plano.ganhoArfagem ?? 1);
  };
  fn.reg = reg;
  fn.fase = () => fase;
  return fn;
}

// Roda no modelo puro: cmd do piloto a cada 0,05 s, física a 120 Hz e, a cada 0,1 s, quem acompanha
// (a torre do voo livre ou a missão) recebe os acontecimentos.
export function rodar({ av, bruto, amb = {}, piloto, nivel = 'facil', segundos = 300, protecaoEstol = true, acompanhar = null, parar = null, depois = null }) {
  let tCtl = 0; let tAc = 0; let eventos = [];
  const todos = [];
  for (let k = 0; k < Math.round(segundos / V.DT); k++) {
    tCtl += V.DT; tAc += V.DT;
    if (tCtl >= 0.05) { piloto({ av, info: V.leitura(av), bruto, dt: tCtl }); tCtl = 0; }
    const cmd = V.aplicarAjuda(av, bruto, nivel, { protecaoEstol });
    const ev = V.passo(av, cmd, amb, V.DT);
    for (const e of ev) { eventos.push(e); todos.push(e); if (e.tipo === 'toque') piloto.reg?.toques.push(e); }
    if (depois) depois(av, k * V.DT);
    if (tAc >= 0.1 || av.pane) {
      if (acompanhar) acompanhar(av, V.leitura(av), eventos, tAc);
      eventos = []; tAc = 0;
    }
    if (av.pane || parar?.(av)) break;
  }
  return { av, eventos: todos };
}

// ---------- Pedaços de plano ----------
// segurar uma altitude (pés) numa velocidade (nós), com a potência dada
export const segurarAlt = (i, alt, kt, base = 2) => limitar(base + (alt - i.altitude) * 0.02 - i.vs * 0.004 + (i.velocidade - kt) * 0.15, -8, 14);
// inclinação para chegar a um rumo
export const curvaPara = (i, rumo, max = 25) => limitar(difAng(rumo, i.rumo) * 1.5, -max, max);
// rumo para um ponto do mundo
export const rumoPara = (av, p) => M.rumoAte(av.p, p);

// Uma "pista" para o pouso: cabeceira, rumo, elevação, comprimento, onde mirar e se é água.
export function pistaDe(apId, k = 0) {
  const ap = M.aeroporto(apId); const c = M.cabeceiras(ap)[k];
  return { x: c.x, z: c.z, rumo: c.rumo, elevacao: ap.elevacao, comprimento: ap.pista.comprimento, mira: ap.papi ? M.distanciaPapi(ap) : 120, agua: false, id: apId };
}
export function raiaDe(sentido = 1) {
  const R = M.RAIA; const d = M.direcao(R.rumo);
  const a = -sentido * R.comprimento / 2;
  return { x: R.x + d.x * a, z: R.z + d.z * a, rumo: sentido > 0 ? R.rumo : (R.rumo + 180) % 360, elevacao: 0, comprimento: R.comprimento, mira: 150, agua: true, id: 'raia' };
}
export function lagoaDe(rumo = 270) {
  const L = M.LAGOS[0]; const d = M.direcao(rumo);
  // "cabeceira" a uns 280 m antes do meio da lagoa, no rumo do pouso
  return { x: L.x - d.x * 280, z: L.z - d.z * 280, rumo, elevacao: M.nivelAgua(L.x, L.z), comprimento: 560, mira: 60, agua: true, id: 'lagoa' };
}
// onde o avião está em relação a uma pista: antes (m até a cabeceira, + = antes), de lado (+ = direita)
export function relPista(P, p) {
  const d = M.direcao(P.rumo);
  const dx = p.x - P.x; const dz = p.z - P.z;
  const ao = dx * d.x + dz * d.z;
  return { antes: -ao, lado: -dx * d.z + dz * d.x, ao };
}

// Decolar (da pista ou da água) e subir no rumo, até a altitude (pés) e depois passar para "proxima".
export function fasesDecolagem(S, { rumo = null, ate = 800, proxima = 'pronto', flaps = 1, pitchRot = null } = {}) {
  const n = S.nos;
  const vy = n.subida;
  let rumo0 = rumo;
  return {
    rolagem: (i) => {
      rumo0 ??= i.rumo;
      if (i.velocidade > n.rotacao) return { proxima: 'rotacao' };
      return { pot: 1, bank: 0, y: S.flutuadores ? 0.25 : 0, flaps, trem: 1 };
    },
    rotacao: (i) => {
      if (!i.noChao && i.alturaSolo > 25) return { proxima: 'subida' };
      const alvo = pitchRot ?? (S.id === 'condor' ? 10 : 9);
      // no chão, puxa firme até o nariz subir; depois segura a arfagem
      return { pot: 1, bank: 0, ...(i.noChao && i.arfagem < alvo - 3 ? { y: 0.7 } : { pitch: alvo }), flaps, trem: 1 };
    },
    subida: (i) => {
      if (i.altitude >= ate) return { proxima };
      return { pot: 1, bank: curvaPara(i, rumo0, 15), pitch: limitar(7 + (i.velocidade - vy) * 0.5, 2, 13), flaps: i.alturaSolo > 300 ? 0 : flaps, trem: S.tremRetratil && i.alturaSolo > 120 && i.vs > 100 ? 0 : undefined };
    },
  };
}

// Aproximação e pouso numa "pista" (pistaDe, raiaDe ou lagoaDe), desde uns km antes, alinhando.
export function fasesPouso(S, P, { flapsFinal = 3, proxima = null, frear = true, trem = 1 } = {}) {
  let zInt = 0; let integ = 0;
  const vap = S.nos.aprox;
  const E = P.elevacao * V.PES;
  const flare = S.id === 'condor' ? 24 : 18;
  // potência de base: a do voo nivelado na aproximação menos o que a rampa de 3° dá de graça
  const eq = V.equilibrio(vap / V.KT, P.elevacao + 100, flapsFinal, S, 1);
  const potBase = limitar(eq.potencia - (S.massa * 9.81 * Math.sin(3 * RAD)) / (S.tracao0 * (1 - vap / V.KT / S.vHelice) * 0.96) - 0.05, 0.05, 0.8);
  return {
    final: (i, { av }) => {
      const r = relPista(P, av.p);
      zInt = limitar(zInt - r.lado * 0.002, -12, 12);
      const trilha = Math.atan2(av.v.x, -av.v.z) / RAD;
      const corr = limitar(-r.lado * 0.25 + zInt, -30, 30);
      const bank = limitar(difAng(P.rumo + corr, trilha) * 1.6, -18, 18);
      const dist = r.antes + P.mira;
      const rampa = E + Math.tan(3 * RAD) * Math.max(0, dist) * V.PES;
      const erro = rampa - i.altitude;
      if (i.alturaSolo < flare) return { proxima: 'arredondar' };
      const vsAlvo = limitar(-(vap * 101.27 * Math.tan(3 * RAD)) + erro * 5, -1200, 0);
      const pot = erro < -40 ? 0 : limitar(potBase + (vap - i.velocidade) * 0.05 + erro * 0.002, 0, 0.95);
      integ = limitar(integ + (vsAlvo - i.vs) * 0.05 * 0.004, -4, 4);
      return { pot, bank, pitch: limitar(-1 + (vsAlvo - i.vs) * 0.01 + integ, -9, 8), flaps: dist < 2500 ? flapsFinal : Math.min(2, flapsFinal), trem };
    },
    arredondar: (i, { av }) => {
      if (i.noChao) return { proxima: 'corrida' };
      const r = relPista(P, av.p);
      const bank = limitar(difAng(P.rumo - limitar(r.lado * 0.25, -10, 10), i.rumo) * 1.2, -6, 6);
      return { pot: 0, bank, pitch: limitar(2 + (flare - i.alturaSolo) * 0.25, 2, 6), flaps: flapsFinal, trem };
    },
    corrida: (i) => {
      if (proxima && i.velocidadeSolo < 3) return { proxima };
      return { pot: 0, bank: 0, y: 0, freio: frear && i.velocidadeSolo < (S.id === 'condor' ? 70 : 45), flaps: flapsFinal, trem };
    },
  };
}

// Ir até perto de um ponto, numa altitude e velocidade, e passar para "proxima" a "raio" metros dele.
export function fasesIrPara(nome, alvo, { alt, kt, raio = 400, proxima, pot = null, trem, flaps = 0, max = 25 }) {
  return {
    [nome]: (i, { av }) => {
      if (Math.hypot(alvo.x - av.p.x, alvo.z - av.p.z) < raio) return { proxima };
      const e = V.equilibrio(kt / V.KT, alt / V.PES, flaps, V.tipoDe(av), trem ?? 0);
      return { pot: pot ?? limitar(e.potencia + (alt - i.altitude) * 0.0015 + (kt - i.velocidade) * 0.02, 0.1, 1), bank: curvaPara(i, M.rumoAte(av.p, alvo), max), pitch: segurarAlt(i, alt, kt, e.alfa / RAD), flaps, trem };
    },
  };
}

// Um ponto da reta de aproximação de uma pista, "dist" metros antes da cabeceira.
export function pontoNaReta(P, dist) {
  const d = M.direcao(P.rumo);
  return { x: P.x - d.x * dist, z: P.z - d.z * dist };
}

// ---------- As missões especiais ----------
// Um plano por missão (criarPiloto(PLANOS_MISSOES[id]())). Os aros vêm de voo-missoes.js.
import { AROS_LOOPING, AROS_SHOW, VAGA_PIER } from '../jogos/src/voo-missoes.js';

// voltar para a Ilha Azul e pousar na 27, depois de decolar na 09: perna base larga sobre o mar
function voltaParaA27(S, { alt = 1500, trem = 0 } = {}) {
  const P = pistaDe('ilha-azul', 1);
  const kt = S.nos.subida + 15;
  return {
    ...fasesIrPara('largo', { x: 5500, z: 3200 }, { alt, kt, raio: 500, proxima: 'base', trem }),
    ...fasesIrPara('base', pontoNaReta(P, 5200), { alt: 1100, kt, raio: 600, proxima: 'final', trem }),
    ...fasesPouso(S, P, { flapsFinal: 3 }),
  };
}
// passar pelos aros um a um, mirando um pouco antes de cada um (para cruzar de frente)
function fasesAros(aros, { kt, fumaca, max = 55, depois }) {
  return {
    aros: (i, { av, L }) => {
      const k = L?.m?.k ?? 0;
      if (k >= aros.length) return { proxima: depois };
      const a = aros[k];
      const dist = Math.hypot(a.x - av.p.x, a.z - av.p.z);
      // mira no aro, abrindo para o outro lado para chegar alinhado com ele
      const b = M.rumoAte(av.p, a);
      const rumo = dist < 60 ? a.dir : b - limitar(difAng(a.dir, b) * 1.0, -70, 70);
      const alt = a.y * V.PES;
      return { pot: limitar(0.7 + (kt - i.velocidade) * 0.05 + (alt - i.altitude) * 0.002, 0.3, 1), bank: curvaPara(i, rumo, max), pitch: segurarAlt(i, alt, kt, 1), fumaca };
    },
    nivelado: (i) => ({ pot: 0.7, bank: 0, pitch: segurarAlt(i, i.altitude, kt, 1), fumaca }),
  };
}

export const PLANOS_MISSOES = {
  looping: () => {
    let giro = 0;
    const entrada = AROS_LOOPING[0];
    return {
      inicio: 'ir',
      fases: {
        ir: (i, { av }) => {
          if (av.p.x > entrada.x) return { proxima: 'puxar' };
          return { pot: 1, bank: limitar((av.p.z - entrada.z) * 0.05 + difAng(90, i.rumo) * 1.5, -10, 10), pitch: segurarAlt(i, 3000, 140, 1) };
        },
        puxar: (i) => {
          giro += i.taxaArfagem * 0.05;
          if (giro > 320) return { proxima: 'sair' };
          return { pot: 1, x: 0, y: 0.9 };
        },
        sair: (i) => ({ pot: 0.8, bank: 0, pitch: limitar(2 - i.vs * 0.003, -5, 10) }),
      },
    };
  },
  tonneau: () => {
    let giro = 0;
    return {
      inicio: 'subir',
      fases: {
        subir: (i, { t }) => {
          if (t > 2 && i.arfagem > 9) return { proxima: 'rolar' };
          return { pot: 1, bank: 0, pitch: t > 2 ? 12 : 3 };
        },
        rolar: (i) => {
          giro += i.taxaRolagem * 0.05;
          if (Math.abs(giro) > 335) return { proxima: 'sair' };
          return { pot: 1, x: 1, y: 0.05 };
        },
        sair: (i) => ({ pot: 0.8, bank: 0, pitch: segurarAlt(i, 3000, 130, 1) }),
      },
    };
  },
  show: () => ({ inicio: 'aros', fases: fasesAros(AROS_SHOW, { kt: 120, fumaca: true, depois: 'nivelado' }) }),
  'pouso-agua': () => ({ inicio: 'final', fases: fasesPouso(V.ALBATROZ, raiaDe(1), { flapsFinal: 3 }) }),
  pier: () => ({
    inicio: 'taxi',
    fases: {
      taxi: (i, { av }) => {
        const d = Math.hypot(VAGA_PIER.x - av.p.x, VAGA_PIER.z - av.p.z);
        const erro = difAng(M.rumoAte(av.p, VAGA_PIER), i.rumo);
        if (d < 17) return { proxima: 'parar' };
        const kt = d > 150 ? 8 : 4;
        return { pot: limitar(0.12 + (kt - i.velocidadeSolo) * 0.04, 0, 0.35), x: 0, y: 0, leme: limitar(erro * 0.06 - i.taxaCurva * 0.05, -1, 1), flaps: 0 };
      },
      parar: (i, { av }) => ({ pot: 0, x: 0, y: 0, leme: limitar(difAng(M.rumoAte(av.p, VAGA_PIER), i.rumo) * 0.06, -1, 1), flaps: 0 }),
    },
  }),
  lagoa: () => {
    const P = lagoaDe(270);
    const S = V.ALBATROZ;
    return {
      inicio: 'rolagem',
      fases: {
        ...fasesDecolagem(S, { rumo: 60, ate: 900, proxima: 'ir' }),
        ...fasesIrPara('ir', pontoNaReta(P, 5000), { alt: 1300, kt: 95, raio: 500, proxima: 'final', flaps: 0 }),
        ...fasesPouso(S, P, { flapsFinal: 3 }),
      },
    };
  },
  trem: () => {
    const S = V.CONDOR;
    return { inicio: 'rolagem', fases: { ...fasesDecolagem(S, { rumo: 90, ate: 1500, proxima: 'largo' }), ...voltaParaA27(S) } };
  },
  viagem: () => {
    const S = V.CONDOR;
    const P = pistaDe('serra', 0);
    return {
      inicio: 'rolagem',
      fases: {
        ...fasesDecolagem(S, { rumo: 90, ate: 1500, proxima: 'ir' }),
        ...fasesIrPara('ir', pontoNaReta(P, 7500), { alt: 3000, kt: 140, raio: 600, proxima: 'final', trem: 0 }),
        ...fasesPouso(S, P, { flapsFinal: 3 }),
      },
    };
  },
  'um-motor': () => {
    const S = V.CONDOR;
    return { inicio: 'rolagem', fases: { ...fasesDecolagem(S, { rumo: 90, ate: 1300, proxima: 'largo' }), ...voltaParaA27(S, { alt: 1300, trem: 1 }) } };
  },
};
