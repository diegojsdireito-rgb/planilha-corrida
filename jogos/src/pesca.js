// Temporada do Caranguejo, a pesca do Rota dos Portos: o mar gelado ao norte da Baía do Farol, a
// profundidade e o fundo que o sonar mostra, onde os caranguejos estão, os covos, a separação e o
// pagamento. Tudo sem 3D, para poder testar.
import { semente } from './navio-mundo.js';

const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
export const PORTO = 'farol';
export const AREA = { x0: 400, x1: 3600, z0: -7300, z1: -4250 }; // onde se pesca
export const CARTA = { x0: 200, x1: 3800, z0: -7450, z1: -2650 }; // o pedaço de mar que o mapa da pesca mostra
export const noFrio = (z) => limitar((-3500 - z) / 700, 0, 1); // 0 no mar das ilhas, 1 no mar gelado
export const SEG_POR_HORA = 26; // segundos de navegação que valem uma hora no relógio do jogo
export const COVOS = 12; export const LOTACAO = 16; export const ALCANCE = 60;

export const FUNDOS = { areia: { nome: 'Areia', cor: '#d9bb7a' }, lama: { nome: 'Lama', cor: '#8a6f5a' }, pedra: { nome: 'Pedra', cor: '#8d97a3' } };
export const ISCAS = [{ id: 'arenque', nome: 'Arenque', icone: '🐟' }, { id: 'bacalhau', nome: 'Bacalhau', icone: '🐠' }];
export const ESPECIES = [
  { id: 'real', nome: 'Caranguejo-real', plural: 'caranguejos-reais', cor: '#c23a2c', claro: '#e8705a', fundo: 'areia', de: 50, ate: 115, isca: 'arenque', paga: 0, texto: 'Grandão e cheio de espinhos. Vive na areia, mais no raso.' },
  { id: 'bairdi', nome: 'Bairdi', plural: 'bairdis', cor: '#b9722f', claro: '#e0a563', fundo: 'lama', de: 100, ate: 185, isca: 'bacalhau', paga: 12, texto: 'Casco largo e liso. Gosta de lama, na meia profundidade.' },
  { id: 'neve', nome: 'Caranguejo-das-neves', plural: 'caranguejos-das-neves', cor: '#cf9a72', claro: '#f0cdae', fundo: 'lama', de: 175, ate: 290, isca: 'arenque', paga: 24, texto: 'Pernas compridas e finas. Fica na lama, lá no fundo.' },
];
export const especie = (id) => ESPECIES.find((e) => e.id === id);

// ---------- O fundo do mar ----------
// A carta é sempre a mesma: raso perto das ilhas e cada vez mais fundo para o norte, com bancos e valas.
export function profundidade(x, z) {
  const t = limitar((AREA.z1 - z) / (AREA.z1 - AREA.z0), -0.3, 1.1);
  const o = Math.sin(x * 0.0031 + 1.3 * Math.sin(z * 0.0017)) * 34 + Math.sin(z * 0.0043 + x * 0.0019 + 2) * 22 + Math.sin(x * 0.0091 - z * 0.0067) * 7;
  return limitar(66 + 190 * t + o * (0.55 + 0.6 * Math.max(0, t)), 26, 330);
}
export function fundoEm(x, z) {
  const v = Math.sin(x * 0.0047 + 2.1 * Math.sin(z * 0.0029 + 1)) + 0.7 * Math.sin(z * 0.0061 - x * 0.0023 + 0.6);
  const p = profundidade(x, z); return v < -1.05 ? 'pedra' : v < 0.62 - p / 110 + 0.5 ? 'areia' : 'lama';
}
// quanto a espécie gosta do lugar: 0 a 1
export function gosta(e, x, z) {
  const p = profundidade(x, z); const meio = (e.de + e.ate) / 2; const meia = (e.ate - e.de) / 2;
  const q = limitar(1.35 - Math.abs(p - meio) / meia * 0.75, 0, 1); const f = fundoEm(x, z);
  return q * (f === e.fundo ? 1 : f === 'pedra' ? 0.12 : 0.35);
}
// Os cardumes mudam de lugar a cada temporada: cinco manchas, sempre em lugares de que a espécie gosta.
export function sortearManchas(e, s) {
  const r = semente(s * 131 + 17 + ESPECIES.indexOf(e) * 9); const l = [];
  for (let k = 0; k < 6000 && l.length < 5; k++) { const x = AREA.x0 + 250 + r() * (AREA.x1 - AREA.x0 - 500); const z = AREA.z0 + 250 + r() * (AREA.z1 - AREA.z0 - 500); if (gosta(e, x, z) > (k < 3000 ? 0.85 : 0.6) && l.every((q) => Math.hypot(q.x - x, q.z - z) > (k < 3000 ? 620 : 380))) l.push({ x, z, raio: 300 + r() * 110 }); }
  return l;
}
export const mancha = (T, x, z) => T.manchas.reduce((m, q) => Math.max(m, Math.exp(-(((x - q.x) ** 2 + (z - q.z) ** 2) / (q.raio * q.raio)))), 0);
export const quantidade = (T, x, z) => gosta(T.e, x, z) * (0.1 + 0.9 * mancha(T, x, z));
// O sonar vê que tem bicho lá embaixo (0 a 1), mas não diz qual. E às vezes se engana.
export function sonar(T, x, z, r = Math.random) {
  const outros = ESPECIES.reduce((m, e) => Math.max(m, gosta(e, x, z)), 0) * 0.22;
  return { prof: profundidade(x, z), fundo: fundoEm(x, z), sinal: limitar(quantidade(T, x, z) * 0.85 + outros * r() + (r() - 0.5) * 0.12, 0, 1) };
}

// ---------- Gelo ----------
export const GELO = (() => {
  const r = semente(77); const l = [];
  for (let k = 0; k < 250; k++) { const grande = k < 12; const z = AREA.z1 - 150 - Math.sqrt(r()) * (AREA.z1 - AREA.z0 + 500); const x = AREA.x0 - 300 + r() * (AREA.x1 - AREA.x0 + 600); l.push({ x, z, r: grande ? 20 + r() * 20 : 2.5 + r() * r() * 9, grande, giro: r() * 6.28, tom: r() }); }
  return l;
})();
// Encostar no gelo: empurra o barco de lado e freia. Devolve true se foi uma pancada.
export function baterNoGelo(n, comprimento, boca) {
  const s = Math.sin(n.rumo); const c = Math.cos(n.rumo);
  for (const g of GELO) {
    const dx = g.x - n.x; const dz = g.z - n.z; const lim = comprimento / 2 + g.r; if (dx * dx + dz * dz > lim * lim) continue;
    const frente = dx * s - dz * c; const lado = dx * c + dz * s; const f = limitar(frente, -comprimento / 2 + 2, comprimento / 2 - 2); const d = Math.hypot(frente - f, lado); const entra = g.r * 0.9 + boca * 0.42 - d; if (entra <= 0) continue;
    // escorrega para o lado mais livre; bloco grande também devolve o barco um pouco para trás
    const forte = Math.abs(n.vel) > 3; const e = lado > 0 ? -1 : 1; const l = Math.min(entra, 0.35) + entra * 0.3; n.x += c * e * l; n.z += s * e * l;
    if (g.grande && forte && Math.abs(frente) > comprimento * 0.3) { n.x -= s * Math.sign(frente) * entra * 0.6; n.z += c * Math.sign(frente) * entra * 0.6; }
    n.vel *= forte ? (g.grande ? -0.2 : 0.55) : 0.97; if (forte && !(n.descanso > 0)) { n.descanso = 4; return true; }
  }
  return false;
}

// ---------- A temporada ----------
export function ofertas(temporadas) {
  const k = Math.min(8, temporadas);
  return ESPECIES.map((e, i) => { const alvo = 24 + k * 2 + (i === 0 ? -4 : 0); return { especie: e.id, alvo, prazo: 96, paga: Math.round((50 + alvo * 1.4 + e.paga) / 5) * 5 }; });
}
export function novaTemporada(oferta, s) {
  const e = especie(oferta.especie); const manchas = sortearManchas(e, s); const r = semente(s * 7 + 3); const m = manchas[Math.floor(r() * manchas.length)]; const a = r() * 6.28;
  return { ...oferta, e, s, manchas, hora: 6, tanque: 0, certos: 0, errados: 0, puxados: 0, batidas: 0, isca: ISCAS[0].id, testes: [], covos: Array.from({ length: COVOS }, (_, id) => ({ id, agua: false })), boato: { x: m.x + Math.cos(a) * 260, z: m.z + Math.sin(a) * 260, raio: 620 }, r: semente(s * 53 + 11) };
}
export const abordo = (T) => T.covos.filter((c) => !c.agua).length;
export const naAgua = (T) => T.covos.filter((c) => c.agua);
export const falta = (T) => 6 + T.prazo - T.hora;
export const horaDoDia = (h) => { const q = ((h % 24) + 24) % 24; return q < 5 ? 'noite' : q < 9 ? 'manha' : q < 17 ? 'tarde' : q < 20 ? 'por' : 'noite'; };
export const relogio = (h) => `Dia ${Math.floor(h / 24) + 1}, ${Math.floor(h % 24)}h`;

// Pode soltar aqui? Devolve '' ou o motivo.
export function motivo(T, x, z) {
  if (!abordo(T)) return 'sem'; if (z > AREA.z1 || z < AREA.z0 - 150 || x < AREA.x0 - 150 || x > AREA.x1 + 150) return 'fora';
  return naAgua(T).some((c) => Math.hypot(c.x - x, c.z - z) < 70) ? 'colado' : '';
}
export function lancar(T, x, z) { const c = T.covos.find((q) => !q.agua); Object.assign(c, { agua: true, x, z, isca: T.isca, h0: T.hora }); return c; }
export const maisPerto = (T, n) => naAgua(T).map((c) => ({ c, d: Math.hypot(c.x - n.x, c.z - n.z) })).sort((a, b) => a.d - b.d)[0] ?? null;
// Tempo no fundo: pouco nas primeiras horas, cheio com 18 h e, depois de dois dias, eles começam a sair.
export const molho = (h) => (h < 18 ? limitar((h - 1) / 17, 0, 1) ** 0.8 : h < 48 ? 1 : Math.max(0.5, 1 - (h - 48) / 60));
export function recolher(T, c) {
  const h = T.hora - c.h0; const r = T.r; const isca = c.isca === T.e.isca ? 1 : 0.55; const m = molho(h) * LOTACAO;
  const q = Math.min(LOTACAO, Math.round(quantidade(T, c.x, c.z) * m * isca * (0.85 + r() * 0.3))); const l = [];
  for (let k = 0; k < q; k++) { const v = r(); l.push({ especie: T.e.id, tipo: v < 0.62 ? 'bom' : v < 0.81 ? 'femea' : 'pequeno' }); }
  for (const e of ESPECIES) if (e !== T.e && l.length < LOTACAO && r() < gosta(e, c.x, c.z) * 0.6 * molho(h)) l.push({ especie: e.id, tipo: 'outro' });
  if (l.length < LOTACAO && r() < 0.25 * molho(h)) l.push({ especie: '', tipo: 'estrela' });
  for (let k = l.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [l[k], l[j]] = [l[j], l[k]]; }
  l.forEach((q2, k) => { q2.id = k; }); c.agua = false; T.puxados++; T.testes.push({ x: c.x, z: c.z, n: q, h: Math.round(h) }); return l;
}
// ids: quem a pessoa devolveu ao mar. Só macho grande da espécie do contrato pode ficar.
export function separar(T, lista, ids) {
  const volta = new Set(ids); let ficaram = 0; let erros = 0;
  for (const q of lista) { const deve = q.tipo === 'bom'; const fica = !volta.has(q.id); if (deve && fica) ficaram++; if (deve !== fica) erros++; }
  T.tanque += ficaram; T.certos += lista.length - erros; T.errados += erros; return { ficaram, erros };
}
// A tripulação separa sozinha: não erra, mas não conta para o bônus.
export function tripulacao(T, lista) { const f = lista.filter((q) => q.tipo === 'bom').length; T.tanque += f; return { ficaram: f, erros: 0 }; }

export function pagar(T) {
  const bateu = T.tanque >= T.alvo; const noPrazo = falta(T) >= 0; const total = T.certos + T.errados; const cuidado = total >= 8 && T.certos / total >= 0.9;
  const base = T.tanque ? Math.max(5, Math.round(T.paga * Math.min(1, T.tanque / T.alvo) * (noPrazo ? 1 : 0.7))) : 0; const itens = [];
  if (bateu) { const extra = Math.min(20, T.tanque - T.alvo); if (extra) itens.push(['🦀', `${extra} a mais que a meta`, extra]); if (noPrazo && falta(T) >= T.prazo * 0.2) itens.push(['⏱️', 'Voltou cedo', 15]); }
  if (cuidado) itens.push(['🌊', 'Devolveu os certos ao mar', 15]); const desconto = Math.min(20, T.batidas * 4); if (desconto && base) itens.push(['🧊', T.batidas === 1 ? '1 batida' : `${T.batidas} batidas`, -Math.min(desconto, base - 1)]);
  return { bateu, noPrazo, cuidado, base, itens, moedas: base + itens.reduce((s, i) => s + i[2], 0), estrelas: !T.tanque ? 0 : 1 + (bateu && noPrazo ? 1 : 0) + (bateu && noPrazo && cuidado && T.batidas <= 1 ? 1 : 0) };
}

// ---------- O que se fala ----------
export const FALAS = {
  contratos: 'Capitão, começou a Temporada do Caranguejo! Qual deles você quer pescar?',
  real: 'Capitão, vamos atrás do caranguejo-real! Procure fundo de areia, na parte mais rasa.',
  bairdi: 'Capitão, vamos atrás do bairdi! Procure fundo de lama, na meia profundidade.',
  neve: 'Capitão, vamos atrás do caranguejo-das-neves! Procure fundo de lama, bem lá no fundo.',
  siga: 'O barco é seu, capitão! Siga a seta para o norte, até o mar gelado.',
  area: 'Chegamos ao mar gelado! Olhe o sonar, e solte alguns covos em lugares diferentes para testar.',
  lancou: 'Covo na água!', lancou2: 'Lá vai mais um!', acabou: 'Todos os covos estão na água. Agora é esperar.',
  fora: 'Aqui não dá para pescar, capitão. Vamos mais para dentro do mar gelado.', colado: 'Muito perto do outro covo. Ande mais um pouco.',
  cedo: 'Esse covo ficou pouco tempo no fundo, capitão. Melhor esperar mais.',
  devagar: 'Mais devagar, capitão, para eu pegar a boia.', gancho: 'Peguei a boia! Puxando o covo.',
  vazio: 'Vazio! Aqui não tem caranguejo. Vamos procurar em outro lugar.', pouco: 'Veio pouco, capitão. Pode ter mais aqui por perto.', bom: 'Olha só, um bom covo!', cheio: 'O covo veio cheio! Achamos os caranguejos, capitão! Solte mais covos aqui.',
  meta: 'Batemos a meta, capitão! Já pode voltar para o porto. Ou pescar mais um pouco.', prazo: 'Capitão, falta pouco tempo. É melhor recolher os covos e voltar.', acabouPrazo: 'O prazo acabou, capitão. Vamos voltar para o porto.',
  gelo: 'Cuidado com o gelo, capitão! Desvie dos blocos.', pronto: 'Capitão, os covos estão a bordo. Pode zarpar!',
  venceu: 'Que pescaria, capitão! Meta batida! A Baía do Farol está em festa.', quase: 'Boa pescaria, capitão! Na próxima temporada a gente bate a meta.',
};
