// Regras do Rota dos Portos: como o navio anda, os contratos das empresas, a carga e o pagamento.
import * as M from './navio-mundo.js';

const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
export const NOS = 1.35; // nós mostrados na tela por metro por segundo
export const NAVIO = { nome: 'Gaivota', comprimento: 62, boca: 14, calado: 3.6, vmax: 13, lugares: 24 };

export const EMPRESAS = [
  { id: 'frutas', nome: 'Frutas Sol', icone: '🍍', cor: '#e8892b', carga: 'frutas geladas', jeito: 'gelada', dica: 'Gelada: tem prazo para chegar.' },
  { id: 'madeira', nome: 'Madeirão', icone: '🪵', cor: '#3f8a5c', carga: 'madeira', jeito: 'pesada', dica: 'Pesada: o navio demora mais para andar e parar.' },
  { id: 'mar', nome: 'Mar & Cia', icone: '🐟', cor: '#2f77c9', carga: 'peixe fresco', jeito: 'gelada', dica: 'Gelada: tem prazo para chegar.' },
  { id: 'zum', nome: 'Brinquedos Zum', icone: '🧸', cor: '#a9559c', carga: 'brinquedos', jeito: 'fragil', dica: 'Frágil: uma batida estraga o dobro.' },
];
export const empresa = (id) => EMPRESAS.find((e) => e.id === id);

// ---------- Dados guardados ----------
const inteiro = (v) => Math.max(0, Math.floor(Number(v)) || 0);
export function normalizarDados(d) {
  const x = d && typeof d === 'object' ? d : {};
  const id = (lista, v, padrao) => (lista.some((o) => o.id === v) ? v : padrao);
  return { porto: id(M.PORTOS, x.porto, 'azul'), viagens: inteiro(x.viagens), estrelas: inteiro(x.estrelas), caixas: inteiro(x.caixas), hora: x.hora === 'sortear' ? 'sortear' : id(M.HORAS, x.hora, 'manha'), tempo: x.tempo === 'sortear' ? 'sortear' : id(M.TEMPOS, x.tempo, 'sol'), camera: typeof x.camera === 'string' ? x.camera : 'perto' };
}
export function mesclarDados(a, b) {
  const x = normalizarDados(a); const y = normalizarDados(b);
  return { ...x, viagens: Math.max(x.viagens, y.viagens), estrelas: Math.max(x.estrelas, y.estrelas), caixas: Math.max(x.caixas, y.caixas) };
}

// Três ofertas por vez; mudam a cada viagem e são sempre as mesmas para a mesma viagem.
export function ofertas(portoId, viagens) {
  const r = M.semente(viagens * 97 + (portoId === 'azul' ? 5 : 61)); const es = [...EMPRESAS]; const destino = M.PORTOS.find((p) => p.id !== portoId).id;
  es.splice(Math.floor(r() * 4), 1);
  return es.map((e, k) => {
    const caixas = 8 + Math.floor(r() * 9) + k * 0; const extra = { gelada: 10, pesada: 8, fragil: 12 }[e.jeito];
    return { empresa: e.id, de: portoId, para: destino, caixas: Math.min(NAVIO.lugares, caixas), paga: 14 + caixas + extra, prazo: e.jeito === 'gelada' ? 420 : 0 };
  });
}
export const pesoDaCarga = (contrato, abordo) => (contrato ? (abordo / NAVIO.lugares) * (empresa(contrato.empresa).jeito === 'pesada' ? 1.8 : 1) : 0);

// Quanto a carga rende: batidas estragam, atraso desconta. Nunca menos que um terço do combinado.
export function pagamento(contrato, { batidas = 0, tempo = 0 } = {}) {
  const j = empresa(contrato.empresa).jeito;
  const firme = Math.max(0.3, 1 - batidas * (j === 'fragil' ? 0.2 : 0.1)); const atrasou = contrato.prazo > 0 && tempo > contrato.prazo;
  const moedas = Math.max(Math.ceil(contrato.paga / 3), Math.round(contrato.paga * firme * (atrasou ? 0.7 : 1)));
  return { moedas, firme, atrasou, estrelas: 1 + (batidas === 0 ? 1 : 0) + (!atrasou && batidas <= 1 ? 1 : 0) };
}

// ---------- Lugares da carga ----------
// 4 fileiras ao longo do navio × 3 de lado × 2 andares; carrega de baixo para cima e do meio para fora.
export const CAIXA = { comp: 8, larg: 3.2, alto: 3.3 };
export const LUGARES = [];
for (let andar = 0; andar < 2; andar++) for (const b of [1, 2, 0, 3]) for (const c of [0, -1, 1]) LUGARES.push({ x: c * (CAIXA.larg + 0.25), y: 4.75 + andar * CAIXA.alto + CAIXA.alto / 2, z: -20.5 + b * (CAIXA.comp + 0.7) });

// O ciclo do guindaste para a caixa k: t vai de 0 a 1. Fora do navio a caixa fica em f = -13 (caminhão).
// Devolve a posição da ponta no sistema do porto (f, a, y) e se leva caixa. Descarregar é o mesmo caminho ao contrário.
export const SEGUNDOS_POR_CAIXA = 5;
export function guindaste(k, t, descarga = false, total = LUGARES.length) {
  const q = limitar(t, 0, 1); const lug = LUGARES[Math.min(LUGARES.length - 1, k)]; const ant = LUGARES[Math.max(0, k - (descarga ? -1 : 1))] && LUGARES[Math.min(total - 1, Math.max(0, k + (descarga ? 1 : -1)))];
  const mole = (a, b, v) => { const w = limitar((v - a) / (b - a), 0, 1); return w * w * (3 - 2 * w); };
  const alto = 24; const chao = { f: -13, y: 6.3, a: lug.z }; const nav = { f: NAVIO.boca / 2 + 2.2 + lug.x, y: lug.y + CAIXA.alto / 2, a: lug.z };
  const de = descarga ? nav : chao; const para = descarga ? chao : nav;
  // 0–.18 desce até a caixa; .18–.36 sobe com ela; .36–.62 anda; .62–.82 desce; .82–1 sobe e volta
  const y = q < 0.18 ? alto + (de.y - alto) * mole(0, 0.18, q) : q < 0.36 ? de.y + (alto - de.y) * mole(0.18, 0.36, q) : q < 0.62 ? alto : q < 0.82 ? alto + (para.y - alto) * mole(0.62, 0.82, q) : para.y + (alto - para.y) * mole(0.82, 1, q);
  const volta = descarga ? NAVIO.boca / 2 + 2.2 + LUGARES[Math.max(0, k - 1)].x : chao.f; // já volta para cima da próxima caixa
  const f = q < 0.36 ? de.f : q < 0.62 ? de.f + (para.f - de.f) * mole(0.36, 0.62, q) : q < 0.84 ? para.f : para.f + (volta - para.f) * mole(0.86, 1, q);
  const a = (ant?.z ?? lug.z) + (lug.z - (ant?.z ?? lug.z)) * mole(0, 0.1, q);
  return { f, y, a, leva: q >= 0.18 && q < 0.82, pousou: q >= 0.82 };
}

// ---------- O navio no mar ----------
export function novoNavio(portoId) {
  const v = M.vaga(M.porto(portoId), NAVIO.boca);
  return { x: v.x, z: v.z, rumo: v.rumo, vel: 0, giro: 0, y: 0, arfa: 0, joga: 0, incl: 0, batidas: 0, descanso: 0, peso: 0 };
}
const PONTOS = [[-29, 0], [-18, 5], [-18, -5], [0, 6.5], [0, -6.5], [20, 6.5], [20, -6.5], [30, 0]]; // proa em -z
// quantos metros o casco entrou em algo duro (praia rasa, cais ou quebra-mar)
export function invasao(x, z, rumo) {
  const s = Math.sin(rumo); const c = Math.cos(rumo); let pior = 0;
  for (const [l, b] of PONTOS) { const px = x - s * l + c * b; const pz = z + c * l + s * b; pior = Math.max(pior, M.altura(px, pz) + NAVIO.calado, M.dentroDoMuro(px, pz)); }
  return pior;
}
// comando: { maquina: -1..1, leme: -1..1 }. Devolve os acontecimentos (batida).
export function passo(n, comando, dt, ondaForca = 1, t = 0) {
  const ev = []; const maq = limitar(comando.maquina, -1, 1); const leme = limitar(comando.leme, -1, 1);
  const lento = 1 / (1 + 0.3 * n.peso); const alvo = (maq >= 0 ? maq : maq * 0.4) * NAVIO.vmax * lento;
  const inercia = (Math.abs(alvo) > Math.abs(n.vel) && alvo * n.vel >= 0 ? 8 : 6) * (1 + 0.5 * n.peso);
  n.vel += ((alvo - n.vel) * dt) / inercia;
  // o leme precisa de água passando; bem devagar, o hélice lateral da proa ajuda um pouco
  const forca = 0.3 + 0.7 * Math.min(1, Math.abs(n.vel) / 6); const re = n.vel < -0.4 ? -1 : 1;
  n.giro += (((leme * 0.15 * forca * re) / (1 + 0.25 * n.peso) - n.giro) * dt) / 1.8;
  const nr = n.rumo + n.giro * dt; const nx = n.x + Math.sin(nr) * n.vel * dt; const nz = n.z - Math.cos(nr) * n.vel * dt;
  const antes = invasao(n.x, n.z, n.rumo); const depois = invasao(nx, nz, nr);
  n.descanso = Math.max(0, n.descanso - dt);
  if (depois > 0 && depois > antes - 1e-6) {
    if (n.descanso === 0 && Math.abs(n.vel) > 0.8) { n.batidas++; n.descanso = 5; ev.push({ tipo: 'batida', forte: Math.abs(n.vel) > 5 }); }
    n.vel *= -0.35; n.giro *= -0.3;
    // o rebocador empurra devagar para o lado livre
    let melhor = null;
    for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; const x = n.x + Math.cos(a) * 1.2; const z = n.z + Math.sin(a) * 1.2; const q = invasao(x, z, n.rumo); if (!melhor || q < melhor.q) melhor = { q, x, z }; }
    if (melhor.q < antes || antes > 0) { n.x = melhor.x; n.z = melhor.z; }
  } else { n.x = nx; n.z = nz; n.rumo = Math.atan2(Math.sin(nr), Math.cos(nr)); }
  balancar(n, dt, ondaForca, t);
  return ev;
}
// sobe, desce e inclina com a onda que passa embaixo
export function balancar(n, dt, forca, t) {
  const s = Math.sin(n.rumo); const c = Math.cos(n.rumo); const k = M.abrigo(n.x, n.z) * forca;
  const em = (l, b) => M.alturaDaOnda(n.x - s * l + c * b, n.z + c * l + s * b, t, k);
  const pr = em(-22, 0); const po = em(22, 0); const bb = em(0, -7); const be = em(0, 7); const m = Math.min(1, dt * 1.6);
  n.y += ((pr + po + bb + be) / 4 * 0.8 - n.y) * m;
  n.arfa += (Math.atan2(pr - po, 44) * 0.85 - n.arfa) * m;
  n.joga += (Math.atan2(be - bb, 14) * 0.45 + n.giro * n.vel * 0.05 - n.joga) * m;
}
export const nos = (n) => Math.abs(n.vel) * NOS;
export const graus = (n) => ((n.rumo * 180) / Math.PI + 360) % 360;
// Distância e direção (relativa à proa, em graus: negativo = esquerda) até a entrada do porto.
export function ateOPorto(n, id) {
  const p = M.porto(id); const v = M.vaga(p, NAVIO.boca); const perto = Math.hypot(v.x - n.x, v.z - n.z); const alvo = perto > 420 ? M.doPorto(p, 230, -60) : M.doPorto(p, 22, 0);
  const dir = Math.atan2(alvo.x - n.x, -(alvo.z - n.z)); const d = dir - n.rumo;
  return { dist: perto, dir: (dir * 180) / Math.PI, lado: (Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI };
}
// Pode atracar: perto do cais e devagar. O resto da manobra é do prático (automático).
export function podeAtracar(n, id) {
  const q = M.noPorto(M.porto(id), n.x, n.z); const perto = q.f > 0 && q.f < 110 && Math.abs(q.a) < 150;
  return { perto, devagar: Math.abs(n.vel) < 4.5, ok: perto && Math.abs(n.vel) < 4.5 };
}
// Manobra suave de um lugar a outro (atracar e desatracar); t de 0 a 1.
export function manobra(n, de, para, t) {
  const w = t * t * (3 - 2 * t); const d = Math.atan2(Math.sin(para.rumo - de.rumo), Math.cos(para.rumo - de.rumo));
  n.x = de.x + (para.x - de.x) * w; n.z = de.z + (para.z - de.z) * w; n.rumo = de.rumo + d * w; n.vel = 0; n.giro = 0;
}
export const saida = (p) => ({ ...M.doPorto(p, 62, -10), rumo: p.s > 0 ? 0.35 : Math.PI + 0.35 });
