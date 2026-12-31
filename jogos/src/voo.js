// Céu Aberto: o modelo de voo do Sabiá, sem 3D e sem biblioteca. Funções puras sobre um estado
// simples, para dar para testar. O avião é um corpo rígido com 6 graus de liberdade:
// sustentação, arrasto, força lateral, tração da hélice, peso, momentos dos comandos com
// amortecimento e estabilidade, e o trem de pouso (três rodas com mola, atrito e freio).
// Unidades internas no SI (metros, segundos, newtons, radianos); a tela mostra nós, pés e graus.
// Eixos do mundo: x leste, y para cima, z sul. Eixos do avião: x asa direita, y para cima, z para trás
// (o nariz aponta para -z), como um objeto do three.js.
import { altura as alturaMundo, superficie as superficieMundo, nivelAgua as nivelMundo, ILHA_AZUL, AEROPORTOS, MAPA, LAGOS, RAIA, naRaia, aeroporto, aeroportoMaisPerto, cabeceiras, inicioDoVoo, inicioNaAgua, papis, luzesPapi, naPista, bateu, turbulenciaEm, paraLocal } from './voo-mundo.js';

export const KT = 1.943844; // m/s → nós
export const PES = 3.28084; // m → pés
export const PES_MIN = 196.8504; // m/s → pés por minuto
export const DT = 1 / 120; // passo fixo da física
export const TEMPO_MANIVELA = 4; // segundos segurando a manivela para o trem travado descer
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
  // o que muda de um avião para outro (os outros três copiam o Sabiá e trocam estes números)
  id: 'sabia', motores: [{ x: 0, z: -2.4 }], freioHelice: 0.2, alturaRodas: 1.2,
  tremRetratil: false, cdTrem: 0, flutuadores: false, acrobatico: false, dorsoMax: 0,
  // velocidades de referência (nós) para os instrumentos, as dicas e os pilotos automáticos
  nos: { estol: 45, estolFlaps: 40, rotacao: 55, subida: 70, aprox: 63, cruzeiro: 100, maxima: 149 },
};

// Gavião: acrobático de asa baixa, leve e muito ágil. Rola rápido, sobe forte e aguenta voar de
// dorso por uns 15 segundos (depois o motor engasga, sem combustível chegando). Estol ~50, cruzeiro ~130.
export const GAVIAO = {
  ...SABIA, id: 'gaviao', nome: 'Gavião',
  massa: 680, area: 11.2, envergadura: 8, corda: 1.4,
  inercia: { x: 900, y: 1300, z: 560 },
  cl0: 0.1, clAlfa: 5.0, clMax: 1.47, alfaNegativo: -0.27,
  flapsCl: [0, 0.1, 0.2, 0.28], flapsCd: [0, 0.008, 0.02, 0.04],
  cd0: 0.026, k: 0.07,
  tracao0: 3600, vHelice: 124,
  cm0: 0.02, cmAlfa: -1.0, cmProfundor: 0.45, cmQ: -10, cmFlaps: -0.01, cmEstol: -0.12, cmGama: 0.04,
  clAileron: 0.085, clP: -0.4, clBeta: -0.03, nivelamento: 0.004,
  cnBeta: 0.08, cnR: -0.1, cnLeme: 0.055, cnAileron: -0.004, cyBeta: -0.6, cyLeme: 0.13,
  rodas: [
    { id: 'nariz', p: { x: 0, y: -1.1, z: -1.5 }, k: 36000, c: 2400, direcao: true },
    { id: 'esquerda', p: { x: -0.95, y: -1.1, z: 0.25 }, k: 56000, c: 4600, freio: true },
    { id: 'direita', p: { x: 0.95, y: -1.1, z: 0.25 }, k: 56000, c: 4600, freio: true },
  ],
  pontos: [
    { id: 'helice', p: { x: 0, y: -0.05, z: -2.3 } },
    { id: 'asa-esquerda', p: { x: -4, y: -0.22, z: 0.15 } },
    { id: 'asa-direita', p: { x: 4, y: -0.22, z: 0.15 } },
    { id: 'leme', p: { x: 0, y: 1.35, z: 3.75 } },
    { id: 'cabine', p: { x: 0, y: 0.95, z: -0.1 } },
    { id: 'cauda', p: { x: 0, y: -0.2, z: 3.55 }, raspa: true },
    { id: 'barriga', p: { x: 0, y: -0.55, z: -0.4 }, raspa: true },
  ],
  minutosDeCombustivel: 30, rpmMarcha: 800, rpmMax: 2800, vsDuro: 5.4,
  motores: [{ x: 0, z: -2.3 }], alturaRodas: 1.06, acrobatico: true, dorsoMax: 15,
  nos: { estol: 50, estolFlaps: 46, rotacao: 60, subida: 85, aprox: 70, cruzeiro: 130, maxima: 175 },
};

// Albatroz: hidroavião de asa alta com flutuadores. Decola e pousa só na água; na água flutua e taxia
// com o leme d'água e a potência. Estol ~45, cruzeiro ~95.
export const ALBATROZ = {
  ...SABIA, id: 'albatroz', nome: 'Albatroz',
  massa: 1150, area: 20, envergadura: 13, corda: 1.55,
  inercia: { x: 2300, y: 3400, z: 2500 },
  cl0: 0.28, clAlfa: 5.0, clMax: 1.62, alfaNegativo: -0.22,
  flapsCl: [0, 0.15, 0.3, 0.44], flapsCd: [0, 0.008, 0.02, 0.045],
  cd0: 0.055, k: 0.05,
  tracao0: 4400, vHelice: 120,
  cm0: 0.04, cmAlfa: -1.2, cmProfundor: 0.4, cmQ: -12, cmFlaps: -0.012, cmEstol: -0.15, cmGama: 0.06,
  clAileron: 0.05, clP: -0.5, clBeta: -0.08, nivelamento: 0.012,
  cnBeta: 0.07, cnR: -0.11, cnLeme: 0.05, cnAileron: -0.006, cyBeta: -0.7, cyLeme: 0.12,
  // os flutuadores encostam na água em quatro pontos: na frente (com o leme d'água, que vira como a
  // roda do nariz) e no "degrau", logo atrás do centro, onde o hidroavião gira para decolar
  rodas: [
    { id: 'flut-ee', p: { x: -1.55, y: -2.0, z: -1.7 }, k: 30000, c: 6000, flutuador: true, direcao: true },
    { id: 'flut-de', p: { x: 1.55, y: -2.0, z: -1.7 }, k: 30000, c: 6000, flutuador: true, direcao: true },
    { id: 'flut-et', p: { x: -1.55, y: -2.0, z: 0.35 }, k: 30000, c: 6000, flutuador: true },
    { id: 'flut-dt', p: { x: 1.55, y: -2.0, z: 0.35 }, k: 30000, c: 6000, flutuador: true },
  ],
  pontos: [
    { id: 'helice', p: { x: 0, y: -0.75, z: -2.9 } },
    { id: 'asa-esquerda', p: { x: -6.5, y: 1.3, z: 0.2 } },
    { id: 'asa-direita', p: { x: 6.5, y: 1.3, z: 0.2 } },
    { id: 'leme', p: { x: 0, y: 1.9, z: 5.2 } },
    { id: 'cabine', p: { x: 0, y: 1.2, z: -0.6 } },
    { id: 'cauda', p: { x: 0, y: -0.3, z: 5.0 } },
    { id: 'barriga', p: { x: 0, y: -0.95, z: -0.5 } },
  ],
  minutosDeCombustivel: 50, rpmMarcha: 700, rpmMax: 2400, vsDuro: 3.8,
  motores: [{ x: 0, z: -2.8 }], alturaRodas: 1.95, flutuadores: true,
  nos: { estol: 46, estolFlaps: 41, rotacao: 52, subida: 65, aprox: 58, cruzeiro: 95, maxima: 125 },
};

// Condor: bimotor maior, mais pesado e mais lento para reagir, com trem de pouso retrátil. Cruzeiro
// ~160 nós; precisa de pista longa. Com um motor parado ele voa, mas puxa para o lado do motor parado.
export const CONDOR = {
  ...SABIA, id: 'condor', nome: 'Condor',
  massa: 2200, area: 20.5, envergadura: 11.6, corda: 1.75,
  inercia: { x: 6000, y: 10000, z: 7000 },
  cl0: 0.22, clAlfa: 5.0, clMax: 1.55, alfaNegativo: -0.22,
  flapsCl: [0, 0.14, 0.28, 0.4], flapsCd: [0, 0.008, 0.02, 0.045],
  cd0: 0.026, k: 0.0607,
  tracao0: 7600, vHelice: 175,
  cm0: 0.04, cmAlfa: -1.25, cmProfundor: 0.36, cmQ: -14, cmFlaps: -0.012, cmEstol: -0.15, cmGama: 0.06,
  clAileron: 0.045, clP: -0.5, clBeta: -0.08, nivelamento: 0.01,
  cnBeta: 0.08, cnR: -0.12, cnLeme: 0.05, cnAileron: -0.005, cyBeta: -0.7, cyLeme: 0.13,
  rodas: [
    { id: 'nariz', p: { x: 0, y: -1.45, z: -2.6 }, k: 100000, c: 8000, direcao: true },
    { id: 'esquerda', p: { x: -1.7, y: -1.45, z: 0.25 }, k: 170000, c: 14000, freio: true },
    { id: 'direita', p: { x: 1.7, y: -1.45, z: 0.25 }, k: 170000, c: 14000, freio: true },
  ],
  // com o trem recolhido, a barriga e as hélices são o que encosta primeiro (pouso de barriga)
  pontos: [
    { id: 'helice-esquerda', p: { x: -2.5, y: -0.95, z: -2.25 }, barriga: true },
    { id: 'helice-direita', p: { x: 2.5, y: -0.95, z: -2.25 }, barriga: true },
    { id: 'asa-esquerda', p: { x: -5.8, y: -0.25, z: 0.4 } },
    { id: 'asa-direita', p: { x: 5.8, y: -0.25, z: 0.4 } },
    { id: 'leme', p: { x: 0, y: 1.95, z: 5.3 } },
    { id: 'cabine', p: { x: 0, y: 0.95, z: -1.0 } },
    { id: 'cauda', p: { x: 0, y: -0.25, z: 5.0 }, raspa: true },
    { id: 'barriga', p: { x: 0, y: -0.8, z: -0.3 }, barriga: true },
  ],
  minutosDeCombustivel: 60, rpmMarcha: 700, rpmMax: 2600, vsDuro: 4.6,
  motores: [{ x: -2.5, z: -2.3 }, { x: 2.5, z: -2.3 }], freioHelice: 0.2, alturaRodas: 1.4,
  tremRetratil: true, cdTrem: 0.018,
  nos: { estol: 66, estolFlaps: 58, rotacao: 78, subida: 100, aprox: 82, cruzeiro: 160, maxima: 195 },
};

// Falcão: jato esportivo de dois lugares, muito rápido e leve de comandar. Pousa devagar para um jato
// (asa grande e flaps), mas demora a perder velocidade: é preciso reduzir bem antes da pista. O manche
// fica mais "duro" acima da velocidade vPlena, para uma puxada não virar um solavanco.
export const FALCAO = {
  ...SABIA, id: 'falcao', nome: 'Falcão', jato: true,
  massa: 2600, area: 18, envergadura: 8.6, corda: 2.2,
  inercia: { x: 7500, y: 9500, z: 3200 },
  cl0: 0.12, clAlfa: 4.6, clMax: 1.55, alfaNegativo: -0.26,
  flapsCl: [0, 0.16, 0.32, 0.46], flapsCd: [0, 0.012, 0.035, 0.075],
  cd0: 0.021, k: 0.075,
  tracao0: 20000, vHelice: 430,
  cm0: 0.02, cmAlfa: -1.1, cmProfundor: 0.42, cmQ: -14, cmFlaps: -0.01, cmEstol: -0.12, cmGama: 0.04,
  clAileron: 0.04, clP: -0.45, clBeta: -0.03, nivelamento: 0.004,
  cnBeta: 0.1, cnR: -0.14, cnLeme: 0.05, cnAileron: -0.002, cyBeta: -0.6, cyLeme: 0.1,
  rodas: [
    { id: 'nariz', p: { x: 0, y: -1.35, z: -2.9 }, k: 110000, c: 9000, direcao: true },
    { id: 'esquerda', p: { x: -1.25, y: -1.35, z: 0.45 }, k: 190000, c: 15000, freio: true },
    { id: 'direita', p: { x: 1.25, y: -1.35, z: 0.45 }, k: 190000, c: 15000, freio: true },
  ],
  pontos: [
    { id: 'nariz', p: { x: 0, y: -0.2, z: -5.2 } },
    { id: 'asa-esquerda', p: { x: -4.3, y: -0.12, z: 1.4 } },
    { id: 'asa-direita', p: { x: 4.3, y: -0.12, z: 1.4 } },
    { id: 'leme', p: { x: 0, y: 2.1, z: 4.6 } },
    { id: 'cabine', p: { x: 0, y: 0.95, z: -1.8 } },
    { id: 'cauda', p: { x: 0, y: -0.3, z: 4.3 }, raspa: true },
    { id: 'barriga', p: { x: 0, y: -0.65, z: -0.4 }, barriga: true },
  ],
  minutosDeCombustivel: 30, rpmMarcha: 5000, rpmMax: 15000, vsDuro: 5.2,
  motores: [{ x: 0, z: 4 }], freioHelice: 0.03, alturaRodas: 1.3,
  tremRetratil: true, cdTrem: 0.03, acrobatico: true, vPlena: 70,
  nos: { estol: 74, estolFlaps: 65, rotacao: 88, subida: 170, aprox: 92, cruzeiro: 300, maxima: 440 },
};

export const TIPOS = { sabia: SABIA, gaviao: GAVIAO, albatroz: ALBATROZ, condor: CONDOR, falcao: FALCAO };
export const tipoDe = (av) => TIPOS[av?.tipo] ?? SABIA;

export const FLAPS = SABIA.flapsGraus;
export const alfaDeEstol = (S = SABIA) => (S.clMax - S.cl0) / S.clAlfa;

export function densidade(h) { return 1.225 * Math.pow(Math.max(0.2, 1 - 2.25577e-5 * h), 4.2559); }

// Velocidade de estol em voo nivelado (m/s), ao nível do mar.
export function velocidadeDeEstol(flapsIdx = 0, massa = null, S = SABIA) {
  const clMax = S.clMax + S.flapsCl[flapsIdx];
  return Math.sqrt((2 * (massa ?? S.massa) * G) / (1.225 * S.area * clMax));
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
// tipo: 'sabia', 'gaviao', 'albatroz', 'condor' ou 'falcao'; trem: 1 = embaixo, 0 = recolhido (só o Condor e o Falcão recolhem)
export function novoAviao({ x = 0, z = 0, altitude = null, rumo = 90, velocidade = 0, noChao = false, potencia = 0, flaps = 0, arfagem = null, trim = 0, combustivel = 1, altura = alturaMundo, tipo = 'sabia', trem = 1 } = {}) {
  const S = TIPOS[tipo] ?? SABIA;
  const chao = Math.max(altura === alturaMundo ? nivelMundo(x, z) : 0, altura(x, z));
  // no chão (ou na água): as rodas (ou os flutuadores) encostando, já com as molas um pouco apertadas
  const baixo = -S.rodas[0].p.y;
  const y = noChao ? chao + baixo + 0.05 - (S.flutuadores ? 0.16 : 0.095) : Math.max(altitude ?? chao + 300, chao + 20);
  const q = orientacao(rumo, arfagem ?? (noChao ? (S.flutuadores ? 0 : 0.6) : 2), 0);
  const frente = girar(q, v3(0, 0, -1));
  const horiz = Math.hypot(frente.x, frente.z) || 1;
  const rpm = potencia > 0 || noChao ? S.rpmMarcha + (S.rpmMax - S.rpmMarcha) * potencia : 1200;
  return {
    tipo: S.id,
    p: v3(x, y, z),
    v: v3((frente.x / horiz) * velocidade, 0, (frente.z / horiz) * velocidade),
    q,
    w: v3(),
    rpm,
    rpms: S.motores.map(() => rpm),
    combustivel,
    flapsGraus: S.flapsGraus[flaps] ?? 0,
    trim,
    noChao,
    tempoNoAr: noChao ? 0 : 30,
    tempoNoChao: noChao ? 30 : 0,
    rodas: S.rodas.map(() => false),
    naAgua: noChao && S.flutuadores,
    decolou: !noChao,
    pane: null,
    motorParado: false,
    // panes do voo livre e das missões: um motor parado (o do Condor: 0 esquerdo, 1 direito),
    // vazamento de combustível, flaps travados, trem que não baixa e o velocímetro travado
    motorFalho: null, vazamento: 0, flapsTravados: false, tremTravado: false, manivela: 0, velocimetroTravado: null,
    trem: S.tremRetratil ? trem : 1,
    dorso: 0, engasgou: false,
    t: 0,
    // para os instrumentos
    alfa: 0, beta: 0, ias: velocidade, forcaLateral: 0, estol: false,
  };
}

export const copiar = (av) => ({ ...av, p: { ...av.p }, v: { ...av.v }, q: { ...av.q }, w: { ...av.w }, rodas: [...av.rodas], rpms: [...(av.rpms ?? [av.rpm])] });

// ---------- Aerodinâmica ----------
export function coefSustentacao(a, dCl = 0, S = SABIA) {
  const as = alfaDeEstol(S); const an = S.alfaNegativo;
  let cl;
  if (a > as) { const pico = S.cl0 + dCl + S.clAlfa * as; cl = Math.max(pico * 0.62, pico - 2.4 * (a - as)); }
  else if (a < an) { const pico = S.cl0 + dCl + S.clAlfa * an; cl = Math.min(pico * 0.62, pico + 2.4 * (an - a)); }
  else cl = S.cl0 + dCl + S.clAlfa * a;
  // ângulos enormes (avião caindo de lado ou de ré): vira uma placa plana
  const t = suave(0.5, 0.9, Math.abs(a));
  return cl * (1 - t) + Math.sin(2 * a) * t;
}

export function coefArrasto(a, cl, flapsCd = 0, S = SABIA) {
  const as = alfaDeEstol(S);
  let cd = S.cd0 + flapsCd + S.k * Math.min(cl * cl, 4);
  if (a > as) cd += 0.9 * (a - as);
  if (a < S.alfaNegativo) cd += 0.9 * (S.alfaNegativo - a);
  return Math.max(cd, S.cd0 + 1.3 * Math.sin(a) ** 2);
}

function indiceFlaps(graus, S = SABIA) {
  // interpola entre as posições (os flaps andam devagar)
  const f = limitar(graus / 10, 0, 3);
  const i = Math.min(2, Math.floor(f)); const t = f - i;
  return { cl: S.flapsCl[i] + (S.flapsCl[i + 1] - S.flapsCl[i]) * t, cd: S.flapsCd[i] + (S.flapsCd[i + 1] - S.flapsCd[i]) * t, frac: graus / 30 };
}

// a pista de terra freia mais que o asfalto (e a grama, mais ainda): a corrida fica mais lenta
const ATRITO = { pista: 0.02, asfalto: 0.022, terra: 0.05, grama: 0.06, areia: 0.16, agua: 0.5 };

// O casco dos flutuadores na água (por ponto de apoio): bem pesado devagar, mais pesado ainda na
// "corcova" (uns 15 nós, antes de o flutuador subir e deslizar) e mais leve planando.
export function atritoDaAgua(v) {
  const a = Math.abs(v);
  return 0.012 + 0.012 * Math.min(a, 4) + 0.15 * Math.exp(-(((a - 8) / 4) ** 2)) + 0.003 * a;
}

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
  const S = tipoDe(av);
  const info = leitura(av);
  const facil = nivel === 'facil';
  const autoLeme = nivel !== 'realista';
  let aileron = expo(limitar(bruto.manche.x, -1, 1), 1.4);
  let profundor = expo(limitar(bruto.manche.y, -1, 1), 1.3);
  if (S.vPlena) profundor *= Math.min(1, (S.vPlena / Math.max(1, av.ias)) ** 2); // jato: manche mais duro correndo
  let leme = limitar(bruto.leme, -1, 1);
  const fi = info.inclinacao; // graus, + = direita
  // o Gavião faz acrobacias: no Fácil ele não limita a inclinação e só nivela as asas quando o
  // piloto solta o manche de vez (não no meio de um looping, com o manche puxado)
  const acro = S.acrobatico;
  const puxando = Math.abs(bruto.manche.y) > 0.3;
  if (!av.noChao) {
    if (facil) {
      const lim = 35;
      if (Math.abs(bruto.manche.x) < 0.08) { if (!acro || !puxando) aileron = limitar(-fi * 0.025 - info.taxaRolagem * 0.01, -0.5, 0.5); } // nivela as asas
      else if (!acro && Math.sign(aileron) === Math.sign(fi) && Math.abs(fi) > lim - 8) aileron *= limitar((lim - Math.abs(fi)) / 8, 0, 1);
      if (!acro && Math.abs(fi) > lim) aileron -= Math.sign(fi) * limitar((Math.abs(fi) - lim) / 8, 0, 1);
      // nas curvas, um pouquinho de manche para trás sozinho
      if (!acro || Math.abs(fi) < 70) profundor += 0.22 * (1 / Math.cos(Math.min(Math.abs(fi), 60) * RAD) - 1);
      // proteção de estol: não deixa o ângulo de ataque passar perto do estol
      // (conta o trim junto e não deixa o nariz subir demais, para não chegar devagar no estol)
      if (protecaoEstol) {
        const lim2 = alfaDeEstol(S) - 4.5 * RAD;
        const exc = av.alfa - lim2 + Math.max(0, info.taxaArfagem) * 0.25 * RAD;
        if (exc > 0) profundor = Math.min(profundor, -av.trim + 0.15 - exc * 22);
        // (no Gavião não: no looping o nariz passa da vertical; o ângulo de ataque já está protegido)
        if (info.arfagem > 18 && !acro) profundor -= (info.arfagem - 18) * 0.06;
      }
      profundor = Math.min(profundor, 1);
    }
    if (autoLeme && Math.abs(bruto.leme) < 0.1) {
      // leme coordenado: zera a derrapagem e compensa a guinada adversa
      leme = limitar(leme + av.beta * 9 - (S.cnAileron / S.cnLeme) * aileron, -1, 1);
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
    // o trim acompanha o manche, menos quando a proteção de estol está segurando o nariz (e nas
    // acrobacias, com o manche bem puxado ou empurrado)
    pilotoArfagem: (facil && protecaoEstol && av.alfa > alfaDeEstol(S) - 6 * RAD) || (acro && Math.abs(bruto.manche.y) > 0.5) ? Math.min(0, acro ? 0 : bruto.manche.y) : bruto.manche.y,
    // trem (1 embaixo, 0 recolhido) e a manivela de emergência (segurando)
    trem: bruto.trem ?? 1, manivela: !!bruto.manivela,
  };
}

// ---------- Um passo da física ----------
// amb: { vento, altura(x, z), superficie(x, z) }. Devolve a lista de acontecimentos do passo
// (toque, decolou, pane).
export function passo(av, cmd, amb = {}, dt = DT) {
  const eventos = [];
  if (av.pane) return eventos;
  const S = tipoDe(av);
  const altura = amb.altura ?? alturaMundo;
  const superficie = amb.superficie ?? superficieMundo;
  const agua = amb.agua ?? (amb.altura ? () => 0 : nivelMundo);
  av.t += dt;
  const pane = (motivo, extra = {}) => { av.pane = { motivo, ...extra }; eventos.push({ tipo: 'pane', motivo, ...extra }); return eventos; };

  // flaps andam 5° por segundo (travados, não andam); o trim elétrico acompanha o manche devagarinho
  const alvoFlaps = S.flapsGraus[cmd.flaps] ?? 0;
  if (!av.flapsTravados) av.flapsGraus += limitar(alvoFlaps - av.flapsGraus, -5 * dt, 5 * dt);
  if (!av.noChao && Math.abs(cmd.pilotoArfagem ?? 0) > 0.05) av.trim = limitar(av.trim + cmd.pilotoArfagem * 0.06 * dt, -0.6, 0.6);

  // trem retrátil (Condor): leva 5 s para subir ou descer; no chão não recolhe. Travado (pane), só
  // desce com a manivela de emergência: segurando o botão, ele desce aos pouquinhos.
  if (S.tremRetratil) {
    let alvo = av.noChao ? 1 : (cmd.trem ?? 1);
    if (av.tremTravado) {
      alvo = Math.min(alvo, av.trem);
      if (cmd.manivela && !av.noChao) {
        av.manivela += dt;
        av.trem = Math.max(av.trem, limitar(av.manivela / TEMPO_MANIVELA, 0, 1));
        if (av.manivela >= TEMPO_MANIVELA) { av.tremTravado = false; av.trem = 1; eventos.push({ tipo: 'manivela' }); }
      }
    }
    const antes = av.trem;
    av.trem = limitar(av.trem + limitar(alvo - av.trem, -dt / 5, dt / 5), 0, 1);
    if (antes < 1 && av.trem >= 1) eventos.push({ tipo: 'trem', embaixo: true });
    if (antes > 0 && av.trem <= 0) eventos.push({ tipo: 'trem', embaixo: false });
  }

  // voo de dorso (Gavião): depois de uns 15 s de cabeça para baixo o motor engasga, até desvirar
  if (S.dorsoMax) {
    const cimaY = girar(av.q, v3(0, 1, 0)).y;
    if (cimaY < -0.25 && !av.noChao) av.dorso += dt; else av.dorso = Math.max(0, av.dorso - dt * 2);
    if (!av.engasgou && av.dorso > S.dorsoMax) { av.engasgou = true; eventos.push({ tipo: 'engasgou' }); }
    if (av.engasgou && av.dorso < S.dorsoMax * 0.5) av.engasgou = false;
  }

  // motores (parado por pane, sem combustível ou engasgado: a hélice gira com o vento, ou para)
  const temCombustivel = av.combustivel > 0 && !av.motorParado;
  const thr = temCombustivel && !av.engasgou ? cmd.potencia : 0;
  const vento = ventoEm(amb, av.t);
  // turbulência: perto das montanhas e no vento forte (amb.turbulencia = { semente, forca })
  const tb = amb.turbulencia ? turbulenciaEm(av.p.x, av.p.y, av.p.z, av.t, amb.turbulencia) : null;
  if (tb) { vento.x += tb.x; vento.y += tb.y; vento.z += tb.z; }
  const va = v3(av.v.x - vento.x, av.v.y - vento.y, av.v.z - vento.z);
  const vb = desgirar(av.q, va);
  const V = Math.hypot(vb.x, vb.y, vb.z);
  const vFrente = -vb.z;
  const nm = S.motores.length;
  if (!av.rpms || av.rpms.length !== nm) av.rpms = S.motores.map(() => av.rpm);
  let tracao = 0; let guinadaMotores = 0; let rpmSoma = 0; let algumLigado = false;
  for (let k = 0; k < nm; k++) {
    const falho = av.motorFalho === k || av.motorParado;
    const liga = temCombustivel && !av.engasgou && av.motorFalho !== k;
    const tk = liga ? cmd.potencia : 0;
    // parado por pane: a hélice fica parada (embandeirada); sem combustível: gira com o vento
    const rpmAlvo = liga ? S.rpmMarcha + (S.rpmMax - S.rpmMarcha) * tk + Math.max(0, vFrente) * 4 : falho ? 0 : Math.max(0, vFrente) * 24;
    av.rpms[k] += (rpmAlvo - av.rpms[k]) * Math.min(1, dt * (falho ? 1.2 : 2.5));
    rpmSoma += av.rpms[k];
    if (liga) algumLigado = true;
    // com o motor reduzido, a hélice girando ao vento freia um pouco (parada, freia menos)
    const freio = (falho ? 0.4 : 1) * S.freioHelice * (1 - tk) ** 2 * vFrente * Math.abs(vFrente);
    const tf = (liga ? (S.tracao0 / nm) * (0.04 + 0.96 * tk) * Math.max(0, 1 - Math.max(0, vFrente) / S.vHelice) : 0) - freio;
    tracao += tf;
    // um motor só (Condor): a força fora do meio gira o nariz para o lado do motor parado
    guinadaMotores += S.motores[k].x * tf;
  }
  av.rpm = rpmSoma / nm;
  if (temCombustivel && algumLigado) av.combustivel = Math.max(0, av.combustivel - ((0.12 + 0.88 * thr) * dt) / (S.minutosDeCombustivel * 60));
  if (av.vazamento && av.combustivel > 0) av.combustivel = Math.max(0, av.combustivel - av.vazamento * dt);

  // forças e momentos no corpo do avião
  const F = v3(0, 0, -tracao);
  const M = v3(0, guinadaMotores, 0);
  const rho = densidade(av.p.y);
  const fl = indiceFlaps(av.flapsGraus, S);
  let alfa = 0; let beta = 0;
  if (V > 0.5) {
    alfa = Math.atan2(-vb.y, -vb.z);
    beta = Math.asin(limitar(vb.x / V, -1, 1));
    const qd = 0.5 * rho * V * V;
    const cl = coefSustentacao(alfa, fl.cl, S);
    const cd = coefArrasto(alfa, cl, fl.cd + S.cdTrem * av.trem, S);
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
    const as = alfaDeEstol(S);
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

  // trem de pouso (ou flutuadores) e pontos de batida
  // batida forte num morro (chão inclinado, ou o avião nem estava descendo) é "terreno"; no plano, "pouso duro"
  const batida = (a, alt) => {
    const d = 4;
    const inclinacaoDoChao = Math.hypot(alt(a.p.x + d, a.p.z) - alt(a.p.x - d, a.p.z), alt(a.p.x, a.p.z + d) - alt(a.p.x, a.p.z - d)) / (2 * d);
    return inclinacaoDoChao > 0.18 || -a.v.y < 2 ? 'terreno' : 'pouso-duro';
  };
  const recolhido = S.tremRetratil && av.trem < 0.99;
  let tocando = 0; let naAgua = false; let naTerra = false;
  const contatos = [];
  const pesoNasRodas = [];
  for (let k = 0; k < S.rodas.length; k++) {
    const roda = S.rodas[k];
    if (recolhido) { av.rodas[k] = false; continue; } // trem recolhido (ou no meio do caminho): rodas guardadas
    const r = contato(av, roda.p, altura, superficie, agua);
    if (!r) { av.rodas[k] = false; continue; }
    if (roda.flutuador) {
      if (r.agua) naAgua = true;
      else {
        // flutuador na terra: só devagarinho, encostando na praia; batendo, é pouso ruim
        const vh = Math.hypot(r.vw.x, r.vw.z);
        if (av.tempoNoAr > 0.5 || vh > 4 || r.vw.y < -2) return pane('terra-hidro');
        naTerra = true;
      }
    } else if (r.agua) return pane('agua');
    av.rodas[k] = true;
    tocando++;
    if (r.pen > (roda.flutuador ? 0.9 : 0.6)) { const motivo = roda.flutuador ? 'pouso-duro' : batida(av, altura); return pane(motivo); }
    const N = Math.max(0, roda.k * r.pen - roda.c * r.vw.y);
    // direção da roda: a do nariz vira com o leme (menos quando corre); na água, o leme d'água de trás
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
    let Ff; let Fl;
    if (roda.flutuador && r.agua) {
      // o casco na água: freia conforme a velocidade (a "corcova" antes de planar) e não escorrega de lado
      Ff = -atritoDaAgua(vf) * N * limitar(vf / 0.3, -1, 1);
      Fl = -0.9 * N * limitar(vl / 0.5, -1, 1);
    } else {
      const mu = roda.flutuador ? 0.7 : (ATRITO[r.sup] ?? 0.05) + (roda.freio ? cmd.freio * 0.6 : 0);
      Ff = -mu * N * limitar(vf / 0.12, -1, 1);
      Fl = -0.85 * N * limitar(vl / 0.35, -1, 1);
    }
    const Fw = v3(dir.x * Ff + lado.x * Fl, N, dir.z * Ff + lado.z * Fl);
    contatos.push({ p: roda.p, F: Fw });
    pesoNasRodas.push(N);
  }
  av.naAgua = naAgua && !naTerra;
  for (const ponto of S.pontos) {
    const r = contato(av, ponto.p, altura, superficie, agua);
    if (!r) continue;
    // trem recolhido: a barriga ou as hélices no chão é pouso de barriga
    if (ponto.barriga && recolhido) return pane(r.agua ? 'agua' : 'barriga', { ponto: ponto.id });
    const forte = r.vw.y < -3;
    if (r.agua || !ponto.raspa || forte) {
      const motivo = r.agua ? (S.flutuadores && ponto.id === 'barriga' ? 'pouso-duro' : 'agua') : ponto.raspa ? batida(av, altura) : 'terreno';
      return pane(motivo, { ponto: ponto.id });
    }
    // arranhou de leve (a cauda numa decolagem muito empinada): escorrega no chão
    const N = Math.max(0, 50000 * r.pen - 4000 * r.vw.y);
    const h = Math.hypot(r.vw.x, r.vw.z) || 1;
    contatos.push({ p: ponto.p, F: v3((-r.vw.x / h) * N * 0.5 * limitar(h / 0.3, 0, 1), N, (-r.vw.z / h) * N * 0.5 * limitar(h / 0.3, 0, 1)) });
  }
  // obstáculos: prédios, casas e as árvores perto das pistas (só quando está baixinho)
  if (!amb.semObstaculos && av.p.y - Math.max(0, altura(av.p.x, av.p.z)) < 45) {
    const b = bateu(av.p.x, av.p.y - 0.6, av.p.z);
    if (b) return pane(b);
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
      const ev = { tipo: 'toque', vs, x: av.p.x, z: av.p.z, velocidade: av.ias, inclinacao: inclinacaoDe(av.q) / RAD, rumo, superficie: av.naAgua ? 'agua' : superficie(av.p.x, av.p.z), nariz: !S.flutuadores && av.rodas[0] && !av.rodas[1] && !av.rodas[2], agua: av.naAgua, aviao: S.id };
      eventos.push(ev);
      if (vs > S.vsDuro) return pane(batida(av, altura));
    }
    av.noChao = true; av.tempoNoChao += dt; av.tempoNoAr = 0;
  } else {
    av.tempoNoAr += dt;
    if (av.tempoNoAr > 0.6) {
      if (av.noChao && av.p.y - Math.max(agua(av.p.x, av.p.z), altura(av.p.x, av.p.z)) > S.alturaRodas + 2.8) { av.noChao = false; av.decolou = true; av.tempoNoChao = 0; eventos.push({ tipo: 'decolou', velocidade: av.ias, x: av.p.x }); }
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
  if (av.noChao && !S.flutuadores && cmd.freio && Math.hypot(av.v.x, av.v.z) < 0.15 && thr < 0.3) { av.v.x = 0; av.v.z = 0; av.w.y = 0; }

  av.estol = !av.noChao && V > 5 && alfa > alfaDeEstol(S) - 3 * RAD;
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
  const S = tipoDe(av);
  const frente = girar(av.q, v3(0, 0, -1));
  let rumo = Math.atan2(frente.x, -frente.z) / RAD;
  if (rumo < 0) rumo += 360;
  const ww = girar(av.q, av.w);
  const altura = amb.altura ?? alturaMundo;
  // o chão (ou a água da lagoa e do rio, que ficam acima do mar)
  const chao = amb.altura ? Math.max(0, altura(av.p.x, av.p.z)) : Math.max(nivelMundo(av.p.x, av.p.z), altura(av.p.x, av.p.z));
  const kt = av.ias * KT;
  return {
    // nós (indicada); com o velocímetro em pane, ele fica parado num número
    velocidade: av.velocimetroTravado ?? kt,
    velocidadeReal: kt,
    velocidadeSolo: Math.hypot(av.v.x, av.v.z) * KT,
    altitude: av.p.y * PES, // pés acima do mar
    alturaSolo: (av.p.y - S.alturaRodas - chao) * PES,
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
    rpms: av.rpms ?? [av.rpm],
    combustivel: av.combustivel,
    flaps: av.flapsGraus,
    estol: av.estol,
    noChao: av.noChao,
    naAgua: !!av.naAgua,
    trim: av.trim,
    trem: av.trem ?? 1,
    tipo: S.id,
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
export function equilibrio(vel, altitude = 300, flaps = 0, S = SABIA, trem = 1) {
  const rho = densidade(altitude);
  const qS = 0.5 * rho * vel * vel * S.area;
  const fl = indiceFlaps(S.flapsGraus[flaps], S);
  const cdExtra = fl.cd + S.cdTrem * (S.tremRetratil ? trem : 1);
  const W = S.massa * G;
  const nm = S.motores.length;
  let alfa = (W / qS - S.cl0 - fl.cl) / S.clAlfa;
  let thr = 0.5;
  for (let k = 0; k < 20; k++) {
    const cl = coefSustentacao(alfa, fl.cl, S);
    const D = qS * coefArrasto(alfa, cl, cdExtra, S);
    const fator = S.tracao0 * Math.max(0.05, 1 - (vel * Math.cos(alfa)) / S.vHelice);
    const T = D / Math.cos(alfa); // empuxo para vencer o arrasto
    const va = vel * Math.cos(alfa);
    for (let j = 0; j < 4; j++) thr = ((T + nm * S.freioHelice * (1 - thr) ** 2 * va * va) / fator - 0.04) / 0.96;
    // sustentação + parte vertical da tração = peso
    const falta = W - qS * cl - T * Math.sin(alfa);
    alfa += falta / (qS * S.clAlfa);
  }
  const trim = -(S.cm0 + S.cmAlfa * alfa + S.cmFlaps * (S.flapsGraus[flaps] / 30)) / S.cmProfundor;
  return { alfa, trim, potencia: thr };
}

export function aviaoEmVoo({ x = 0, z = 0, altitude = 600, rumo = 90, velocidade = 45, flaps = 0, altura, tipo = 'sabia', trem = null } = {}) {
  const S = TIPOS[tipo] ?? SABIA;
  // no ar, o Condor já vem com o trem recolhido (menos na aproximação, com flaps)
  const tr = S.tremRetratil ? (trem ?? (flaps > 0 ? 1 : 0)) : 1;
  const e = equilibrio(velocidade, altitude, flaps, S, tr);
  const av = novoAviao({ x, z, altitude, rumo, velocidade, flaps, arfagem: e.alfa / RAD, trim: e.trim, potencia: e.potencia, altura, tipo: S.id, trem: tr });
  av.alfa = e.alfa;
  return { av, potencia: e.potencia };
}

// Começo do voo livre: na cabeceira de um aeroporto (motor ligado, pronto para decolar) ou no ar,
// na aproximação dele.
// O Albatroz começa sempre na água da Base de Hidroavião (na raia de boias ou chegando nela).
export function comecarVoo(onde = 'pista', apId = 'ilha-azul', amb = null, tipo = 'sabia') {
  const S = TIPOS[tipo] ?? SABIA;
  const i = S.flutuadores ? inicioNaAgua(onde) : inicioDoVoo(onde, apId);
  const w = ventoEm(amb, 0);
  if (i.noChao) {
    const av = novoAviao({ ...i, tipo: S.id });
    return { av, cmd: { ...comandoNeutro(), potencia: 0, flaps: i.flaps, freio: 0, trem: 1 } };
  }
  // cada avião chega na velocidade de aproximação dele
  const vel = S.id === 'sabia' ? i.velocidade : (S.nos.aprox + 8) / KT;
  const { av, potencia } = aviaoEmVoo({ x: i.x, z: i.z, altitude: i.altitude, rumo: i.rumo, velocidade: vel, flaps: i.flaps, tipo: S.id, trem: 1 });
  // já voando dentro do vento: a velocidade em relação ao ar é a de equilíbrio (senão o vento de frente o faz subir)
  av.v.x += w.x; av.v.z += w.z;
  // um pouco menos de potência que a do voo nivelado: o avião já começa descendo devagar para a pista
  return { av, cmd: { ...comandoNeutro(), potencia: Math.max(0, Math.round((potencia - 0.12) * 100) / 100), flaps: i.flaps, trem: 1 } };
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

export function novoVoo({ inicio = 'pista', vento = null, ap = 'ilha-azul', aviao = 'sabia' } = {}) {
  const S = TIPOS[aviao] ?? SABIA;
  return { inicio, vento, ap: S.flutuadores ? 'hidro' : ap, aviao: S.id, fase: inicio === 'pista' ? 'solo' : 'voando', toque: null, avisos: {}, autorizado: inicio === 'ar' ? ap : null, tempo: 0, pousos: 0 };
}

const dicaDoPouso = (ap) => (ap.papi ? ' Siga as luzes do PAPI!' : ap.pista.piso === 'terra' ? ' Pista de terra: toque devagar!' : '');

// Onde o hidroavião encostou na água: na raia de boias da Base, na Lagoa Verde ou no mar.
export function lugarNaAgua(x, z) {
  const L = LAGOS[0];
  if (Math.hypot(x - L.x, z - L.z) < L.r) return { id: 'lagoa', nome: 'Lagoa Verde', chegada: 'à Lagoa Verde', em: 'na Lagoa Verde', radio: 'Rádio Hidrobase' };
  const r = naRaia(x, z);
  if (Math.abs(r.ao) < RAIA.comprimento / 2 + 300 && Math.abs(r.lado) < 400) return { id: 'hidro', nome: 'Base de Hidroavião', chegada: 'à Base de Hidroavião', radio: 'Rádio Hidrobase', raia: r };
  return { id: 'mar', nome: 'Mar aberto', chegada: 'ao mar', em: 'no mar', radio: aeroportoMaisPerto(x, z).ap.radio };
}
// A nota de um pouso na água: vale qualquer água calma; na raia, o centro conta.
export function notaNaAgua(ev) {
  const lugar = lugarNaAgua(ev.x, ev.z);
  const desvio = lugar.raia ? lugar.raia.lado : 0;
  const nota = notaDoPouso({ vs: ev.vs, desvio: lugar.raia && !lugar.raia.naRaia ? 99 : desvio, naPista: true, inclinacao: ev.inclinacao });
  nota.agua = true; nota.ap = lugar.id === 'hidro' ? 'hidro' : lugar.id; nota.aeroporto = lugar.nome; nota.chegada = lugar.chegada; nota.em = lugar.em ?? `na ${lugar.nome}`;
  nota.centralizado = !lugar.raia || lugar.raia.naRaia;
  return nota;
}

// Olha o avião a cada pedaço de tempo e devolve as mensagens da torre (quem fala é a torre ou o
// rádio do aeroporto mais perto) e os acontecimentos do voo:
// { torre: texto, quem: 'Torre da Serra' } e { pousou: nota } (quando para na pista depois de pousar).
export function acompanharVoo(voo, av, info, eventos = [], dt = 0.1) {
  const saida = [];
  const S = tipoDe(av);
  const nome = S.nome;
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
    if (S.flutuadores) {
      if (voo.inicio === 'pista') torre(`${nome}, ${textoVento(voo.vento)}, livre decolagem na raia 06, entre as boias. Potência toda e manche um pouco puxado!`, null, ap);
      else torre(`${nome}, ${ap.radio}: livre pouso na raia 06, entre as boias, ${textoVento(voo.vento)}. Hidroavião só pousa na água!`, null, ap);
    } else if (voo.inicio === 'pista') torre(`${nome}, ${textoVento(voo.vento)}, livre decolagem pista ${c.nome}.${ap.montanha ? ' Na subida, cuidado com as montanhas!' : ''}${S.tremRetratil ? ' Depois de subir, recolha o trem.' : ''}`, null, ap);
    else torre(`${nome}, ${ap.radio}: livre pouso pista ${c.nome}, ${textoVento(voo.vento)}.${dicaDoPouso(ap)}${S.tremRetratil ? ' Confira o trem embaixo!' : ''}`, null, ap);
  }
  for (const ev of eventos) {
    if (ev.tipo === 'decolou') {
      if (voo.fase === 'pousando') { torre(`${nome}, toque e arremetida. Bom voo!`); voo.toque = null; } else if (!voo.avisos.decolou) torre(`${nome}, bom voo! Suba e aproveite a vista. Abra o mapa 🗺️ para escolher onde pousar.`, 'decolou');
      voo.fase = 'voando'; voo.autorizado = null; voo.avisos.aprox = false;
    } else if (ev.tipo === 'toque' && voo.fase === 'voando') {
      let nota;
      if (ev.agua) nota = notaNaAgua(ev);
      else {
        const ap = aeroportoMaisPerto(ev.x, ev.z).ap;
        const pos = posicaoNaPista(ev, ap);
        nota = notaDoPouso({ vs: ev.vs, desvio: pos.desvio, naPista: pos.naPista, inclinacao: ev.inclinacao });
        nota.ap = ap.id; nota.aeroporto = ap.nome; nota.chegada = ap.chegada;
      }
      nota.aviao = S.id;
      voo.toque = nota;
      voo.fase = 'pousando';
    }
  }
  if (voo.fase === 'voando' && !av.noChao) {
    // chamando para pousar: perto, baixo e alinhado com uma das cabeceiras de algum aeroporto
    // (o hidroavião: com a raia de boias)
    for (const ap of AEROPORTOS) {
      if (dist(av.p, ap.pista) > 7000) continue;
      if (S.flutuadores) {
        if (ap.id !== 'hidro') continue;
        const r = naRaia(av.p.x, av.p.z);
        const alinhado = Math.abs(((info.rumo - RAIA.rumo + 540) % 360) - 180) < 40 && Math.abs(r.lado) < 900;
        if (voo.autorizado !== 'raia' && r.ao < -RAIA.comprimento / 2 - 300 && r.ao > -6000 && (av.p.y * PES) < 1800 && alinhado) {
          voo.autorizado = 'raia';
          torre(`${nome}, livre pouso na raia 06, ${textoVento(voo.vento)}. Toque devagar, com o nariz um pouco para cima.`, null, ap);
        }
        continue;
      }
      for (const c of cabeceiras(ap)) {
        const d = dist(av.p, c);
        const loc = paraLocal(ap, av.p.x, av.p.z);
        const antes = -loc.ao * c.sentido - ap.pista.comprimento / 2; // metros antes da cabeceira
        const alinhado = Math.abs(((info.rumo - c.rumo + 540) % 360) - 180) < 40 && Math.abs(loc.lado) < 900;
        const alto = (av.p.y - ap.elevacao) * PES;
        if (voo.autorizado !== `${ap.id}-${c.nome}` && d < 6000 && antes > 300 && alto < 1800 && alinhado) {
          voo.autorizado = `${ap.id}-${c.nome}`;
          torre(`${nome}, livre pouso pista ${c.nome}, ${textoVento(voo.vento)}.${ap.montanha ? ' Vento de montanha: segure firme!' : dicaDoPouso(ap)}${S.tremRetratil ? ' Trem embaixo?' : ''}`, null, ap);
        }
      }
    }
    const fora = av.p.x < MAPA.x0 + 1500 || av.p.x > MAPA.x1 - 1500 || av.p.z < MAPA.z0 + 1500 || av.p.z > MAPA.z1 - 1500;
    if (fora) torre(`${nome}, você está saindo do Arquipélago Azul. Dê meia-volta!`, 'longe');
    else if (av.p.x > MAPA.x0 + 3500 && av.p.x < MAPA.x1 - 3500 && av.p.z > MAPA.z0 + 3500 && av.p.z < MAPA.z1 - 3500) voo.avisos.longe = false;
  }
  if (av.combustivel < 0.15) torre(`${nome}, combustível baixo! Pouse no ${S.flutuadores ? 'lugar com água' : 'aeroporto'} mais perto.`, 'combustivel');
  if (voo.fase === 'pousando' && av.noChao && info.velocidadeSolo < 3 && voo.toque) {
    const nota = voo.toque;
    const ap = aeroporto(nota.ap === 'lagoa' || nota.ap === 'mar' ? 'hidro' : nota.ap);
    voo.toque = null; voo.fase = 'solo'; voo.pousos++;
    const como = { suave: 'Pouso suave', firme: 'Pouso firme', duro: 'Pouso duro' }[nota.toque];
    const onde = nota.agua ? (nota.ap === 'hidro' ? (nota.centralizado ? ' e bem entre as boias' : ', um pouco fora da raia') : ' na água') : !nota.naPista ? ' fora da pista' : nota.centralizado ? ' e bem no centro da pista' : ', um pouco fora do centro';
    const quem = nota.agua ? { radio: nota.ap === 'mar' ? aeroportoMaisPerto(av.p.x, av.p.z).ap.radio : 'Rádio Hidrobase', id: ap.id } : ap;
    saida.push(nota.naPista ? { torre: `${nome}, bem-vindo ${nota.chegada ?? ap.chegada}! ${como}${onde}. Parabéns!`, quem: quem.radio, ap: quem.id } : { torre: `${nome}, ${como.toLowerCase()}${onde}! Da próxima vez, mire na pista.`, quem: ap.radio, ap: ap.id });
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
  tempo: ['sol', 'nuvens', 'mar', 'chuva', 'neblina'],
  vento: ['calmo', 'fraco', 'forte'],
  ajuda: ['facil', 'medio', 'realista'],
  manche: ['tela', 'inclinar'],
  camera: ['cabine', 'fora', 'longe', 'lateral', 'frente', 'cauda', 'torre', 'cima', 'livre'],
  minimapa: ['proa', 'norte', 'oculto'],
  aviao: ['sabia', 'gaviao', 'albatroz', 'condor', 'falcao'],
  panes: ['nao', 'sim'],
};
export const OPCOES_PADRAO = { aeroporto: 'ilha-azul', inicio: 'pista', hora: 'manha', tempo: 'sol', vento: 'fraco', ajuda: 'facil', manche: 'tela', camera: 'cabine', minimapa: 'proa', aviao: 'sabia', panes: 'nao', licoes: {}, missoes: {} };
// As missões especiais (3 por avião, em voo-missoes.js): prefs.voo.missoes guarda as estrelas de cada uma.
export const IDS_MISSOES = ['looping', 'tonneau', 'show', 'pouso-agua', 'pier', 'lagoa', 'trem', 'viagem', 'um-motor'];
export function normalizarMissoes(x) {
  const r = {};
  if (x && typeof x === 'object') {
    for (const [k, v] of Object.entries(x)) {
      const e = Math.round(Number(v));
      if (IDS_MISSOES.includes(k) && e >= 1) r[k] = Math.min(3, e);
    }
  }
  return r;
}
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
  r.missoes = normalizarMissoes(o?.missoes);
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
