// Regras do Rota dos Portos: como o navio anda, os contratos das empresas, a carga e o pagamento.
import * as M from './navio-mundo.js';

const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
export const NOS = 1.35; // nós mostrados na tela por metro por segundo
// Os navios da frota. fila × lado × 2 andares dá os lugares; giro e arranque dizem como ele responde.
export const NAVIOS = [
  { id: 'marola', nome: 'Marola', tipo: 'Barco ligeiro', icone: '🚤', preco: 150, texto: 'Pequeno e rápido: vira e freia num instante. Bom para carga com prazo.', comprimento: 44, boca: 11, calado: 2.6, vmax: 17, giro: 1.45, arranque: 0.65, fila: 2, lado: 2, lugares: 8, cores: { casco: '#1f6b57', fundo: '#8e2a22', chamine: '#f0e6d2', faixa: '#1f6b57' } },
  { id: 'gaivota', nome: 'Gaivota', tipo: 'Navio das ilhas', icone: '🚢', preco: 0, texto: 'O navio com que todo capitão começa. Faz de tudo um pouco.', comprimento: 62, boca: 14, calado: 3.6, vmax: 13, giro: 1, arranque: 1, fila: 4, lado: 3, lugares: 24, cores: { casco: '#1d3350', fundo: '#8e2a22', chamine: '#e8a31f', faixa: '#1d3350' } },
  { id: 'baleia', nome: 'Baleia', tipo: 'Cargueiro', icone: '🛳️', preco: 400, texto: 'Grandão: leva até 40 caixas e ganha muito mais. Demora para virar e parar.', comprimento: 78, boca: 17, calado: 4.6, vmax: 12.5, giro: 0.78, arranque: 1.35, fila: 5, lado: 4, lugares: 40, cores: { casco: '#3a4149', fundo: '#7a2430', chamine: '#2f77c9', faixa: '#fbf9f3' } },
];
// O barco da Temporada do Caranguejo: é da cooperativa da Baía do Farol, então não se compra nem conta na frota.
export const PESQUEIRO = { id: 'pesqueiro', nome: 'Estrela do Norte', tipo: 'Barco de pesca', icone: '🦀', preco: 0, comprimento: 40, boca: 10.5, calado: 3, vmax: 15, giro: 1.5, arranque: 0.6, fila: 1, lado: 1, lugares: 1, cores: { casco: '#b5342a', fundo: '#26333f', chamine: '#fbf9f3', faixa: '#1c4f7c' } };
export const navioDe = (id) => (id === PESQUEIRO.id ? PESQUEIRO : NAVIOS.find((q) => q.id === id) ?? NAVIOS[1]);
export let NAVIO = NAVIOS[1]; // o navio em uso: todos os módulos veem a troca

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
  const so = (lista, v) => lista.map((o) => o.id).filter((o) => Array.isArray(v) && v.includes(o)); const navios = so(NAVIOS, [...(Array.isArray(x.navios) ? x.navios : []), 'gaivota']);
  return { porto: id(M.PORTOS, x.porto, 'azul'), viagens: inteiro(x.viagens), estrelas: inteiro(x.estrelas), caixas: inteiro(x.caixas), hora: x.hora === 'sortear' ? 'sortear' : id(M.HORAS, x.hora, 'manha'), tempo: x.tempo === 'sortear' ? 'sortear' : id(M.TEMPOS, x.tempo, 'sol'), camera: typeof x.camera === 'string' ? x.camera : 'perto',
    navio: navios.includes(x.navio) ? x.navio : 'gaivota', navios, feitas: so(CONQUISTAS, x.feitas), portos: so(M.PORTOS, x.portos), perfeitas: inteiro(x.perfeitas), noite: inteiro(x.noite), pesca: Object.fromEntries(['temporadas', 'caranguejos', 'estrelas', 'recorde', 'metas'].map((k) => [k, inteiro(x.pesca?.[k])])) };
}
export function mesclarDados(a, b) {
  const x = normalizarDados(a); const y = normalizarDados(b);
  return { ...x, viagens: Math.max(x.viagens, y.viagens), estrelas: Math.max(x.estrelas, y.estrelas), caixas: Math.max(x.caixas, y.caixas), perfeitas: Math.max(x.perfeitas, y.perfeitas), noite: Math.max(x.noite, y.noite), pesca: Object.fromEntries(Object.keys(x.pesca).map((k) => [k, Math.max(x.pesca[k], y.pesca[k])])), ...Object.fromEntries(['navios', 'feitas', 'portos'].map((k) => [k, [...new Set([...x[k], ...y[k]])]])) };
}

// Três ofertas por vez; mudam a cada viagem e são sempre as mesmas para a mesma viagem.
export function ofertas(portoId, viagens) {
  const eu = M.porto(portoId); const r = M.semente(viagens * 97 + 5 + M.PORTOS.indexOf(eu) * 56); const es = [...EMPRESAS]; es.splice(Math.floor(r() * es.length), 1);
  // três destinos diferentes, e um deles é sempre um dos dois portos mais perto
  const longe = (p) => Math.hypot(p.x - eu.x, p.z - eu.z); const outros = M.PORTOS.filter((p) => p !== eu).sort((a, b) => longe(a) - longe(b)); const dest = [outros.splice(viagens === 0 ? 0 : Math.floor(r() * 2), 1)[0]]; while (dest.length < 3) dest.push(outros.splice(Math.floor(r() * outros.length), 1)[0]);
  return es.map((e, k) => {
    const caixas = Math.round((8 + Math.floor(r() * 9)) * (NAVIO.lugares === 24 ? 1 : NAVIO.lugares / 16)); const extra = { gelada: 10, pesada: 8, fragil: 12 }[e.jeito]; const km = (longe(dest[k]) * 1.12) / 1000;
    return { empresa: e.id, de: portoId, para: dest[k].id, km, caixas: Math.min(NAVIO.lugares, caixas), paga: Math.round(6 + caixas + extra + km * 4), prazo: e.jeito === 'gelada' ? Math.round((180 + km * 115) / 30) * 30 : 0 };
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
// fileiras ao longo do navio × lado × 2 andares; carrega de baixo para cima e do meio para fora.
export const CAIXA = { comp: 8, larg: 3.2, alto: 3.3 };
const doMeio = (q) => Array.from({ length: q }, (_, k) => k).sort((a, b) => Math.abs(a - (q - 1) / 2) - Math.abs(b - (q - 1) / 2) || a - b);
export const filaZ = (nv, b) => nv.comprimento / 2 - 16.7 - (nv.fila - b) * (CAIXA.comp + 0.7); // o meio de cada fileira, a contar da ponte
export function lugaresDe(nv) { const l = []; for (let andar = 0; andar < 2; andar++) for (const b of doMeio(nv.fila)) for (const c of doMeio(nv.lado)) l.push({ x: (c - (nv.lado - 1) / 2) * (CAIXA.larg + 0.25), y: 4.75 + andar * CAIXA.alto + CAIXA.alto / 2, z: filaZ(nv, b) }); return l; }
export let LUGARES = lugaresDe(NAVIO);
const pontosDe = (nv) => { const l = nv.comprimento / 2; const b = nv.boca / 2 - 0.5; return [[-l + 2, 0], [-l * 0.58, b * 0.77], [-l * 0.58, -b * 0.77], [0, b], [0, -b], [l * 0.65, b], [l * 0.65, -b], [l - 1, 0]]; }; // proa em -z
let PONTOS = pontosDe(NAVIO);
export function usarNavio(id) { NAVIO = navioDe(id); LUGARES = lugaresDe(NAVIO); PONTOS = pontosDe(NAVIO); return NAVIO; }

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

// ---------- O guindaste na mão do capitão ----------
// Cinco caixas por vez: o guindaste já traz a caixa no ar e a pessoa leva o carrinho até o alvo e solta.
export const NA_MAO = 5; export const GANCHO = { min: -16, max: 24, alto: 21 };
const ALVO_CAIS = -13;
export function novoGancho(k, descarga = false) { const l = LUGARES[k]; const nav = NAVIO.boca / 2 + 2.2 + l.x; return { k, descarga, f: descarga ? nav : ALVO_CAIS, v: 0, a: l.z, alvo: descarga ? ALVO_CAIS : nav, base: descarga ? 6.3 : l.y + CAIXA.alto / 2, de: descarga ? l.y + CAIXA.alto / 2 : 6.3, y: 0, fase: 'pega', t: 0, nota: null, erro: 0 }; }
// lado: -1, 0 ou 1 (o botão apertado). Devolve 'pegou', 'nota' ou 'pousou' quando acontece.
export function moverGancho(g, lado, dt) {
  g.t += dt; const mole = (w) => { const q = limitar(w, 0, 1); return q * q * (3 - 2 * q); };
  if (g.fase === 'pega') { const q = g.t / 1.5; const era = g.pegou; g.pegou = q > 0.4; g.y = q < 0.4 ? GANCHO.alto + (g.de - GANCHO.alto) * mole(q / 0.4) : g.de + (GANCHO.alto - g.de) * mole((q - 0.4) / 0.6); if (q >= 1) { g.fase = 'leva'; g.t = 0; } return g.pegou && !era ? 'pegou' : null; }
  if (g.fase === 'leva') { g.y = GANCHO.alto; g.v += (lado * 9 - g.v) * Math.min(1, dt * (lado ? 3.2 : 4.5)); g.f = limitar(g.f + g.v * dt, GANCHO.min, GANCHO.max); if (g.f === GANCHO.min || g.f === GANCHO.max) g.v = 0; return null; }
  if (g.fase === 'desce') { const q = g.t / 1.1; g.f = g.solto + (g.alvo - g.solto) * mole((q - 0.35) / 0.5); g.y = GANCHO.alto + (g.base - GANCHO.alto) * mole(q); if (q >= 1) { g.fase = 'fim'; g.t = 0; return 'pousou'; } return null; }
  g.y = g.base + (GANCHO.alto - g.base) * mole(g.t / 0.7); return null;
}
export const NOTAS = [{ id: 'perfeito', ate: 0.6, moedas: 2 }, { id: 'bom', ate: 1.7, moedas: 1 }, { id: 'quase', ate: Infinity, moedas: 0 }];
export function soltarGancho(g) { if (g.fase !== 'leva') return null; g.erro = Math.abs(g.f + g.v * 0.12 - g.alvo); g.solto = g.f; g.nota = NOTAS.find((q) => g.erro <= q.ate); g.fase = 'desce'; g.t = 0; return g.nota; }

// ---------- Missões e conquistas ----------
// v: a viagem que acabou (contrato, km, estrelas, batidas, hora, clima, navio, perfeitos no guindaste); d: os dados já somados.
const semBater = (v) => v.batidas === 0;
export const CONQUISTAS = [
  { id: 'primeira', tipo: 'missao', icone: '⚓', nome: 'Primeira viagem', texto: 'Entregue a primeira carga.', moedas: 10, ok: () => true },
  { id: 'cristal', tipo: 'missao', icone: '🧸', nome: 'Mãos de algodão', texto: 'Entregue carga frágil sem nenhuma batida.', moedas: 15, ok: (v) => empresa(v.empresa).jeito === 'fragil' && semBater(v) },
  { id: 'gelo', tipo: 'missao', icone: '🍍', nome: 'Chegou geladinho', texto: 'Entregue carga gelada com 1 minuto de sobra.', moedas: 15, ok: (v) => v.prazo > 0 && v.tempo < v.prazo - 60 },
  { id: 'lua', tipo: 'missao', icone: '🌙', nome: 'Capitão da noite', texto: 'Faça uma viagem à noite sem bater.', moedas: 15, ok: (v) => v.hora === 'noite' && semBater(v) },
  { id: 'trovao', tipo: 'missao', icone: '⛈️', nome: 'Amigo do trovão', texto: 'Atravesse uma tempestade sem bater.', moedas: 25, ok: (v) => v.clima === 'tempestade' && semBater(v) },
  { id: 'fogo', tipo: 'missao', icone: '🌋', nome: 'Rumo ao Vulcão', texto: 'Leve uma carga ao Porto do Vulcão.', moedas: 15, ok: (v) => v.para === 'vulcao' },
  { id: 'travessia', tipo: 'missao', icone: '🧭', nome: 'Grande travessia', texto: 'Faça uma viagem de mais de 5 quilômetros.', moedas: 20, ok: (v) => v.km > 5 },
  { id: 'mira', tipo: 'missao', icone: '🏗️', nome: 'Olho de guindaste', texto: 'Acerte 5 caixas perfeitas na mesma viagem, com o guindaste na mão.', moedas: 20, ok: (v) => v.perfeitos >= 5 },
  { id: 'foguete', tipo: 'missao', icone: '🚤', nome: 'Entrega relâmpago', texto: 'Entregue carga com prazo usando o barco Marola.', moedas: 15, ok: (v) => v.navio === 'marola' && v.prazo > 0 && v.tempo < v.prazo },
  { id: 'cheio', tipo: 'missao', icone: '🛳️', nome: 'Navio lotado', texto: 'Leve 30 caixas ou mais de uma vez no Baleia.', moedas: 25, ok: (v) => v.caixas >= 30 },
  { id: 'mapa', tipo: 'conquista', icone: '🗺️', nome: 'Volta ao arquipélago', texto: 'Entregue carga nos seis portos.', moedas: 40, de: (d) => [d.portos.length, M.PORTOS.length] },
  { id: 'dez', tipo: 'conquista', icone: '🎖️', nome: 'Capitão de verdade', texto: 'Faça 10 viagens.', moedas: 25, de: (d) => [d.viagens, 10] },
  { id: 'trinta', tipo: 'conquista', icone: '🏅', nome: 'Lobo do mar', texto: 'Faça 30 viagens.', moedas: 60, de: (d) => [d.viagens, 30] },
  { id: 'estrelas', tipo: 'conquista', icone: '⭐', nome: 'Céu de estrelas', texto: 'Junte 45 estrelas.', moedas: 40, de: (d) => [d.estrelas, 45] },
  { id: 'montanha', tipo: 'conquista', icone: '📦', nome: 'Montanha de caixas', texto: 'Entregue 300 caixas.', moedas: 40, de: (d) => [d.caixas, 300] },
  { id: 'mestre', tipo: 'conquista', icone: '🎯', nome: 'Mestre do guindaste', texto: 'Acerte 40 caixas perfeitas.', moedas: 40, de: (d) => [d.perfeitas, 40] },
  { id: 'frota', tipo: 'conquista', icone: '🚢', nome: 'Dono da frota', texto: 'Tenha os três navios.', moedas: 30, de: (d) => [d.navios.length, NAVIOS.length] },
];
// Marca o que foi cumprido agora e devolve a lista (as moedas são somadas por quem chama).
export function conferirConquistas(d, v = null) { const novas = CONQUISTAS.filter((c) => !d.feitas.includes(c.id) && (c.de ? c.de(d)[0] >= c.de(d)[1] : v && c.ok(v))); for (const c of novas) d.feitas.push(c.id); return novas; }

// ---------- O navio no mar ----------
export function novoNavio(portoId) {
  const v = M.vaga(M.porto(portoId), NAVIO.boca);
  return { x: v.x, z: v.z, rumo: v.rumo, vel: 0, giro: 0, y: 0, arfa: 0, joga: 0, incl: 0, batidas: 0, descanso: 0, peso: 0 };
}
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
  const inercia = (Math.abs(alvo) > Math.abs(n.vel) && alvo * n.vel >= 0 ? 8 : 6) * (1 + 0.5 * n.peso) * NAVIO.arranque;
  n.vel += ((alvo - n.vel) * dt) / inercia;
  // o leme precisa de água passando; bem devagar, o hélice lateral da proa ajuda um pouco
  const forca = 0.3 + 0.7 * Math.min(1, Math.abs(n.vel) / 6); const re = n.vel < -0.4 ? -1 : 1;
  n.giro += (((leme * 0.15 * NAVIO.giro * forca * re) / (1 + 0.25 * n.peso) - n.giro) * dt) / 1.8;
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
  const L = NAVIO.comprimento * 0.355; const B = NAVIO.boca / 2; const pr = em(-L, 0); const po = em(L, 0); const bb = em(0, -B); const be = em(0, B); const m = Math.min(1, dt * 1.6);
  n.y += ((pr + po + bb + be) / 4 * 0.8 - n.y) * m;
  n.arfa += (Math.atan2(pr - po, 2 * L) * 0.85 - n.arfa) * m;
  n.joga += (Math.atan2(be - bb, 2 * B) * 0.45 + n.giro * n.vel * 0.05 - n.joga) * m;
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

// ---------- A rota ----------
// O mar vira uma grade: cada quadrado diz se o navio passa ali com folga. O caminho mais curto entre os
// portos sai dela (A*) e depois é esticado, para ficar só com as curvas que importam.
const PASSO = 80; let grade = null;
export function prepararRotas() {
  if (grade) return grade; const { x0, x1, z0, z1 } = M.MAPA; const nx = Math.ceil((x1 - x0) / PASSO); const nz = Math.ceil((z1 - z0) / PASSO); const livre = new Uint8Array(nx * nz);
  const ruim = (x, z) => M.altura(x, z) > -10 || M.dentroDoMuro(x, z) > 0;
  for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const x = x0 + i * PASSO; const z = z0 + j * PASSO; let ok = !ruim(x, z); for (let k = 0; ok && k < 12; k++) { const a = (k * Math.PI) / 6; const r = k % 2 ? 115 : 60; ok = !ruim(x + Math.cos(a) * r, z + Math.sin(a) * r); } livre[j * nx + i] = ok ? 1 : 0; }
  grade = { nx, nz, livre }; return grade;
}
const casa = (x, z) => { const g = prepararRotas(); return [limitar(Math.round((x - M.MAPA.x0) / PASSO), 0, g.nx - 1), limitar(Math.round((z - M.MAPA.z0) / PASSO), 0, g.nz - 1)]; };
export function caminhoLivre(a, b) {
  const g = prepararRotas(); const d = Math.hypot(b.x - a.x, b.z - a.z); const n = Math.ceil(d / 30);
  for (let k = 0; k <= n; k++) { const [i, j] = casa(a.x + ((b.x - a.x) * k) / Math.max(1, n), a.z + ((b.z - a.z) * k) / Math.max(1, n)); if (!g.livre[j * g.nx + i]) return false; } return true;
}
const entrada = (p) => M.doPorto(p, 460, -50);
export function tracarRota(de, id) {
  const g = prepararRotas(); const fim = entrada(M.porto(id)); const pts = []; let ini = { x: de.x, z: de.z };
  // saindo de um porto: primeiro passa entre as boias
  for (const p of M.PORTOS) { const q = M.noPorto(p, de.x, de.z); if (q.f > -20 && q.f < 400 && Math.abs(q.a) < 420) { if (p.id === id) { if (Math.abs(q.a) < 260) return []; continue; } ini = entrada(p); pts.push(ini); } }
  const perto = (x, z) => { const [ci, cj] = casa(x, z); for (let r = 0; r < 14; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const a = ci + i; const b = cj + j; if (a >= 0 && b >= 0 && a < g.nx && b < g.nz && g.livre[b * g.nx + a]) return b * g.nx + a; } return -1; };
  const s = perto(ini.x, ini.z); const f = perto(fim.x, fim.z); if (s < 0 || f < 0) return [...pts, fim];
  const T = g.nx * g.nz; const custo = new Float32Array(T).fill(Infinity); const pai = new Int32Array(T).fill(-1); const fx = f % g.nx; const fz = Math.floor(f / g.nx); const reta = (c) => Math.hypot((c % g.nx) - fx, Math.floor(c / g.nx) - fz);
  // fila em baldes de um passo: simples e rápida
  const baldes = []; const por = (c) => { const k = Math.floor(custo[c] + reta(c)); (baldes[k] ??= []).push(c); }; custo[s] = 0; por(s); let achou = false;
  for (let k = 0; k < baldes.length && !achou; k++) while (baldes[k]?.length) { const c = baldes[k].pop(); if (c === f) { achou = true; break; } const i = c % g.nx; const j = Math.floor(c / g.nx); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const o = (j + b) * g.nx + i + a; if (i + a < 0 || i + a >= g.nx || o < 0 || o >= T || !g.livre[o]) continue; const nv = custo[c] + (a && b ? 1.4142 : 1); if (nv < custo[o] - 1e-4) { custo[o] = nv; pai[o] = c; por(o); if (Math.floor(nv + reta(o)) < k) baldes[k].push(o); } } }
  if (!achou) return [...pts, fim]; const lista = []; for (let c = f; c >= 0; c = pai[c]) lista.unshift({ x: M.MAPA.x0 + (c % g.nx) * PASSO, z: M.MAPA.z0 + Math.floor(c / g.nx) * PASSO });
  let k = 0; while (k < lista.length - 1) { let m = lista.length - 1; while (m > k + 1 && !caminhoLivre(lista[k], lista[m])) m--; if (m < lista.length - 1) pts.push(lista[m]); k = m; }
  return [...pts, fim];
}
// O que a seta mostra: a próxima curva da rota e quanto falta. Se o navio sair do caminho, traça outra.
export function guiar(n, id, dt = 0) {
  let R = n.rota; if (!R || R.id !== id) R = n.rota = { id, pts: tracarRota(n, id), ver: 0 };
  R.ver -= dt; const P = R.pts; const longe = (p) => Math.hypot(p.x - n.x, p.z - n.z); if (P.length && longe(P[0]) < 150) P.shift(); else if (P.length > 1 && R.ver <= 0) { R.ver = 1; if (caminhoLivre(n, P[1])) P.shift(); }
  const f = ateOPorto(n, id); const eixo = Math.abs(M.noPorto(M.porto(id), n.x, n.z).a); if (P.length === 1 && f.dist < longe(P[0]) && eixo < 230) P.shift(); else if (!P.length && eixo > 300) R.pts = [entrada(M.porto(id))];
  if (P.length > 0 && R.refaz === undefined) R.refaz = 6; if (P.length && (R.refaz -= dt) <= 0) { R.refaz = 6; const [i, j] = casa(n.x, n.z); if (grade.livre[j * grade.nx + i] && !caminhoLivre(n, P[0])) R.pts = tracarRota(n, id); }
  const q = R.pts; if (!q.length) return { ...f, pts: q }; let dist = longe(q[0]); for (let k = 1; k < q.length; k++) dist += Math.hypot(q[k].x - q[k - 1].x, q[k].z - q[k - 1].z);
  const dir = Math.atan2(q[0].x - n.x, -(q[0].z - n.z)); const d = dir - n.rumo; return { dist: dist + 460, dir: (dir * 180) / Math.PI, lado: (Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI, pts: q };
}

// ---------- O que se fala no rádio e na ponte ----------
// Ficam todas aqui porque as gravações (scripts/voz) são feitas a partir desta lista.
const casa_ = (id) => `Rádio ${M.porto(id).nome}`;
export const FALAS = {
  contratos: (id) => `Capitão, aqui é a ${casa_(id)}. Temos três contratos. Qual carga você vai levar?`,
  bemVindo: (id) => `Bem-vindo a ${M.porto(id).nome}! O guindaste vai levar a carga para o galpão.`,
  fechado: (caixas, emp) => `Capitão, contrato fechado! O guindaste vai carregar ${caixas} caixas de ${empresa(emp).carga}.`,
  pronto: (id) => `Capitão, tudo a bordo! Pode zarpar para ${M.porto(id).nome}. Boa viagem!`,
  chegando: (id) => `Capitão, aqui é ${M.porto(id).nome}. Diminua a máquina, passe entre as boias e venha até o cais.`,
  seuNavio: (id, ondas) => `O navio é seu, capitão! Empurre a máquina para cima e siga a seta até ${M.porto(id).nome}.${ondas ? ' Cuidado com as ondas grandes!' : ''}`,
  entregue: (moedas, perfeita) => (perfeita ? `Entrega perfeita! Você ganhou ${moedas} moedas. Parabéns, capitão!` : `Entrega feita! Você ganhou ${moedas} moedas.`),
  rebocador: 'Aqui é o prático. O rebocador está afastando o navio do cais.',
  encostar: 'Pode deixar comigo, capitão. Vou encostar o navio no cais.',
  encostou: 'Capitão, nós encostamos! Dê ré e vire o leme para sair.',
  raso: 'Atenção, água rasa ou muro à frente! Vire o leme ou diminua a máquina.',
  boa: 'Velocidade boa! Toque em atracar.',
  devagar: 'Capitão, mais devagar para atracar.',
  naMao: 'Agora é com você, capitão! Leve a caixa até o alvo verde e toque em soltar.',
  perfeito: 'Perfeito!', bom: 'Muito bom!', quase: 'Quase! Eu ajeito para você.',
  resto: 'Obrigado, capitão! Pode deixar que eu termino o resto.',
  missao: 'Missão cumprida, capitão! Parabéns!',
};
