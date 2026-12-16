// Céu Aberto: o modelo de voo do Sabiá, sem 3D e sem biblioteca. Funções puras sobre um estado
// simples, para dar para testar. O avião é um corpo rígido com 6 graus de liberdade:
// sustentação, arrasto, força lateral, tração da hélice, peso, momentos dos comandos com
// amortecimento e estabilidade, e o trem de pouso (três rodas com mola, atrito e freio).
// Unidades internas no SI (metros, segundos, newtons, radianos); a tela mostra nós, pés e graus.
// Eixos do mundo: x leste, y para cima, z sul. Eixos do avião: x asa direita, y para cima, z para trás
// (o nariz aponta para -z), como um objeto do three.js.
import { altura as alturaMundo, superficie as superficieMundo, nivelAgua as nivelMundo, ILHA_AZUL, AEROPORTOS, MAPA, aeroporto, aeroportoMaisPerto, cabeceiras, inicioDoVoo, papis, luzesPapi, naPista, bateu, turbulenciaEm, paraLocal } from './voo-mundo.js';

export const KT = 1.943844; // m/s → nós
export const PES = 3.28084; // m → pés
export const PES_MIN = 196.8504; // m/s → pés por minuto
export const DT = 1 / 120; // passo fixo da física
const G = 9.81;
const RAD = Math.PI / 180;
const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ---------- O avião ----------
export const SABIA = {
  nome: 'Sabiá',
  massa: 750, area: 15, envergadura: 10, corda: 1.5,
  inercia: { x: 1400, y: 2100, z: 1300 }, // arfagem, guinada, rolagem (kg·m²)
  // sustentação: reta até o estol (~14°), depois cai
  cl0: 0.25, clAlfa: 5.0, clMax: 1.5,
  alfaNegativo: -0.22,
  flapsCl: [0, 0.14, 0.28, 0.4], flapsCd: [0, 0.008, 0.02, 0.045], flapsGraus: [0, 10, 20, 30],
  // arrasto: parasita (com o trem fixo) + induzido
  cd0: 0.032, k: 0.061,
  // hélice: tração diminui com a velocidade
  tracao0: 2000, vHelice: 120,
  // arfagem
  cm0: 0.04, cmAlfa: -1.2, cmProfundor: 0.337, cmQ: -12, cmFlaps: -0.012, cmEstol: -0.15, cmGama: 0.06,
  // rolagem
  clAileron: 0.05, clP: -0.47, clBeta: -0.08, nivelamento: 0.012,
  // guinada
  cnBeta: 0.07, cnR: -0.1, cnLeme: 0.045, cnAileron: -0.006,
  cyBeta: -0.6, cyLeme: 0.12,
  // trem de pouso (posições no avião, em metros, a partir do centro de gravidade)
  rodas: [
    { id: 'nariz', p: { x: 0, y: -1.25, z: -1.7 }, k: 40000, c: 2600, direcao: true },
    { id: 'esquerda', p: { x: -1.0, y: -1.25, z: 0.3 }, k: 60000, c: 5000, freio: true },
    { id: 'direita', p: { x: 1.0, y: -1.25, z: 0.3 }, k: 60000, c: 5000, freio: true },
  ],
  // pontos que não podem bater no chão (raspa = só arranha se for de leve)
  pontos: [
    { id: 'helice', p: { x: 0, y: -0.1, z: -2.5 } },
    { id: 'asa-esquerda', p: { x: -5, y: 1.0, z: 0.2 } },
    { id: 'asa-direita', p: { x: 5, y: 1.0, z: 0.2 } },
    { id: 'leme', p: { x: 0, y: 1.6, z: 4.4 } },
    { id: 'cabine', p: { x: 0, y: 1.1, z: -0.6 } },
    { id: 'cauda', p: { x: 0, y: -0.25, z: 4.3 }, raspa: true },
    { id: 'barriga', p: { x: 0, y: -0.6, z: -0.6 }, raspa: true },
  ],
  minutosDeCombustivel: 40, // com potência máxima o tempo todo
  rpmMarcha: 750, rpmMax: 2700,
  vsDuro: 5.1, // m/s (~1.000 pés/min): acima disso o trem não aguenta
};

export const FLAPS = SABIA.flapsGraus;
export const alfaDeEstol = () => (SABIA.clMax - SABIA.cl0) / SABIA.clAlfa;

export function densidade(h) { return 1.225 * Math.pow(Math.max(0.2, 1 - 2.25577e-5 * h), 4.2559); }

// Velocidade de estol em voo nivelado (m/s), ao nível do mar.
export function velocidadeDeEstol(flapsIdx = 0, massa = SABIA.massa) {
  const clMax = SABIA.clMax + SABIA.flapsCl[flapsIdx];
  return Math.sqrt((2 * massa * G) / (1.225 * SABIA.area * clMax));
}

// ---------- Vetores e quatérnios (objetos simples, para ficar leve) ----------
const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
function girar(q, v) {
  // v' = q v q*
  const { w, x, y, z } = q;
  const ix = w * v.x + y * v.z - z * v.y;
  const iy = w * v.y + z * v.x - x * v.z;
  const iz = w * v.z + x * v.y - y * v.x;
  const iw = -x * v.x - y * v.y - z * v.z;
  return v3(ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x);
}
const desgirar = (q, v) => girar({ w: q.w, x: -q.x, y: -q.y, z: -q.z }, v);
const cruz = (a, b) => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const mult = (a, b) => ({
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
});
const eixo = (x, y, z, ang) => { const s = Math.sin(ang / 2); return { w: Math.cos(ang / 2), x: x * s, y: y * s, z: z * s }; };

// Orientação a partir de proa (graus, 0 = norte, 90 = leste), arfagem e inclinação (graus, + = asa direita baixa).
export function orientacao(rumo, arfagem = 0, inclinacao = 0) {
  return mult(mult(eixo(0, 1, 0, -rumo * RAD), eixo(1, 0, 0, arfagem * RAD)), eixo(0, 0, 1, -inclinacao * RAD));
}

// ---------- Estado ----------
export function novoAviao({ x = 0, z = 0, altitude = null, rumo = 90, velocidade = 0, noChao = false, potencia = 0, flaps = 0, arfagem = null, trim = 0, combustivel = 1, altura = alturaMundo } = {}) {
  const chao = Math.max(altura === alturaMundo ? nivelMundo(x, z) : 0, altura(x, z));
  // no chão: as rodas encostando, já com as molas um pouco apertadas
  const y = noChao ? chao + 1.25 - 0.045 : Math.max(altitude ?? chao + 300, chao + 20);
  const q = orientacao(rumo, arfagem ?? (noChao ? 0.6 : 2), 0);
  const frente = girar(q, v3(0, 0, -1));
  const horiz = Math.hypot(frente.x, frente.z) || 1;
  return {
    p: v3(x, y, z),
    v: v3((frente.x / horiz) * velocidade, 0, (frente.z / horiz) * velocidade),
    q,
    w: v3(),
    rpm: potencia > 0 || noChao ? SABIA.rpmMarcha + (SABIA.rpmMax - SABIA.rpmMarcha) * potencia : 1200,
    combustivel,
    flapsGraus: FLAPS[flaps] ?? 0,
    trim,
    noChao,
    tempoNoAr: noChao ? 0 : 30,
    tempoNoChao: noChao ? 30 : 0,
    rodas: SABIA.rodas.map(() => false),
    decolou: !noChao,
    pane: null,
    motorParado: false,
    t: 0,
    // para os instrumentos
    alfa: 0, beta: 0, ias: velocidade, forcaLateral: 0, estol: false,
  };
}

export const copiar = (av) => ({ ...av, p: { ...av.p }, v: { ...av.v }, q: { ...av.q }, w: { ...av.w }, rodas: [...av.rodas] });

// ---------- Aerodinâmica ----------
export function coefSustentacao(a, dCl = 0) {
  const S = SABIA; const as = alfaDeEstol(); const an = S.alfaNegativo;
  let cl;
  if (a > as) { const pico = S.cl0 + dCl + S.clAlfa * as; cl = Math.max(pico * 0.62, pico - 2.4 * (a - as)); }
  else if (a < an) { const pico = S.cl0 + dCl + S.clAlfa * an; cl = Math.min(pico * 0.62, pico + 2.4 * (an - a)); }
  else cl = S.cl0 + dCl + S.clAlfa * a;
  // ângulos enormes (avião caindo de lado ou de ré): vira uma placa plana
  const t = suave(0.5, 0.9, Math.abs(a));
  return cl * (1 - t) + Math.sin(2 * a) * t;
}

export function coefArrasto(a, cl, flapsCd = 0) {
  const S = SABIA; const as = alfaDeEstol();
  let cd = S.cd0 + flapsCd + S.k * Math.min(cl * cl, 4);
  if (a > as) cd += 0.9 * (a - as);
  if (a < S.alfaNegativo) cd += 0.9 * (S.alfaNegativo - a);
  return Math.max(cd, S.cd0 + 1.3 * Math.sin(a) ** 2);
}

function indiceFlaps(graus) {
  // interpola entre as posições (os flaps andam devagar)
  const f = limitar(graus / 10, 0, 3);
  const i = Math.min(2, Math.floor(f)); const t = f - i;
  return { cl: SABIA.flapsCl[i] + (SABIA.flapsCl[i + 1] - SABIA.flapsCl[i]) * t, cd: SABIA.flapsCd[i] + (SABIA.flapsCd[i + 1] - SABIA.flapsCd[i]) * t, frac: graus / 30 };
}

// a pista de terra freia mais que o asfalto (e a grama, mais ainda): a corrida fica mais lenta
const ATRITO = { pista: 0.02, asfalto: 0.022, terra: 0.05, grama: 0.06, areia: 0.16, agua: 0.5 };

// Vento: constante, com rajadas (somas de senos com a fase da semente: iguais toda vez). No vento
// forte aparecem de vez em quando rajadas bem mais fortes, de poucos segundos.
export function ventoEm(amb, t) {
  if (!amb?.vento?.velocidade) return v3();
  const { direcao, velocidade, rajadas = 0.25, semente = 0 } = amb.vento;
  const f = (semente % 89) * 0.917;
  // o vento vem DA direção: de 090 sopra para o oeste
  let r = 1 + rajadas * (0.6 * Math.sin(t * 0.7 + f) * Math.sin(t * 0.23 + 1 + f) + 0.4 * Math.sin(t * 1.9 + 2 + f));
  if (rajadas > 0.4) r += rajadas * 1.1 * Math.max(0, Math.sin(t * 0.29 + f * 1.3)) ** 10 * (0.7 + 0.3 * Math.sin(t * 2.3));
  const ang = (direcao + 8 * Math.sin(t * 0.11 + f)) * RAD;
  return v3(-Math.sin(ang) * velocidade * r, 0.4 * rajadas * Math.sin(t * 1.3 + f) * Math.sin(t * 0.5), Math.cos(ang) * velocidade * r);
}

// ---------- Comandos e ajudas ----------
// O que vem da tela: manche (x rolagem, y arfagem, + = puxar), leme, potência (0 a 1), flaps (0 a 3) e freio.
export const comandoNeutro = () => ({ manche: { x: 0, y: 0 }, leme: 0, potencia: 0, flaps: 0, freio: 0 });

const expo = (v, e = 1.5) => Math.sign(v) * Math.abs(v) ** e;

// Ajudas por nível. fácil: proteção de estol, inclinação limitada, asas niveladas ao soltar e leme
// automático; médio: só leme automático; realista: tudo manual. A Escola de Aviação desliga a
// proteção de estol na lição do estol (protecaoEstol: false).
export function aplicarAjuda(av, bruto, nivel = 'medio', { protecaoEstol = true } = {}) {
  const info = leitura(av);
  const facil = nivel === 'facil';
  const autoLeme = nivel !== 'realista';
  let aileron = expo(limitar(bruto.manche.x, -1, 1), 1.4);
  let profundor = expo(limitar(bruto.manche.y, -1, 1), 1.3);
  let leme = limitar(bruto.leme, -1, 1);
  const fi = info.inclinacao; // graus, + = direita
  if (!av.noChao) {
    if (facil) {
      const lim = 35;
      if (Math.abs(bruto.manche.x) < 0.08) aileron = limitar(-fi * 0.025 - info.taxaRolagem * 0.01, -0.5, 0.5); // nivela as asas
      else if (Math.sign(aileron) === Math.sign(fi) && Math.abs(fi) > lim - 8) aileron *= limitar((lim - Math.abs(fi)) / 8, 0, 1);
      if (Math.abs(fi) > lim) aileron -= Math.sign(fi) * limitar((Math.abs(fi) - lim) / 8, 0, 1);
      // nas curvas, um pouquinho de manche para trás sozinho
      profundor += 0.22 * (1 / Math.cos(Math.min(Math.abs(fi), 60) * RAD) - 1);
      // proteção de estol: não deixa o ângulo de ataque passar perto do estol
      // (conta o trim junto e não deixa o nariz subir demais, para não chegar devagar no estol)
      if (protecaoEstol) {
        const lim2 = alfaDeEstol() - 4.5 * RAD;
        const exc = av.alfa - lim2 + Math.max(0, info.taxaArfagem) * 0.25 * RAD;
        if (exc > 0) profundor = Math.min(profundor, -av.trim + 0.15 - exc * 22);
        if (info.arfagem > 18) profundor -= (info.arfagem - 18) * 0.06;
      }
      profundor = Math.min(profundor, 1);
    }
    if (autoLeme && Math.abs(bruto.leme) < 0.1) {
      // leme coordenado: zera a derrapagem e compensa a guinada adversa
      leme = limitar(leme + av.beta * 9 - (SABIA.cnAileron / SABIA.cnLeme) * aileron, -1, 1);
    }
  } else if (Math.abs(bruto.leme) < 0.1 && info.velocidade < 25 && Math.abs(bruto.manche.x) > 0.05) {
    // taxiando devagar, o manche para os lados também vira a roda do nariz (mais fácil no celular)
    leme = limitar(bruto.manche.x, -1, 1);
  } else if (autoLeme && Math.abs(bruto.leme) < 0.1 && info.velocidade > 20) {
    // no chão, mantém a proa enquanto corre
    leme = limitar(-info.taxaCurva * 0.25, -0.6, 0.6);
  }
  return {
    aileron: limitar(aileron, -1, 1), profundor: limitar(profundor, -1, 1), leme: limitar(leme, -1, 1),
    potencia: limitar(bruto.potencia, 0, 1), flaps: limitar(Math.round(bruto.flaps), 0, 3), freio: bruto.freio ? 1 : 0,
    // o trim acompanha o manche, menos quando a proteção de estol está segurando o nariz
    pilotoArfagem: facil && protecaoEstol && av.alfa > alfaDeEstol() - 6 * RAD ? Math.min(0, bruto.manche.y) : bruto.manche.y,
  };
}

// ---------- Um passo da física ----------
// amb: { vento, altura(x, z), superficie(x, z) }. Devolve a lista de acontecimentos do passo
// (toque, decolou, pane).
export function passo(av, cmd, amb = {}, dt = DT) {
  const eventos = [];
  if (av.pane) return eventos;
  const S = SABIA;
  const altura = amb.altura ?? alturaMundo;
  const superficie = amb.superficie ?? superficieMundo;
  const agua = amb.agua ?? (amb.altura ? () => 0 : nivelMundo);
  av.t += dt;

  // flaps andam 5° por segundo; o trim elétrico acompanha o manche devagarinho
  const alvoFlaps = FLAPS[cmd.flaps] ?? 0;
  av.flapsGraus += limitar(alvoFlaps - av.flapsGraus, -5 * dt, 5 * dt);
  if (!av.noChao && Math.abs(cmd.pilotoArfagem ?? 0) > 0.05) av.trim = limitar(av.trim + cmd.pilotoArfagem * 0.06 * dt, -0.6, 0.6);

  // motor (parado por pane na lição 12 ou sem combustível: a hélice só gira com o vento, ou para)
  const temCombustivel = av.combustivel > 0 && !av.motorParado;
  const thr = temCombustivel ? cmd.potencia : 0;
  const vento = ventoEm(amb, av.t);
  // turbulência: perto das montanhas e no vento forte (amb.turbulencia = { semente, forca })
  const tb = amb.turbulencia ? turbulenciaEm(av.p.x, av.p.y, av.p.z, av.t, amb.turbulencia) : null;
  if (tb) { vento.x += tb.x; vento.y += tb.y; vento.z += tb.z; }
  const va = v3(av.v.x - vento.x, av.v.y - vento.y, av.v.z - vento.z);
  const vb = desgirar(av.q, va);
  const V = Math.hypot(vb.x, vb.y, vb.z);
  const vFrente = -vb.z;
  const rpmAlvo = temCombustivel ? S.rpmMarcha + (S.rpmMax - S.rpmMarcha) * thr + Math.max(0, vFrente) * 4 : av.motorParado ? 0 : Math.max(0, vFrente) * 24;
  av.rpm += (rpmAlvo - av.rpm) * Math.min(1, dt * (av.motorParado ? 1.2 : 2.5));
  if (temCombustivel) av.combustivel = Math.max(0, av.combustivel - ((0.12 + 0.88 * thr) * dt) / (S.minutosDeCombustivel * 60));
  // com o motor reduzido, a hélice girando ao vento freia um pouco (parada, freia menos)
  const freioHelice = (av.motorParado ? 0.08 : 0.2) * (1 - thr) ** 2 * vFrente * Math.abs(vFrente);
  const tracao = (temCombustivel ? S.tracao0 * (0.04 + 0.96 * thr) * Math.max(0, 1 - Math.max(0, vFrente) / S.vHelice) : 0) - freioHelice;

  // forças e momentos no corpo do avião
  const F = v3(0, 0, -tracao);
  const M = v3();
  const rho = densidade(av.p.y);
  const fl = indiceFlaps(av.flapsGraus);
  let alfa = 0; let beta = 0;
  if (V > 0.5) {
    alfa = Math.atan2(-vb.y, -vb.z);
    beta = Math.asin(limitar(vb.x / V, -1, 1));
    const qd = 0.5 * rho * V * V;
    const cl = coefSustentacao(alfa, fl.cl);
    const cd = coefArrasto(alfa, cl, fl.cd);
    const L = qd * S.area * cl; const D = qd * S.area * cd;
    // sustentação perpendicular ao vento relativo, no plano de simetria; arrasto contra o vento relativo
    const dx = vb.x / V; const dy = vb.y / V; const dz = vb.z / V;
    const ln = Math.hypot(dz, dy) || 1;
    F.y += (L * -dz) / ln; F.z += (L * dy) / ln;
    F.x -= D * dx; F.y -= D * dy; F.z -= D * dz;
    F.x += qd * S.area * (S.cyBeta * beta + S.cyLeme * cmd.leme);
    // velocidades angulares: p rolagem (direita +), q arfagem (nariz para cima +), r guinada (direita +)
    const p = -av.w.z; const q = av.w.x; const r = -av.w.y;
    const b = S.envergadura; const c = S.corda;
    const amortece = 0.25 * rho * V * S.area; // = qd·S / (2V)·... (sem dividir por V)
    const as = alfaDeEstol();
    const estolFrac = limitar((alfa - as) / 0.06, 0, 1);
    // arfagem
    // o último termo amortece a fugoide (o sobe e desce de velocidade): subindo, o nariz tende a baixar
    const gama = limitar(av.v.y / Math.max(V, 1), -0.5, 0.5);
    const cm = S.cm0 + S.cmAlfa * alfa + S.cmProfundor * limitar(cmd.profundor + av.trim, -1.2, 1.2) + S.cmFlaps * fl.frac + S.cmEstol * estolFrac - S.cmGama * gama * (1 - estolFrac);
    const arfagem = qd * S.area * c * cm + amortece * c * c * S.cmQ * q;
    // rolagem (com diedro e uma leve tendência de voltar ao nível; no estol, uma asa cai)
    const fi = inclinacaoDe(av.q);
    const queda = 0.018 * estolFrac * limitar(r * 4 - 0.3, -1, 1);
    const sacode = tb ? 0.0035 * Math.sin(av.t * 3.1 + tb.y) * Math.min(2, Math.hypot(tb.x, tb.y, tb.z)) : 0; // a turbulência balança as asas
    const clr = S.clAileron * cmd.aileron + S.clBeta * beta - S.nivelamento * Math.sin(fi) * (1 - estolFrac) + queda + sacode;
    const rolagem = qd * S.area * b * clr + amortece * b * b * S.clP * p;
    // guinada (estabilidade de cata-vento, leme e guinada adversa)
    const cn = S.cnBeta * beta + S.cnLeme * cmd.leme + S.cnAileron * cmd.aileron;
    const guinada = qd * S.area * b * cn + amortece * b * b * S.cnR * r;
    M.x += arfagem; M.y -= guinada; M.z -= rolagem;
  }
  av.alfa = alfa; av.beta = beta;
  av.ias = V * Math.sqrt(rho / 1.225);

  // trem de pouso e pontos de batida
  // batida forte num morro (chão inclinado, ou o avião nem estava descendo) é "terreno"; no plano, "pouso duro"
  const batida = (a, alt) => {
    const d = 4;
    const inclinacaoDoChao = Math.hypot(alt(a.p.x + d, a.p.z) - alt(a.p.x - d, a.p.z), alt(a.p.x, a.p.z + d) - alt(a.p.x, a.p.z - d)) / (2 * d);
    return inclinacaoDoChao > 0.18 || -a.v.y < 2 ? 'terreno' : 'pouso-duro';
  };
  let tocando = 0;
  const contatos = [];
  const pesoNasRodas = [];
  for (let k = 0; k < S.rodas.length; k++) {
    const roda = S.rodas[k];
    const r = contato(av, roda.p, altura, superficie, agua);
    if (!r) { av.rodas[k] = false; continue; }
    if (r.agua) { av.pane = { motivo: 'agua' }; eventos.push({ tipo: 'pane', motivo: 'agua' }); return eventos; }
    av.rodas[k] = true;
    tocando++;
    if (r.pen > 0.6) { const motivo = batida(av, altura); av.pane = { motivo }; eventos.push({ tipo: 'pane', motivo }); return eventos; }
    const N = Math.max(0, roda.k * r.pen - roda.c * r.vw.y);
    // direção da roda: a do nariz vira com o leme (menos quando corre)
    const fr = horizontal(girar(av.q, v3(0, 0, -1)));
    let dir = fr;
    if (roda.direcao) {
      // quanto mais rápido, menos a roda vira: a curva nunca passa de ~0,9 g (senão o Sabiá tomba)
      const vs2 = Math.max(1, av.v.x * av.v.x + av.v.z * av.v.z);
      const ang = cmd.leme * limitar(Math.atan(9 / vs2), 3 * RAD, 24 * RAD);
      const di = v3(-fr.z, 0, fr.x);
      dir = v3(fr.x * Math.cos(ang) + di.x * Math.sin(ang), 0, fr.z * Math.cos(ang) + di.z * Math.sin(ang));
    }
    const lado = v3(-dir.z, 0, dir.x);
    const vf = r.vw.x * dir.x + r.vw.z * dir.z;
    const vl = r.vw.x * lado.x + r.vw.z * lado.z;
    const mu = (ATRITO[r.sup] ?? 0.05) + (roda.freio ? cmd.freio * 0.6 : 0);
    const Ff = -mu * N * limitar(vf / 0.12, -1, 1);
    const Fl = -0.85 * N * limitar(vl / 0.35, -1, 1);
    const Fw = v3(dir.x * Ff + lado.x * Fl, N, dir.z * Ff + lado.z * Fl);
    contatos.push({ p: roda.p, F: Fw });
    pesoNasRodas.push(N);
  }
  for (const ponto of S.pontos) {
    const r = contato(av, ponto.p, altura, superficie, agua);
    if (!r) continue;
    const forte = r.vw.y < -3;
    if (r.agua || !ponto.raspa || forte) {
      const motivo = r.agua ? 'agua' : ponto.raspa ? batida(av, altura) : 'terreno';
      av.pane = { motivo, ponto: ponto.id };
      eventos.push({ tipo: 'pane', motivo, ponto: ponto.id });
      return eventos;
    }
    // arranhou de leve (a cauda numa decolagem muito empinada): escorrega no chão
    const N = Math.max(0, 50000 * r.pen - 4000 * r.vw.y);
    const h = Math.hypot(r.vw.x, r.vw.z) || 1;
    contatos.push({ p: ponto.p, F: v3((-r.vw.x / h) * N * 0.5 * limitar(h / 0.3, 0, 1), N, (-r.vw.z / h) * N * 0.5 * limitar(h / 0.3, 0, 1)) });
  }
  // obstáculos: prédios, casas e as árvores perto das pistas (só quando está baixinho)
  if (!amb.semObstaculos && av.p.y - Math.max(0, altura(av.p.x, av.p.z)) < 45) {
    const b = bateu(av.p.x, av.p.y - 0.6, av.p.z);
    if (b) { av.pane = { motivo: b }; eventos.push({ tipo: 'pane', motivo: b }); return eventos; }
  }

  // soma tudo no mundo
  const Fw = girar(av.q, F);
  Fw.y -= S.massa * G;
  let forcaNaoGravidade = v3(F.x, F.y, F.z);
  for (const ct of contatos) {
    Fw.x += ct.F.x; Fw.y += ct.F.y; Fw.z += ct.F.z;
    const Fb = desgirar(av.q, ct.F);
    const tq = cruz(ct.p, Fb);
    M.x += tq.x; M.y += tq.y; M.z += tq.z;
    forcaNaoGravidade = v3(forcaNaoGravidade.x + Fb.x, forcaNaoGravidade.y + Fb.y, forcaNaoGravidade.z + Fb.z);
  }
  av.forcaLateral = forcaNaoGravidade.x / S.massa;

  // toque e decolagem
  const estavaNoAr = !av.noChao;
  if (tocando > 0) {
    if (estavaNoAr && av.tempoNoAr > 1) {
      const vs = -av.v.y;
      const fr = girar(av.q, v3(0, 0, -1));
      const rumo = ((Math.atan2(fr.x, -fr.z) / RAD) + 360) % 360;
      const ev = { tipo: 'toque', vs, x: av.p.x, z: av.p.z, velocidade: av.ias, inclinacao: inclinacaoDe(av.q) / RAD, rumo, superficie: superficie(av.p.x, av.p.z), nariz: av.rodas[0] && !av.rodas[1] && !av.rodas[2] };
      eventos.push(ev);
      if (vs > S.vsDuro) { const motivo = batida(av, altura); av.pane = { motivo }; eventos.push({ tipo: 'pane', motivo }); return eventos; }
    }
    av.noChao = true; av.tempoNoChao += dt; av.tempoNoAr = 0;
  } else {
    av.tempoNoAr += dt;
    if (av.tempoNoAr > 0.6) {
      if (av.noChao && av.p.y - Math.max(agua(av.p.x, av.p.z), altura(av.p.x, av.p.z)) > 4) { av.noChao = false; av.tempoNoChao = 0; eventos.push({ tipo: 'decolou', velocidade: av.ias, x: av.p.x }); }
    }
  }

  // integra (Euler semi-implícito)
  const I = S.inercia;
  const wx = av.w.x; const wy = av.w.y; const wz = av.w.z;
  // ω̇ = I⁻¹ (M − ω × Iω)
  const gx = wy * (I.z * wz) - wz * (I.y * wy);
  const gy = wz * (I.x * wx) - wx * (I.z * wz);
  const gz = wx * (I.y * wy) - wy * (I.x * wx);
  av.w.x = limitar(wx + ((M.x - gx) / I.x) * dt, -6, 6);
  av.w.y = limitar(wy + ((M.y - gy) / I.y) * dt, -6, 6);
  av.w.z = limitar(wz + ((M.z - gz) / I.z) * dt, -6, 6);
  av.v.x += (Fw.x / S.massa) * dt; av.v.y += (Fw.y / S.massa) * dt; av.v.z += (Fw.z / S.massa) * dt;
  av.p.x += av.v.x * dt; av.p.y += av.v.y * dt; av.p.z += av.v.z * dt;
  const dq = mult(av.q, { w: 0, x: av.w.x, y: av.w.y, z: av.w.z });
  av.q.w += 0.5 * dq.w * dt; av.q.x += 0.5 * dq.x * dt; av.q.y += 0.5 * dq.y * dt; av.q.z += 0.5 * dq.z * dt;
  const n = Math.hypot(av.q.w, av.q.x, av.q.y, av.q.z);
  av.q.w /= n; av.q.x /= n; av.q.y /= n; av.q.z /= n;

  // parado no chão de freio puxado: fica parado de vez (sem escorregar milímetros)
  if (av.noChao && cmd.freio && Math.hypot(av.v.x, av.v.z) < 0.15 && thr < 0.3) { av.v.x = 0; av.v.z = 0; av.w.y = 0; }

  av.estol = !av.noChao && V > 5 && alfa > alfaDeEstol() - 3 * RAD;
  return eventos;
}

const horizontal = (v) => { const h = Math.hypot(v.x, v.z) || 1; return v3(v.x / h, 0, v.z / h); };

function contato(av, pb, altura, superficie, agua) {
  const pw = girar(av.q, pb);
  const x = av.p.x + pw.x; const y = av.p.y + pw.y; const z = av.p.z + pw.z;
  const h = altura(x, z);
  if (y >= h + 8 && y >= 0) return null; // bem acima do chão e do mar: nem precisa olhar rio e lagoa (rasos)
  const nv = agua(x, z);
  const chao = Math.max(nv, h);
  if (y >= chao) return null;
  const wr = girar(av.q, cruz(av.w, pb));
  return { pen: chao - y, agua: h < nv, vw: v3(av.v.x + wr.x, av.v.y + wr.y, av.v.z + wr.z), sup: superficie(x, z, h) };
}

// ---------- Leituras para os instrumentos ----------
function inclinacaoDe(q) {
  const dir = girar(q, v3(1, 0, 0)); const cima = girar(q, v3(0, 1, 0));
  return Math.atan2(-dir.y, cima.y);
}

export function leitura(av, amb = {}) {
  const frente = girar(av.q, v3(0, 0, -1));
  let rumo = Math.atan2(frente.x, -frente.z) / RAD;
  if (rumo < 0) rumo += 360;
  const ww = girar(av.q, av.w);
  const altura = amb.altura ?? alturaMundo;
  const chao = Math.max(0, altura(av.p.x, av.p.z));
  return {
    velocidade: av.ias * KT, // nós (indicada)
    velocidadeSolo: Math.hypot(av.v.x, av.v.z) * KT,
    altitude: av.p.y * PES, // pés acima do mar
    alturaSolo: (av.p.y - 1.2 - chao) * PES,
    vs: av.v.y * PES_MIN, // pés por minuto
    rumo,
    arfagem: Math.asin(limitar(frente.y, -1, 1)) / RAD,
    inclinacao: inclinacaoDe(av.q) / RAD,
    alfa: av.alfa / RAD,
    taxaCurva: (-ww.y) / RAD, // graus por segundo, + = para a direita
    taxaRolagem: (-av.w.z) / RAD,
    taxaArfagem: av.w.x / RAD,
    bola: limitar(-av.forcaLateral / 2.5, -1, 1),
    rpm: av.rpm,
    combustivel: av.combustivel,
    flaps: av.flapsGraus,
    estol: av.estol,
    noChao: av.noChao,
    trim: av.trim,
  };
}

// Pontos à frente, mantendo os comandos de agora (a trajetória prevista do nível fácil).
export function preverTrajetoria(av, cmd, amb, segundos = 8, cada = 0.5) {
  const c = copiar(av);
  const pts = [];
  const dt = 1 / 30;
  let prox = cada;
  for (let t = 0; t < segundos; t += dt) {
    passo(c, cmd, { ...amb, vento: null }, dt);
    if (c.pane) break;
    if (t >= prox) { pts.push({ x: c.p.x, y: c.p.y, z: c.p.z }); prox += cada; }
  }
  return pts;
}

// ---------- Voo nivelado (para começar no ar e para os testes) ----------
// Acha o ângulo de ataque, o trim e a potência para voar reto e nivelado nesta velocidade.
export function equilibrio(vel, altitude = 300, flaps = 0) {
  const S = SABIA;
  const rho = densidade(altitude);
  const qS = 0.5 * rho * vel * vel * S.area;
  const fl = indiceFlaps(FLAPS[flaps]);
  const W = S.massa * G;
  let alfa = (W / qS - S.cl0 - fl.cl) / S.clAlfa;
  let thr = 0.5;
  for (let k = 0; k < 20; k++) {
    const cl = coefSustentacao(alfa, fl.cl);
    const D = qS * coefArrasto(alfa, cl, fl.cd);
    const fator = S.tracao0 * Math.max(0.05, 1 - (vel * Math.cos(alfa)) / S.vHelice);
    const T = D / Math.cos(alfa); // empuxo para vencer o arrasto
    const va = vel * Math.cos(alfa);
    for (let j = 0; j < 4; j++) thr = ((T + 0.2 * (1 - thr) ** 2 * va * va) / fator - 0.04) / 0.96;
    // sustentação + parte vertical da tração = peso
    const falta = W - qS * cl - T * Math.sin(alfa);
    alfa += falta / (qS * S.clAlfa);
  }
  const trim = -(S.cm0 + S.cmAlfa * alfa + S.cmFlaps * (FLAPS[flaps] / 30)) / S.cmProfundor;
  return { alfa, trim, potencia: thr };
}

export function aviaoEmVoo({ x = 0, z = 0, altitude = 600, rumo = 90, velocidade = 45, flaps = 0, altura } = {}) {
  const e = equilibrio(velocidade, altitude, flaps);
  const av = novoAviao({ x, z, altitude, rumo, velocidade, flaps, arfagem: e.alfa / RAD, trim: e.trim, potencia: e.potencia, altura });
  av.alfa = e.alfa;
  return { av, potencia: e.potencia };
}

// Começo do voo livre: na cabeceira de um aeroporto (motor ligado, pronto para decolar) ou no ar,
// na aproximação dele.
export function comecarVoo(onde = 'pista', apId = 'ilha-azul', amb = null) {
  const i = inicioDoVoo(onde, apId);
  if (i.noChao) {
    const av = novoAviao({ ...i });
    return { av, cmd: { ...comandoNeutro(), potencia: 0, flaps: i.flaps, freio: 0 } };
  }
  const { av, potencia } = aviaoEmVoo({ x: i.x, z: i.z, altitude: i.altitude, rumo: i.rumo, velocidade: i.velocidade, flaps: i.flaps });
  // já voando dentro do vento: a velocidade em relação ao ar é a de equilíbrio (senão o vento de frente o faz subir)
  const w = ventoEm(amb, 0);
  av.v.x += w.x; av.v.z += w.z;
  // um pouco menos de potência que a do voo nivelado: o Sabiá já começa descendo devagar para a pista
  return { av, cmd: { ...comandoNeutro(), potencia: Math.max(0, Math.round((potencia - 0.12) * 100) / 100), flaps: i.flaps } };
}

// ---------- Vento do voo livre ----------
// turbulencia: quanto o vento sacode o avião (m/s), além da turbulência das montanhas
export const VENTOS = {
  calmo: { nome: 'Calmo', nos: 0, rajadas: 0, turbulencia: 0 },
  fraco: { nome: 'Fraco', nos: 8, rajadas: 0.2, turbulencia: 0.15 },
  forte: { nome: 'Forte', nos: 18, rajadas: 0.5, turbulencia: 0.55 },
};
// A direção sai de uma semente: sempre do leste, entre 060 e 120 (de frente para quem decola para o
// leste). A semente também decide as rajadas e a turbulência.
export function sortearVento(tipo = 'fraco', rnd = Math.random) {
  const v = VENTOS[tipo] ?? VENTOS.fraco;
  const direcao = v.nos ? Math.round((60 + rnd() * 60) / 10) * 10 : 0;
  const semente = Math.floor(rnd() * 1e6);
  return { tipo, direcao, nos: v.nos, velocidade: v.nos / KT, rajadas: v.rajadas, turbulencia: v.turbulencia, semente };
}
// O ambiente que a física recebe a cada passo, a partir do vento sorteado.
export function ambienteDoVoo(vento) {
  return {
    vento: vento?.nos ? { direcao: vento.direcao, velocidade: vento.velocidade, rajadas: vento.rajadas, semente: vento.semente ?? 0 } : null,
    turbulencia: { semente: vento?.semente ?? 1, forca: vento?.turbulencia ?? 0 },
  };
}

// ---------- Nota do pouso ----------
export function notaDoPouso({ vs, desvio = 0, naPista = true, inclinacao = 0 }) {
  const fpm = Math.max(0, vs * PES_MIN);
  const toque = fpm < 300 ? 'suave' : fpm < 600 ? 'firme' : 'duro';
  const centralizado = naPista && Math.abs(desvio) <= 4;
  let estrelas = toque === 'suave' ? 3 : toque === 'firme' ? 2 : 1;
  if (!centralizado) estrelas -= 1;
  if (Math.abs(inclinacao) > 8) estrelas -= 1;
  if (!naPista) estrelas = 1;
  estrelas = limitar(estrelas, 1, 3);
  return { toque, fpm: Math.round(fpm), centralizado, naPista, estrelas, desvio: Math.round(desvio * 10) / 10 };
}

export const LIMITE_MOEDAS_DIA = 45;
export const MOEDAS_POR_ESTRELA = { 1: 5, 2: 10, 3: 15 };
const diaDe = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
export function moedasHoje(historico, agora = Date.now()) {
  const hoje = diaDe(agora);
  return historico.filter((h) => h.j === 'voo' && h.moedas && diaDe(h.t) === hoje).reduce((s, h) => s + h.moedas, 0);
}
// Moedas por um pouso na pista: 5 a 15, até o limite do dia.
export function moedasDoPouso(nota, jaHoje = 0) {
  if (!nota.naPista) return 0;
  return Math.max(0, Math.min(MOEDAS_POR_ESTRELA[nota.estrelas] ?? 0, LIMITE_MOEDAS_DIA - jaHoje));
}

// ---------- Torre e acompanhamento do voo ----------
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const fmtRumo = (g) => String(Math.round(((g % 360) + 360) % 360)).padStart(3, '0');
export const textoVento = (v) => (v?.nos ? `vento ${fmtRumo(v.direcao)}° ${v.nos} nós` : 'vento calmo');

// Onde o avião está em relação à pista: distância da linha central, posição ao longo dela e se está dentro.
export function posicaoNaPista(p, ap = ILHA_AZUL) { return naPista(ap, p.x, p.z); }

export function novoVoo({ inicio = 'pista', vento = null, ap = 'ilha-azul' } = {}) {
  return { inicio, vento, ap, fase: inicio === 'pista' ? 'solo' : 'voando', toque: null, avisos: {}, autorizado: inicio === 'ar' ? ap : null, tempo: 0, pousos: 0 };
}

const dicaDoPouso = (ap) => (ap.papi ? ' Siga as luzes do PAPI!' : ap.pista.piso === 'terra' ? ' Pista de terra: toque devagar!' : '');

// Olha o avião a cada pedaço de tempo e devolve as mensagens da torre (quem fala é a torre ou o
// rádio do aeroporto mais perto) e os acontecimentos do voo:
// { torre: texto, quem: 'Torre da Serra' } e { pousou: nota } (quando para na pista depois de pousar).
export function acompanharVoo(voo, av, info, eventos = [], dt = 0.1) {
  const saida = [];
  const perto = aeroportoMaisPerto(av.p.x, av.p.z);
  const torre = (texto, chave = null, ap = perto.ap) => {
    if (chave) { if (voo.avisos[chave]) return; voo.avisos[chave] = true; }
    saida.push({ torre: texto, quem: ap.radio, ap: ap.id });
  };
  voo.tempo += dt;
  if (!voo.avisos.inicio) {
    voo.avisos.inicio = true;
    const ap = aeroporto(voo.ap);
    const c = cabeceiras(ap)[0];
    if (voo.inicio === 'pista') torre(`Sabiá, ${textoVento(voo.vento)}, livre decolagem pista ${c.nome}.${ap.montanha ? ' Na subida, cuidado com as montanhas!' : ''}`, null, ap);
    else torre(`Sabiá, ${ap.radio}: livre pouso pista ${c.nome}, ${textoVento(voo.vento)}.${dicaDoPouso(ap)}`, null, ap);
  }
  for (const ev of eventos) {
    if (ev.tipo === 'decolou') {
      if (voo.fase === 'pousando') { torre('Sabiá, toque e arremetida. Bom voo!'); voo.toque = null; } else if (!voo.avisos.decolou) torre('Sabiá, bom voo! Suba e aproveite a vista. Abra o mapa 🗺️ para escolher onde pousar.', 'decolou');
      voo.fase = 'voando'; voo.autorizado = null; voo.avisos.aprox = false;
    } else if (ev.tipo === 'toque' && voo.fase === 'voando') {
      const ap = aeroportoMaisPerto(ev.x, ev.z).ap;
      const pos = posicaoNaPista(ev, ap);
      const nota = notaDoPouso({ vs: ev.vs, desvio: pos.desvio, naPista: pos.naPista, inclinacao: ev.inclinacao });
      nota.ap = ap.id; nota.aeroporto = ap.nome;
      voo.toque = nota;
      voo.fase = 'pousando';
    }
  }
  if (voo.fase === 'voando' && !av.noChao) {
    // chamando para pousar: perto, baixo e alinhado com uma das cabeceiras de algum aeroporto
    for (const ap of AEROPORTOS) {
      if (dist(av.p, ap.pista) > 7000) continue;
      for (const c of cabeceiras(ap)) {
        const d = dist(av.p, c);
        const loc = paraLocal(ap, av.p.x, av.p.z);
        const antes = -loc.ao * c.sentido - ap.pista.comprimento / 2; // metros antes da cabeceira
        const alinhado = Math.abs(((info.rumo - c.rumo + 540) % 360) - 180) < 40 && Math.abs(loc.lado) < 900;
        const alto = (av.p.y - ap.elevacao) * PES;
        if (voo.autorizado !== `${ap.id}-${c.nome}` && d < 6000 && antes > 300 && alto < 1800 && alinhado) {
          voo.autorizado = `${ap.id}-${c.nome}`;
          torre(`Sabiá, livre pouso pista ${c.nome}, ${textoVento(voo.vento)}.${ap.montanha ? ' Vento de montanha: segure firme!' : dicaDoPouso(ap)}`, null, ap);
        }
      }
    }
    const fora = av.p.x < MAPA.x0 + 1500 || av.p.x > MAPA.x1 - 1500 || av.p.z < MAPA.z0 + 1500 || av.p.z > MAPA.z1 - 1500;
    if (fora) torre('Sabiá, você está saindo do Arquipélago Azul. Dê meia-volta!', 'longe');
    else if (av.p.x > MAPA.x0 + 3500 && av.p.x < MAPA.x1 - 3500 && av.p.z > MAPA.z0 + 3500 && av.p.z < MAPA.z1 - 3500) voo.avisos.longe = false;
  }
  if (av.combustivel < 0.15) torre('Sabiá, combustível baixo! Pouse no aeroporto mais perto.', 'combustivel');
  if (voo.fase === 'pousando' && av.noChao && info.velocidadeSolo < 3 && voo.toque) {
    const nota = voo.toque;
    const ap = aeroporto(nota.ap);
    voo.toque = null; voo.fase = 'solo'; voo.pousos++;
    const como = { suave: 'Pouso suave', firme: 'Pouso firme', duro: 'Pouso duro' }[nota.toque];
    const onde = !nota.naPista ? ' fora da pista' : nota.centralizado ? ' e bem no centro da pista' : ', um pouco fora do centro';
    torre(nota.naPista ? `Sabiá, bem-vindo ${ap.chegada}! ${como}${onde}. Parabéns!` : `Sabiá, ${como.toLowerCase()}${onde}! Da próxima vez, mire na pista.`, null, ap);
    saida.push({ pousou: nota });
  }
  return saida;
}

// A cabeceira com PAPI mais perto que está à frente do avião (ele vindo na direção dela, mais ou menos
// alinhado) e a distância até ela. Sem nenhuma assim, null.
export function papiMaisPerto(av) {
  const proa = Math.atan2(av.v.x, -av.v.z) / RAD;
  let melhor = null; let dmin = Infinity;
  for (const ap of AEROPORTOS) for (const p of papis(ap)) {
    const d = dist(av.p, p);
    const dl = { x: Math.sin(p.rumo * RAD), z: -Math.cos(p.rumo * RAD) };
    const antes = (p.x - av.p.x) * dl.x + (p.z - av.p.z) * dl.z; // metros antes das luzes, na direção do pouso
    const alinhado = Math.abs(((proa - p.rumo + 540) % 360) - 180) < 60;
    if (antes > 0 && alinhado && d < dmin) { dmin = d; melhor = p; }
  }
  return melhor ? { papi: melhor, d: dmin } : null;
}
// Estado das luzes desse PAPI, visto da cabine (null sem nenhum à frente).
export function papiParaAviao(av) {
  const pp = papiMaisPerto(av);
  return pp ? luzesPapi(pp.papi, { x: av.p.x, y: av.p.y + 0.5, z: av.p.z }) : null;
}

// ---------- Opções do voo livre (guardadas em prefs.voo) ----------
export const OPCOES = {
  aeroporto: ['ilha-azul', 'serra', 'fazenda', 'hidro'],
  inicio: ['pista', 'ar'],
  hora: ['manha', 'tarde', 'por', 'noite'],
  tempo: ['sol', 'nuvens', 'chuva', 'neblina'],
  vento: ['calmo', 'fraco', 'forte'],
  ajuda: ['facil', 'medio', 'realista'],
  manche: ['tela', 'inclinar'],
  camera: ['cabine', 'fora', 'longe', 'lateral', 'frente', 'cauda', 'torre', 'cima', 'livre'],
  minimapa: ['proa', 'norte', 'oculto'],
};
export const OPCOES_PADRAO = { aeroporto: 'ilha-azul', inicio: 'pista', hora: 'manha', tempo: 'sol', vento: 'fraco', ajuda: 'facil', manche: 'tela', camera: 'cabine', minimapa: 'proa', licoes: {} };
// Além das opções, prefs.voo guarda as estrelas das lições da Escola de Aviação ({ 1: 3, 2: 1, ... }).
export function normalizarLicoes(x) {
  const r = {};
  if (x && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) {
      const n = Number(k); const e = Math.round(Number(v));
      if (Number.isInteger(n) && n >= 1 && n <= 12 && e >= 1) r[n] = Math.min(3, e);
    }
  }
  return r;
}
export function normalizarOpcoes(o) {
  const r = { ...OPCOES_PADRAO };
  if (o && typeof o === 'object') for (const k of Object.keys(OPCOES)) if (OPCOES[k].includes(o[k])) r[k] = o[k];
  r.licoes = normalizarLicoes(o?.licoes);
  return r;
}

// ---------- Inclinar o celular ----------
// De beta e gamma (deviceorientation) para a inclinação na orientação da tela, em graus:
// rolagem + = girar como um volante para a direita; arfagem + = trazer a borda de cima da tela para si.
export function inclinacaoDaTela(beta, gamma, anguloTela = 0) {
  const b = beta * RAD; const g = gamma * RAD;
  // o "para cima" do mundo nos eixos do aparelho
  const ux = -Math.cos(b) * Math.sin(g); const uy = Math.sin(b); const uz = Math.cos(b) * Math.cos(g);
  const a = anguloTela * RAD;
  const sx = Math.cos(a) * ux - Math.sin(a) * uy;
  return { rolagem: Math.asin(limitar(-sx, -1, 1)) / RAD, arfagem: Math.asin(limitar(uz, -1, 1)) / RAD };
}

// ---------- Navegação ----------
// Distância (m) e rumo (graus) do avião até um aeroporto.
export function rumoEDistancia(av, ap) {
  const dx = ap.pista.x - av.p.x; const dz = ap.pista.z - av.p.z;
  return { d: Math.hypot(dx, dz), rumo: ((Math.atan2(dx, -dz) / RAD) + 360) % 360 };
}
// Escala do minimapa (metros por pixel): mais perto no chão e devagar, mais longe alto e rápido.
export function escalaMinimapa(alturaSoloPes, nos) {
  const alto = Math.max(0, alturaSoloPes) / PES;
  return limitar(14 + alto * 0.035 + Math.max(0, nos - 40) * 0.25, 14, 80);
}
// "4,2 km" ou "800 m".
export const textoDistancia = (m) => (m >= 1000 ? `${(m / 1000).toLocaleString('pt-BR', { maximumFractionDigits: m >= 10000 ? 0 : 1 })} km` : `${Math.round(m / 50) * 50} m`);
