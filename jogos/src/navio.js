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
  const eu = M.porto(portoId); const r = M.semente(viagens * 97 + 5 + M.PORTOS.indexOf(eu) * 56); const es = [...EMPRESAS]; es.splice(Math.floor(r() * es.length), 1);
  // três destinos diferentes, e um deles é sempre um dos dois portos mais perto
  const longe = (p) => Math.hypot(p.x - eu.x, p.z - eu.z); const outros = M.PORTOS.filter((p) => p !== eu).sort((a, b) => longe(a) - longe(b)); const dest = [outros.splice(viagens === 0 ? 0 : Math.floor(r() * 2), 1)[0]]; while (dest.length < 3) dest.push(outros.splice(Math.floor(r() * outros.length), 1)[0]);
  return es.map((e, k) => {
    const caixas = 8 + Math.floor(r() * 9); const extra = { gelada: 10, pesada: 8, fragil: 12 }[e.jeito]; const km = (longe(dest[k]) * 1.12) / 1000;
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
};
