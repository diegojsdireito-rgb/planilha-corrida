import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../jogos/src/pesca.js';
import * as N from '../jogos/src/navio.js';
import * as M from '../jogos/src/navio-mundo.js';

test('pesca: a área é toda de mar fundo e tem os três tipos de fundo', () => {
  const f = new Set(); for (let x = P.AREA.x0; x <= P.AREA.x1; x += 80) for (let z = P.AREA.z0; z <= P.AREA.z1; z += 80) { f.add(P.fundoEm(x, z)); assert.ok(M.altura(x, z) < -10); const p = P.profundidade(x, z); assert.ok(p >= 26 && p <= 330); }
  assert.equal(f.size, 3);
});
test('pesca: toda temporada tem cinco cardumes, em lugares de que a espécie gosta, e a dica aponta para um', () => {
  for (let s = 1; s < 40; s++) for (const o of P.ofertas(s)) { const T = P.novaTemporada(o, s); assert.equal(T.manchas.length, 5, `${o.especie} ${s}`); assert.ok(T.manchas.every((q) => P.gosta(T.e, q.x, q.z) > 0.6)); assert.ok(T.manchas.some((q) => Math.hypot(q.x - T.boato.x, q.z - T.boato.z) < T.boato.raio)); }
});
test('pesca: covo no cardume, com a isca certa e tempo no fundo, vem bem mais cheio', () => {
  const media = (isca, h, longe) => { let q = 0; for (let s = 1; s < 60; s++) { const T = P.novaTemporada(P.ofertas(0)[1], s); T.isca = isca; const m = T.manchas[0]; const p = longe ? { x: P.AREA.x0, z: P.AREA.z1 } : m; const c = P.lancar(T, p.x, p.z); T.hora += h; q += P.recolher(T, c).filter((b) => b.especie === 'bairdi').length; } return q / 59; };
  const bom = media('bacalhau', 20); assert.ok(bom > 11, `${bom}`); assert.ok(media('arenque', 20) < bom * 0.7); assert.ok(media('bacalhau', 4) < bom * 0.5); assert.ok(media('bacalhau', 20, true) < 3); assert.ok(media('bacalhau', 110) < bom);
});
test('pesca: não solta covo colado, fora da área nem sem covo a bordo', () => {
  const T = P.novaTemporada(P.ofertas(0)[0], 3); assert.equal(P.motivo(T, 2000, -5000), ''); P.lancar(T, 2000, -5000); assert.equal(P.motivo(T, 2030, -5000), 'colado'); assert.equal(P.motivo(T, 2000, -3000), 'fora'); for (let k = 1; k < P.COVOS; k++) P.lancar(T, 1000 + k * 100, -6000); assert.equal(P.abordo(T), 0); assert.equal(P.motivo(T, 3000, -5000), 'sem');
});
test('pesca: separar certo conta, trocar não, e a tripulação não erra nem dá bônus', () => {
  const l = [{ id: 0, tipo: 'bom' }, { id: 1, tipo: 'bom' }, { id: 2, tipo: 'femea' }, { id: 3, tipo: 'pequeno' }]; let T = P.novaTemporada(P.ofertas(0)[0], 1);
  assert.deepEqual(P.separar(T, l, [2, 3]), { ficaram: 2, erros: 0 }); assert.deepEqual(P.separar(T, l, [0, 2]), { ficaram: 1, erros: 2 }); assert.equal(T.tanque, 3); assert.equal(T.certos, 6);
  T = P.novaTemporada(P.ofertas(0)[0], 1); P.tripulacao(T, l); assert.equal(T.tanque, 2); assert.equal(P.pagar(T).cuidado, false);
});
test('pesca: pagamento nunca é negativo e a meta no prazo dá três estrelas', () => {
  const T = P.novaTemporada(P.ofertas(0)[0], 1); assert.equal(P.pagar(T).moedas, 0); assert.equal(P.pagar(T).estrelas, 0); T.tanque = 1; T.batidas = 9; assert.ok(P.pagar(T).moedas > 0);
  Object.assign(T, { tanque: T.alvo, certos: 30, errados: 1, batidas: 0, hora: 60 }); const p = P.pagar(T); assert.equal(p.estrelas, 3); assert.equal(p.moedas, T.paga + 30); T.hora = 200; assert.equal(P.pagar(T).estrelas, 1);
});
test('pesca: dados de pesca guardam e juntam sem perder nada, e o barco não entra na frota', () => {
  assert.equal(N.normalizarDados({ pesca: { temporadas: 'x', recorde: 5.8 } }).pesca.recorde, 5); assert.equal(N.mesclarDados({ pesca: { caranguejos: 9 } }, { pesca: { caranguejos: 4, metas: 2 } }).pesca.metas, 2);
  assert.ok(!N.NAVIOS.includes(N.PESQUEIRO)); assert.equal(N.normalizarDados({ navio: 'pesqueiro' }).navio, 'gaivota');
});
// Um capitão simples joga a temporada inteira: vai à dica, testa três lugares, espera, solta o resto no melhor e volta.
export function jogar(oferta, s) {
  N.usarNavio('pesqueiro'); const T = P.novaTemporada(oferta, s); T.isca = T.e.isca; const n = { ...N.novoNavio(P.PORTO), ...N.saida(M.porto(P.PORTO)) }; let t = 0; const dt = 1 / 15;
  const ir = (q, perto) => { for (let k = 0; k < 15 * 900; k++) { const d = Math.hypot(q.x - n.x, q.z - n.z); if (d < perto) return true; const a = Math.atan2(q.x - n.x, -(q.z - n.z)) - n.rumo; const l = Math.atan2(Math.sin(a), Math.cos(a)); N.passo(n, { maquina: d < 160 ? 0.4 : Math.abs(l) > 1 ? 0.6 : 1, leme: Math.max(-1, Math.min(1, l * 2)) }, dt, 1, t); if (P.baterNoGelo(n, 40, 10.5)) T.batidas++; t += dt; T.hora += dt / P.SEG_POR_HORA; } return false; };
  const solta = (q) => { assert.ok(ir(q, 55), `não chegou para soltar ${q.x | 0},${q.z | 0}`); if (!P.motivo(T, n.x, n.z)) P.lancar(T, n.x, n.z); };
  const puxa = () => { let c; while ((c = P.maisPerto(T, n))) { assert.ok(ir(c.c, 50), `não chegou ao covo ${s} ${oferta.especie} ${JSON.stringify([c.c, n.x, n.z, n.vel, n.rumo])}`); T.hora += 0.4; const l = P.recolher(T, c.c); P.separar(T, l, l.filter((b) => b.tipo !== 'bom').map((b) => b.id)); } };
  assert.ok(ir({ x: 2060, z: -3000 }, 200) && ir({ x: 1950, z: -3780 }, 200)); const b = T.boato;
  for (const [x, z] of [[0, 250], [-280, -120], [280, -120]]) solta({ x: b.x + x, z: b.z + z }); T.hora += 12; puxa();
  const m = [...T.testes].sort((x, y) => y.n - x.n)[0]; for (let k = 0; k < 9; k++) solta({ x: m.x + (k % 3 - 1) * 120, z: m.z + (Math.floor(k / 3) - 1) * 120 }); T.hora += 18; puxa();
  assert.ok(ir({ x: 1950, z: -3780 }, 150)); assert.ok(ir({ x: 2060, z: -3000 }, 150)); return { T, t, bat: n.batidas };
}
test('pesca: jogando direito, a meta sai dentro do prazo na maioria das temporadas', () => {
  let ok = 0; let q = 0; for (let s = 1; s <= 8; s++) for (const o of P.ofertas(s - 1)) { const r = jogar(o, s); q++; assert.equal(r.bat, 0, 'encalhou'); if (process.env.VER) console.log(s, o.especie, r.T.tanque, '/', o.alvo, 'horas', Math.round(r.T.hora - 6), 'seg', Math.round(r.t), 'gelo', r.T.batidas); if (r.T.tanque >= o.alvo && P.falta(r.T) >= 0) ok++; } N.usarNavio('gaivota');
  assert.ok(ok / q > 0.7, `${ok} de ${q}`);
});
