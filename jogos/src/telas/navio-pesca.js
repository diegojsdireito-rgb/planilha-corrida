// A tela da Temporada do Caranguejo, dentro do Rota dos Portos: contratos, sonar, mapa da pesca, soltar
// e puxar covos, a mesa de separar e a volta ao porto. Quem cuida do barco e da câmera é telas/navio.js,
// que passa aqui (em h) o que esta tela precisa.
import { el, MOEDA } from '../comum.js';
import * as N from '../navio.js';
import * as M from '../navio-mundo.js';
import * as P from '../pesca.js';

const E = 0.15; let carta = null; // pontos do mapa por metro
const hexa = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16));
const TONS = [[0, '#a9dbe6'], [60, '#7fc3d8'], [120, '#4f9fc4'], [185, '#2f74a6'], [250, '#1f4f86'], [330, '#16335f']].map(([p, c]) => [p, hexa(c)]);
function fazerCarta() {
  if (carta) return carta; const C = P.CARTA; const w = Math.round((C.x1 - C.x0) * E); const h = Math.round((C.z1 - C.z0) * E); carta = document.createElement('canvas'); carta.width = w; carta.height = h; const x = carta.getContext('2d'); const im = x.createImageData(w, h);
  const prof = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) prof[j * w + i] = P.profundidade(C.x0 + i / E, C.z0 + j / E);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const px = C.x0 + i / E; const pz = C.z0 + j / E; const p = prof[j * w + i]; const a = pz > -4000 ? M.altura(px, pz) : -26; let c;
    if (a > -8) c = a < 0 ? [150, 214, 214] : a < 3.6 ? [236, 217, 165] : a < 110 ? [126, 176, 98] : [140, 130, 108];
    else { let k = 1; while (k < TONS.length - 1 && TONS[k][0] < p) k++; const [p0, c0] = TONS[k - 1]; const [p1, c1] = TONS[k]; const t = Math.min(1, Math.max(0, (p - p0) / (p1 - p0))); c = c0.map((v, q) => v + (c1[q] - v) * t); const f = Math.floor(p / 50); if ((i && Math.floor(prof[j * w + i - 1] / 50) !== f) || (j && Math.floor(prof[(j - 1) * w + i] / 50) !== f)) c = c.map((v) => v * 0.78); }
    im.data.set([...c, 255], (j * w + i) * 4);
  }
  x.putImageData(im, 0, 0); x.font = '700 14px sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.72)'; for (let z = P.AREA.z1 - 150; z > P.AREA.z0; z -= 440) for (let q = P.AREA.x0 + 250; q < P.AREA.x1; q += 560) x.fillText(String(Math.round(P.profundidade(q, z))), (q - C.x0) * E, (z - C.z0) * E + 5);
  return carta;
}
const na = (q) => [(q.x - P.CARTA.x0) * E, (q.z - P.CARTA.z0) * E];

// Um caranguejo visto de cima. A fêmea mostra os ovinhos laranja; o pequeno não enche a régua.
export function desenhoDe(q) {
  if (q.tipo === 'estrela') return `<svg viewBox="-50 -42 100 84"><path d="M0-34L9-11 34-10 14 6 21 31 0 16-21 31-14 6-34-10-9-11Z" fill="#ef8f3c" stroke="#b85f1c" stroke-width="3" stroke-linejoin="round"/><g fill="#ffd9a3"><circle cy="-18" r="2.500"/><circle r="3"/><circle cx="16" cy="-4" r="2.500"/><circle cx="-16" cy="-4" r="2.500"/><circle cx="11" cy="17" r="2.500"/><circle cx="-11" cy="17" r="2.500"/></g></svg>`;
  const e = P.especie(q.especie); const real = !['bairdi', 'neve'].includes(e.id); const s = q.tipo === 'pequeno' ? 0.56 : q.tipo === 'femea' ? 0.9 : 1; const fino = e.id === 'neve'; const larg = { bairdi: 25, neve: 19 }[e.id] ?? 21; const alt = { bairdi: 17, neve: 17 }[e.id] ?? 19; const L = fino ? 1.12 : 1; const pernas = [];
  for (const l of [-1, 1]) for (let k = 0; k < (real ? 3 : 4); k++) { const y = -5 + k * 7; pernas.push(`M${l * (larg - 4)} ${y}L${l * 34 * L} ${y - 9 + k * 5}L${l * 43 * L} ${y + 5 + k * 5}`); }
  const pinca = [-1, 1].map((l) => `<path d="M${l * (larg - 6)}-9L${l * 26}-23" stroke="${e.cor}" stroke-width="6" stroke-linecap="round"/><path d="M${l * 24}-22q${l * -5}-13 ${l * 5}-15q${l * -1} 7 ${l * 4} 8q${l * 1}-6 ${l * 6}-6q${l * 3} 12 ${l * -9} 15Z" fill="${e.claro}" stroke="${e.cor}" stroke-width="2"/>`).join('');
  const esp = real ? `<g fill="${e.cor}">${[[-12, -8], [0, -12], [12, -8], [-15, 3], [15, 3], [-7, 1], [7, 1], [0, 9], [-10, 11], [10, 11]].map(([x, y]) => `<path d="M${x - 3} ${y + 2}L${x} ${y - 5}L${x + 3} ${y + 2}Z"/>`).join('')}</g>` : e.id === 'bairdi' ? `<path d="M-14-3q14 9 28 0M-10 7q10 5 20 0" stroke="${e.cor}" stroke-width="2.500" fill="none" opacity=".7"/>` : `<g fill="${e.cor}" opacity=".6"><circle cx="-7" cy="-3" r="2.500"/><circle cx="7" cy="-3" r="2.500"/><circle cy="5" r="2.500"/></g>`;
  const ovos = q.tipo === 'femea' ? `<g fill="#ff9d1f" stroke="#c96a00" stroke-width="1">${[[-12, 19], [-6, 21], [0, 22], [6, 21], [12, 19], [-9, 25], [-3, 27], [3, 27], [9, 25]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.200"/>`).join('')}</g>` : '';
  return `<svg viewBox="-50 -42 100 84"><path d="M-44 37V31M44 37V31M-44 34H44" stroke="#7d8a94" stroke-width="2"/><g transform="scale(${s})"><path d="${pernas.join('')}" stroke="${e.cor}" stroke-width="${fino ? 3.6 : 5}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${pinca}${ovos}<ellipse rx="${larg}" ry="${alt}" fill="${e.claro}" stroke="${e.cor}" stroke-width="3"/>${esp}<g fill="#fff" stroke="#1d1b18" stroke-width="1.600"><circle cx="-6" cy="${-alt - 1}" r="4"/><circle cx="6" cy="${-alt - 1}" r="4"/></g><g fill="#1d1b18"><circle cx="-6" cy="${-alt - 1.5}" r="1.800"/><circle cx="6" cy="${-alt - 1.5}" r="1.800"/></g></g></svg>`;
}
export const HEROI_PESCA = `<svg viewBox="0 0 320 96" aria-hidden="true"><rect width="320" height="96" fill="#bcd6e4"/><path d="M0 40l40-18 26 10 30-22 44 24 40-12 52 20 40-14 48 18V60H0Z" fill="#eef6fa"/><rect y="48" width="320" height="48" fill="#2b6480"/><g fill="#fff"><path d="M14 60l26-4 22 5-8 5H20ZM258 58l30-5 24 6-9 6h-38Z"/></g><g transform="translate(96 40)"><path d="M0 14h104l-12 22H12Z" fill="#b5342a"/><path d="M6 27h92l-6 9H12Z" fill="#26333f"/><rect x="12" y="-8" width="28" height="22" fill="#f5f2ea"/><rect x="15" y="-4" width="22" height="6" fill="#33506e"/><path d="M48 14V-20L84-12" stroke="#e8a31f" stroke-width="4" fill="none"/><path d="M84-12V2" stroke="#26333f" stroke-width="1.500"/><g fill="#7fb3b8" stroke="#33404a" stroke-width="2"><rect x="54" y="3" width="18" height="10"/><rect x="74" y="3" width="18" height="10"/><rect x="76" y="1" width="16" height="0"/></g></g><g transform="translate(262 62) scale(.52)"><path d="M-17-5L-34-14-43 0M-17 2L-34-4-43 14M-17 9L-34 6-43 28M17-5L34-14 43 0M17 2L34-4 43 14M17 9L34 6 43 28" stroke="#c23a2c" stroke-width="5" fill="none"/><path d="M-14-9L-26-23M14-9L26-23" stroke="#c23a2c" stroke-width="7"/><circle cx="-27" cy="-28" r="8" fill="#e8705a"/><circle cx="27" cy="-28" r="8" fill="#e8705a"/><ellipse rx="22" ry="19" fill="#e8705a" stroke="#c23a2c" stroke-width="3"/><circle cx="-6" cy="-18" r="4" fill="#fff"/><circle cx="6" cy="-18" r="4" fill="#fff"/></g><path d="M0 84q20-6 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" stroke="#dff4ff" stroke-width="2" fill="none" opacity=".7"/></svg>`;

export function criarPesca(h) {
  const { $, dizer } = h; const F = P.FALAS; let T = null; let anima = null; let espera = null; let pontos = []; let chegou = false; let avisos = {}; let forcarPorto = false; let sonT = 0; let hist = []; let mesa = null; let soltos = 0; let guardarEm = 0;
  const imediato = (k, seg = 4) => dizer(F[k], seg, 'Imediato'); const dados = () => h.dados().pesca;
  const bIsca = $('[data-isca]'); const bEspera = $('[data-espera]'); const son = $('[data-sonar]'); const rota = $('[data-rota]');
  const porIsca = () => { const i = P.ISCAS.find((q) => q.id === T.isca); bIsca.innerHTML = `<b>${i.icone}</b>${i.nome}`; bIsca.setAttribute('aria-label', `Isca: ${i.nome}. Toque para trocar`); };
  bIsca.onclick = () => { if (!T) return; h.som('clique'); const k = P.ISCAS.findIndex((q) => q.id === T.isca); T.isca = P.ISCAS[(k + 1) % P.ISCAS.length].id; porIsca(); dizer(`Isca: ${P.ISCAS.find((q) => q.id === T.isca).nome}${T.isca === T.e.isca ? `, a preferida dos ${T.e.plural}` : ''}`, 2.2); };
  bEspera.onclick = () => { if (!T || anima || espera || mesa) return; h.som('clique'); if (!P.naAgua(T).length) return dizer('Solte alguns covos primeiro.', 2.5); if (P.falta(T) < 0) return dizer('O prazo já acabou.', 2.5); espera = { t: 0, de: T.hora }; h.cmd.maquina = 0; h.trocarRapido(1); };
  rota.addEventListener('click', () => { if (!T || !chegou) return; h.som('clique'); forcarPorto = !forcarPorto; dizer(forcarPorto ? 'A seta mostra o caminho do porto.' : 'A seta voltou para a pesca.', 2.2); });

  function contratos() {
    const d = dados(); const c = h.abrir(`<h2>🦀 Temporada do Caranguejo</h2><p>O Estrela do Norte está pronto. Qual caranguejo você vai pescar?</p><div data-l></div>`, [['Sair do porto', h.sair]]); c.querySelector('.linha button').className = ''; dizer(F.contratos, 6, 'Rádio Baía do Farol', true);
    for (const o of P.ofertas(d.temporadas, d.metas)) { const e = P.especie(o.especie); const b = el('button', 'nv-ct', `<span class="ic" style="background:${e.claro}44">${desenhoDe({ especie: e.id, tipo: 'bom' })}</span><span><b>${e.nome}</b><small>Meta: <b style="display:inline;font-size:inherit">${o.alvo}</b> em ${o.prazo / 24} dias · fundo de ${P.FUNDOS[e.fundo].nome.toLowerCase()}, ${e.de} a ${e.ate} m</small><small class="d">${e.texto}</small></span><span class="pg">+${o.paga} ${MOEDA}</span>`); b.dataset.contrato = e.id; b.onclick = () => { h.som('clique'); comecar(o); }; c.querySelector('[data-l]').append(b); }
    for (const e of P.ESPECIES) if (e.raro > d.metas) c.querySelector('[data-l]').append(el('div', 'nv-ct trancado', `<span class="ic">🔒</span><span><b>${e.nome}</b><small>Raro. Bata ${e.raro} ${e.raro === 1 ? 'meta' : 'metas'} no prazo para liberar${d.metas ? ` (você já tem ${d.metas})` : ''}.</small></span><span></span>`));
  }
  const zerar = () => { anima = espera = mesa = null; chegou = forcarPorto = false; avisos = {}; hist = []; soltos = 0; guardarEm = 5; };
  function comecar(o) {
    dados().salva = null; T = P.novaTemporada(o, dados().temporadas + 1, dados().mel); T.clima = h.clima(); zerar();
    pontos = [{ x: 2060, z: -3000 }, { x: 1950, z: -3780 }]; porIsca(); h.fechar(); h.pronto(); dizer(F[T.e.id], 7, 'Rádio Baía do Farol');
  }
  const noMar = () => { imediato('siga', 7); salvar(h.n()); };
  // Guardar no meio: a temporada volta do mesmo lugar, mesmo se o app fechar.
  function salvar(n) { guardarEm = 5; if (!T || mesa || anima || espera) return; dados().salva = P.fotografar(T, n); h.guardar(); }
  function continuar(n) { const q = P.restaurar(dados().salva); if (!q) return false; T = q.T; zerar(); Object.assign(n, q.barco, { vel: 0, giro: 0, batidas: T.batidas }); chegou = n.z < P.AREA.z1 || T.puxados > 0 || P.naAgua(T).length > 0; soltos = chegou ? 5 : 0; avisos = { rival: T.puxados > 0, prazo: P.falta(T) < 16, fim: P.falta(T) < 0 }; pontos = [{ x: 2060, z: -3000 }, { x: 1950, z: -3780 }]; porIsca(); return true; }

  // ---------- Para onde vai a seta ----------
  function alvo(n) {
    const reto = (q, nome, mais = 0) => { const dir = Math.atan2(q.x - n.x, -(q.z - n.z)); const d = dir - n.rumo; return { nome, dist: Math.hypot(q.x - n.x, q.z - n.z) + mais, dir: (dir * 180) / Math.PI, lado: (Math.atan2(Math.sin(d), Math.cos(d)) * 180) / Math.PI, pts: [q] }; };
    if (!chegou) { while (pontos.length && (Math.hypot(pontos[0].x - n.x, pontos[0].z - n.z) < 230 || n.z < pontos[0].z - 60)) pontos.shift(); return pontos.length ? reto(pontos[0], 'Mar gelado', Math.hypot(pontos[0].x - T.boato.x, pontos[0].z - T.boato.z)) : reto(T.boato, 'Mar gelado'); }
    const agua = P.naAgua(T); const volta = forcarPorto || (!agua.length && (T.tanque >= T.alvo || T.tanque >= P.cabe(T) || P.falta(T) < 12));
    if (volta) { if (n.z < -3800) return reto({ x: 1950, z: -3780 }, 'Baía do Farol', 1000); return { ...N.guiar(n, P.PORTO, 1 / 30), nome: 'Baía do Farol' }; }
    const boas = agua.filter((c) => T.hora - c.h0 >= 12); if (boas.length) { const c = boas.sort((a, b) => Math.hypot(a.x - n.x, a.z - n.z) - Math.hypot(b.x - n.x, b.z - n.z))[0]; return reto(c, `Covo, ${Math.round(T.hora - c.h0)}h no fundo`); }
    return reto(T.boato, 'Dica dos pescadores');
  }

  // ---------- Enquanto navega ----------
  function navegar(dt, n) {
    if (espera) { espera.t += dt; h.cmd.maquina = 0; n.vel *= Math.exp(-dt * 1.5); T.hora = espera.de + 6 * Math.min(1, espera.t / 3); dizer(`⏳ ${P.relogio(T.hora)}`, 0.8); if (espera.t >= 3) { espera = null; const c = P.naAgua(T)[0]; if (c) dizer(`${P.relogio(T.hora)}: os covos estão há ${Math.round(T.hora - c.h0)} horas no fundo.`, 3.5); } }
    else if (!anima) T.hora += dt / P.SEG_POR_HORA;
    h.periodo(P.horaDoDia(T.hora));
    if (anima) { anima.t += dt / anima.dura; if (anima.tipo === 'puxar') { h.cmd.maquina = 0; n.vel *= Math.exp(-dt * 1.6); } if (anima.t >= 1) { const a = anima; anima = null; if (a.tipo === 'puxar') abrirMesa(a.lista); } }
    if (P.baterNoGelo(n, N.NAVIO.comprimento, N.NAVIO.boca)) { T.batidas++; n.batidas++; h.pancada(); imediato('gelo'); }
    if (!chegou && n.z < P.AREA.z1) { chegou = true; h.trocarRapido(1); imediato('area', 8); }
    if (!avisos.prazo && P.falta(T) < 16) { avisos.prazo = true; imediato('prazo', 6); } if (!avisos.fim && P.falta(T) < 0) { avisos.fim = true; imediato('acabouPrazo', 6); }
    if (P.abrirCaminho(T, n)) n.vel *= Math.exp(-dt * 0.8); const R = P.rivalEm(T); if (chegou && !avisos.rival && T.hora > 9) { avisos.rival = true; h.rival(P.FALAS_RIVAL.ola); } else if (R.pescando && !avisos.vizinho && Math.hypot(R.x - n.x, R.z - n.z) < 330) { avisos.vizinho = true; h.rival(P.FALAS_RIVAL.perto); }
    guardarEm -= dt; if (guardarEm < 0) salvar(n);
    sonT -= dt; if (sonT <= 0) { sonT = 0.3; hist.push({ ...P.sonar(T, n.x, n.z), a: Array.from({ length: 5 }, Math.random) }); if (hist.length > 60) hist.shift(); }
    botao(n);
  }
  const chegandoAoPorto = (n) => chegou && n.z > -3700;
  function acaoDe(n) {
    if (anima || espera || mesa) return null; if (chegandoAoPorto(n)) { const p = N.podeAtracar(n, P.PORTO); return p.perto ? { id: 'atracar', ok: p.ok, tx: p.ok ? '⚓ Atracar' : 'Mais devagar para atracar' } : null; }
    const q = P.maisPerto(T, n); if (q && q.d < P.alcance(T) && T.hora - q.c.h0 > 1.5) { const ok = Math.abs(n.vel) < 5.5; if (!ok && !avisos[`d${q.c.id}`]) { avisos[`d${q.c.id}`] = true; imediato('devagar', 3); } return { id: 'puxar', ok, c: q.c, tx: ok ? `🪝 Puxar covo (${Math.round(T.hora - q.c.h0)}h)` : 'Mais devagar para puxar' }; }
    if (!chegou) return null; const m = P.motivo(T, n.x, n.z); return m === '' ? { id: 'soltar', ok: true, tx: `🪤 Soltar covo (${P.abordo(T)})` } : m === 'colado' ? { id: '', ok: false, tx: 'Muito perto do outro covo' } : m === 'fora' ? { id: '', ok: false, tx: 'Fora da área de pesca' } : null;
  }
  function botao(n) { const a = acaoDe(n); h.grande.hidden = !a; if (a) { if (h.grande.textContent !== a.tx) h.grande.textContent = a.tx; h.grande.disabled = !a.ok; } }
  function acao(n) {
    const a = acaoDe(n); if (!a?.ok) return; h.trocarRapido(1);
    if (a.id === 'atracar') return h.atracar();
    if (a.id === 'soltar') { const s = Math.sin(n.rumo); const c = Math.cos(n.rumo); P.lancar(T, n.x + c * 8.6 - s * 1.5, n.z + s * 8.6 + c * 1.5); anima = { tipo: 'lancar', t: 0, dura: 1.7 }; h.golpe(0.3); setTimeout(() => h.espirrar(), 1000); soltos++; if (!P.abordo(T)) imediato('acabou', 5); else if (soltos < 3 || soltos % 4 === 0) imediato(soltos % 2 ? 'lancou' : 'lancou2', 2); }
    if (a.id === 'puxar') { const horas = T.hora - a.c.h0; const lista = P.recolher(T, a.c); anima = { tipo: 'puxar', t: 0, dura: P.tem(T, 'guincho') ? 2.2 : 4.2, lista, cor: T.e.claro }; h.golpe(0.2); setTimeout(() => h.espirrar(), 900); imediato(horas < 8 ? 'cedo' : 'gancho', 3); }
    botao(n);
  }

  // ---------- A mesa de separar ----------
  function abrirMesa(lista) {
    const q = lista.filter((x) => x.especie === T.e.id).length; if (!lista.length) { h.golpe(0.2); imediato('vazio', 5); return; }
    imediato(q === 0 ? 'vazio' : q < 5 ? 'pouco' : q < 11 ? 'bom' : 'cheio', 5); h.golpe(0.4); mesa = { lista, volta: new Set() }; h.parar(true);
    const c = h.abrir(`<h2>🦀 Quem volta para o mar?</h2><p>Fica: <b>${T.e.nome.toLowerCase()} macho e grande</b>. Toque em quem deve voltar: <b>fêmea</b> (com ovinhos laranja), <b>pequeno</b> (não enche a régua) e quem é de <b>outra espécie</b>.</p><div class="nv-mesa"></div>`, [['✓ Pronto', () => fim(false)], ['👷 A tripulação separa', () => fim(true)]]); c.classList.add('com-mesa'); const g = c.querySelector('.nv-mesa');
    for (const x of lista) { const b = el('button', '', desenhoDe(x)); b.dataset.bicho = x.id; b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', x.tipo === 'estrela' ? 'Estrela-do-mar' : `${P.especie(x.especie).nome}${{ femea: ' com ovos', pequeno: ' pequeno', bom: ' grande', outro: '' }[x.tipo]}`); b.onclick = () => { if (mesa?.fechada) return; const v = mesa.volta; if (v.has(x.id)) v.delete(x.id); else v.add(x.id); b.setAttribute('aria-pressed', String(v.has(x.id))); h.som('clique'); }; g.append(b); }
    function fim(tripula) {
      if (!mesa || mesa.fechada) return; mesa.fechada = true; const r = tripula ? P.tripulacao(T, lista) : P.separar(T, lista, mesa.volta); const antes = T.tanque - r.ficaram;
      for (const b of g.children) { const x = lista[Number(b.dataset.bicho)]; const deve = x.tipo !== 'bom'; if (tripula) b.setAttribute('aria-pressed', String(deve)); else b.classList.add(deve === mesa.volta.has(x.id) ? 'certo' : 'errado'); }
      c.querySelector('h2').textContent = `🦀 +${r.ficaram} no tanque${tripula ? '' : r.erros ? ` · ${r.erros} ${r.erros === 1 ? 'troca' : 'trocas'}` : ' · tudo certo!'}`; h.som(r.erros ? 'clique' : 'acerto'); c.querySelector('.linha').hidden = true;
      setTimeout(() => { if (!mesa) return; mesa = null; h.fechar(); h.parar(false); if (antes < T.alvo && T.tanque >= T.alvo) { h.som('vitoria'); imediato('meta', 7); } else if (T.tanque >= P.cabe(T) && !avisos.tanque) { avisos.tanque = true; imediato('tanqueCheio', 6); } salvar(h.n()); }, r.erros ? 2200 : 1200);
    }
  }

  // ---------- Entrega ----------
  function entregar() {
    const antes = dados().metas; const p = P.fechar(dados(), T); const abriu = P.ESPECIES.find((e) => e.raro > antes && e.raro <= dados().metas); h.pagar(p.total); h.som(p.bateu ? 'vitoria' : 'acerto'); dizer(p.bateu ? F.venceu : F.quase, 6, 'Rádio Baía do Farol', true); setTimeout(() => { if (T) h.falaRival(p.ganhou ? P.FALAS_RIVAL.perdeu : P.FALAS_RIVAL.ganhou); }, 400);
    const c = h.abrir(`<h2>${p.bateu ? '🏆 Meta batida!' : '🦀 Fim da temporada'}</h2><div class="nv-est">${[1, 2, 3].map((k) => (k <= p.estrelas ? '⭐' : '<span>⭐</span>')).join('')}</div><div class="nv-ganho">+${p.moedas} ${MOEDA}</div><ul class="nv-lista"><li><span class="nv-bic">${desenhoDe({ especie: T.e.id, tipo: 'bom' })}</span> <b data-conta>0</b> de ${T.alvo} ${T.e.plural}: ${p.base} ${MOEDA}</li><li>🔵 Vento Sul: ${T.rival.final}. ${p.ganhou ? 'Você ganhou a disputa!' : T.tanque >= T.rival.final && T.tanque ? 'Você pescou mais, mas passou do prazo.' : 'Desta vez ele pescou mais.'}</li><li>⏱️ ${p.noPrazo ? `Voltou com ${Math.floor(P.falta(T))} horas de sobra` : 'Passou do prazo'}</li>${p.itens.map(([i, tx, v]) => `<li>${i} ${tx}: ${v > 0 ? '+' : ''}${v} ${MOEDA}</li>`).join('')}<li>🪤 ${T.puxados} ${T.puxados === 1 ? 'covo puxado' : 'covos puxados'}${P.naAgua(T).length ? `, ${P.naAgua(T).length} ${P.naAgua(T).length === 1 ? 'ficou' : 'ficaram'} no mar (a cooperativa busca)` : ''}</li>${T.tanque < T.alvo ? '<li>💡 Dica: teste 3 ou 4 lugares, espere 18 horas e solte o resto onde veio mais. O Vento Sul costuma parar em cima de um cardume.</li>' : ''}</ul>${abriu ? `<div class="nv-cq ok"><i>🔓</i><span><b>${abriu.nome}</b><small>Espécie rara liberada!</small></span><span></span></div>` : ''}${p.novas.map((q) => `<div class="nv-cq ok"><i>${q.icone}</i><span><b>${q.tipo === 'missao' ? 'Missão cumprida' : 'Conquista'}: ${q.nome}</b><small>${q.texto}</small></span><span class="pg">+${q.moedas} ${MOEDA}</span></div>`).join('')}`, [['Outra temporada', h.denovo], ['Sair', h.sair]]);
    const b = c.querySelector('[data-conta]'); const fimN = T.tanque; const t0 = performance.now(); const sobe = () => { if (!b.isConnected) return; const f = Math.min(1, (performance.now() - t0) / 1200); b.textContent = Math.round(fimN * f); if (f < 1) requestAnimationFrame(sobe); }; sobe();
  }

  // ---------- Desenhos: sonar e mapas ----------
  function desenharSonar() {
    const c = son.getContext('2d'); const W = 300; const H = 190; c.fillStyle = '#06202c'; c.fillRect(0, 0, W, H); const larg = W / 60; const y = (p) => 34 + (p / 340) * (H - 48); c.strokeStyle = '#1d4a58'; c.lineWidth = 1; c.font = '600 15px sans-serif'; c.fillStyle = '#5f9aa8'; c.textAlign = 'right'; for (const p of [100, 200, 300]) { c.beginPath(); c.moveTo(0, y(p)); c.lineTo(W, y(p)); c.stroke(); c.fillText(p, W - 4, y(p) - 3); }
    hist.forEach((s, k) => { const x = W - (hist.length - k) * larg; const f = y(s.prof); c.fillStyle = P.FUNDOS[s.fundo].cor; c.fillRect(x, f, larg + 0.6, H - f); c.fillStyle = 'rgba(0,0,0,.28)'; if (s.fundo === 'pedra' ? k % 3 === 0 : s.fundo === 'areia' ? k % 5 === 0 : false) c.fillRect(x, f, larg, 5); else if (s.fundo === 'lama') c.fillRect(x, f + 9, larg + 0.6, 3); const q = Math.round(s.sinal * 5); const separa = P.tem(T, 'sonar'); const meus = Math.round(s.meu * 5); for (let i = 0; i < Math.max(q, separa ? meus : 0); i++) { c.fillStyle = separa ? (i < meus ? '#ff9a3c' : '#4fa889') : i > 2 ? '#ffd34d' : '#6dffa8'; c.fillRect(x, f - 6 - s.a[i] * s.a[i] * 30, 4, 4); } });
    const s = hist.at(-1); if (s) { c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '800 25px sans-serif'; c.fillText(`${Math.round(s.prof)} m`, 9, 26); c.font = '800 21px sans-serif'; c.fillStyle = { areia: '#ffdf9a', lama: '#d9ab8a', pedra: '#c9d3dd' }[s.fundo]; c.fillText(P.FUNDOS[s.fundo].nome, 98, 26); const m = hist.slice(-5).reduce((a, q) => a + (P.tem(T, 'sonar') ? q.meu : q.sinal), 0) / Math.min(5, hist.length); c.fillStyle = m > 0.4 ? '#ffd34d' : m > 0.18 ? '#6dffa8' : '#5f9aa8'; c.textAlign = 'right'; c.fillText(m > 0.4 ? '●●●' : m > 0.18 ? '●●○' : m > 0.07 ? '●○○' : '○○○', W - 8, 26); }
  }
  function marcas(c, esc) {
    const [bx, by] = na(T.boato); c.setLineDash([9 * esc, 7 * esc]); c.strokeStyle = '#fff'; c.lineWidth = 2.5 * esc; c.beginPath(); c.arc(bx, by, T.boato.raio * E, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = '#ffffffb8'; for (const g of P.GELO) if (g.grande) { const [x, y] = na(g); c.beginPath(); c.arc(x, y, Math.max(3 * esc, g.r * E), 0, 7); c.fill(); }
    const R = P.rivalEm(T); if (!R.noPorto) { const [x, y] = na(R); c.fillStyle = '#2f7fe0'; c.strokeStyle = '#fff'; c.lineWidth = 2.5 * esc; c.save(); c.translate(x, y); c.rotate(R.rumo); c.beginPath(); c.moveTo(0, -13 * esc); c.lineTo(7 * esc, 9 * esc); c.lineTo(-7 * esc, 9 * esc); c.closePath(); c.stroke(); c.fill(); c.restore(); }
    c.textAlign = 'center'; for (const t of T.testes) { const [x, y] = na(t); c.fillStyle = t.n >= 6 ? '#2fae62' : t.n ? '#e8a31f' : '#6d7780'; c.strokeStyle = '#fff'; c.lineWidth = 2 * esc; c.beginPath(); c.arc(x, y, 11 * esc, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = `800 ${13 * esc}px sans-serif`; c.fillText(t.n, x, y + 4.6 * esc); }
    for (const t of P.naAgua(T)) { const [x, y] = na(t); c.fillStyle = '#ff6a1f'; c.strokeStyle = T.hora - t.h0 >= 12 ? '#ffd34d' : '#fff'; c.lineWidth = 3 * esc; c.beginPath(); c.arc(x, y, 7 * esc, 0, 7); c.fill(); c.stroke(); }
  }
  function mini(c, n) {
    const f = fazerCarta(); const k = 1.15; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#4f9fc4'; c.fillRect(0, 0, 208, 208); c.translate(104, 104); c.scale(k, k); c.rotate(-n.rumo); const [mx, my] = na(n); c.translate(-mx, -my); c.drawImage(f, 0, 0); c.strokeStyle = '#ffd34d'; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(mx, my); for (const q of alvo(n).pts) c.lineTo(...na(q)); c.stroke(); c.setLineDash([]); marcas(c, 1.1);
  }
  function mapa(n) {
    const f = fazerCarta(); const m = el('canvas', 'nv-carta'); m.width = f.width; m.height = f.height; const c = m.getContext('2d'); c.drawImage(f, 0, 0); marcas(c, 1.35); const [px, py] = na(M.porto(P.PORTO)); c.fillStyle = '#e8453c'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, 9, 0, 7); c.fill(); c.stroke(); c.font = '800 21px sans-serif'; c.lineWidth = 5; c.strokeStyle = '#16405c'; c.fillStyle = '#fff'; c.strokeText('Baía do Farol', px, py - 16); c.fillText('Baía do Farol', px, py - 16);
    c.translate(...na(n)); c.rotate(n.rumo); c.beginPath(); c.moveTo(0, -20); c.lineTo(10, 14); c.lineTo(-10, 14); c.closePath(); c.lineWidth = 4; c.stroke(); c.fill(); const d = el('div', 'nv-leg', `<span><b>${T.e.nome}</b>: ${P.FUNDOS[T.e.fundo].nome.toLowerCase()}, ${T.e.de} a ${T.e.ate} m. Isca: ${P.ISCAS.find((i) => i.id === T.e.isca).nome.toLowerCase()}.</span><span>⭕ tracejado: onde os pescadores viram caranguejo · 🟠 covo no mar · 🔵 Vento Sul, o rival (já tem ${P.rivalEm(T).n}) · números nas bolinhas: quantos vieram · números no mar: metros de fundo</span>`); return [m, d];
  }
  return {
    contratos, continuar, salvar, noMar, navegar, acao, alvo, entregar, mini, mapa, desenharSonar, temporada: () => T, limpar() { T = anima = espera = mesa = null; }, ocupado: () => !!(anima || mesa || espera),
    hud: (n) => (T ? `⚡${Math.round(N.nos(n))}  🦀 ${T.tanque}/${T.alvo}  🔵 ${P.rivalEm(T).n}` : '🦀 Baía do Farol'),
    prazo() { const f = P.falta(T); return { tx: f > 0 ? `🗓️ ${f >= 24 ? `${Math.floor(f / 24)}d ` : ''}${Math.floor(f % 24)}h` : '🗓️ acabou', pouco: f < 16 }; },
    cena: () => (T ? { abordo: P.abordo(T) - (anima?.tipo === 'puxar' ? 1 : 0), boias: P.naAgua(T).filter((c) => !(anima?.tipo === 'lancar' && anima.t < 0.75 && c.h0 === Math.max(...P.naAgua(T).map((q) => q.h0)))), cena: anima ? { tipo: anima.tipo, t: anima.t, q: anima.lista?.length ?? 0, cor: anima.cor } : null, rival: P.rivalEm(T) } : null),
    camera: () => (anima?.tipo === 'puxar' || (anima?.tipo === 'lancar' && soltos < 3) ? 'pote' : null),
  };
}
