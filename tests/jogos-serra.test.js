import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../jogos/src/serra.js';

// joga sozinho: mira em quem está mais perto da vila, com um pequeno erro de mão
function jogar(k, erro, espera = 0.6) {
  const E = S.criarPartida(k); const r = S.semente(k * 31 + 7); let pronto = 2;
  for (let i = 0; i < 60 * 400 && !E.fim; i++) { S.passo(E, 1 / 60); E.eventos.length = 0; if (E.carga > 0 || (pronto -= 1 / 60) > 0) continue; const a = E.robos.filter((q) => S.ativo(q) && E.t > q.t + 0.8).sort((p, q) => q.s - p.s)[0]; if (!a) continue; const d = S.mirarEm(E, a); const l = Math.hypot(d.x, d.y, d.z); d.x += (r() - 0.5) * 2 * erro * l; d.y += (r() - 0.5) * 2 * erro * l; S.atirar(E, d); pronto = espera; }
  return E;
}
test('serra: as 8 fases têm solução: com boa mira dá 3 estrelas; com mira torta ainda dá para passar', () => {
  for (let k = 0; k < S.FASES.length; k++) { const a = jogar(k, 0.002); const b = jogar(k, 0.012, 1.6); if (process.env.VER) console.log(k + 1, S.estrelas(a), S.mira(a).toFixed(2), a.t.toFixed(0), '|', S.estrelas(b), S.mira(b).toFixed(2), b.t.toFixed(0), S.acesas(b)); assert.equal(S.estrelas(a), 3, `fase ${k + 1}`); assert.ok(b.fim?.ganhou, `fase ${k + 1} torta`); }
});
test('serra: sem lançar nada, os robôs chegam à vila e apagam as cinco luzes', () => { for (const k of [0, 7]) { const E = S.criarPartida(k); for (let i = 0; i < 60 * 500 && !E.fim; i++) S.passo(E, 1 / 60); assert.equal(E.fim?.ganhou, false); assert.equal(S.acesas(E), 0); assert.equal(S.estrelas(E), 0); } });
test('serra: do mirante se enxerga a vila e todo o caminho dos robôs', () => {
  const livre = (x, z, alto) => { const y = S.altura(x, z) + alto; for (let t = 0.02; t < 0.985; t += 0.005) if (S.altura(x * t, z * t) > S.OLHO.y + (y - S.OLHO.y) * t) return false; return true; };
  for (const L of S.LUZES) assert.ok(livre(L.x, L.z, 3), `luz ${L.x}`); for (const c of S.CAMINHOS) { let ruim = 0; for (const [x, z] of c) if (!livre(x, z, 3.5)) ruim++; assert.ok(ruim / c.length < 0.04, `escondido ${ruim} de ${c.length}`); }
});
test('serra: o círculo da ajuda em cima do robô quer dizer acerto, com vento e andando', () => {
  const E = S.criarPartida(6); for (let i = 0; i < 60 * 4; i++) S.passo(E, 1 / 60); const r = E.robos[0]; r.falta = 999; r.para = 0; for (let i = 0; i < 60; i++) S.passo(E, 1 / 60); const d = S.mirarEm(E, r); const { p, r: q } = S.ajuda(E, d); assert.equal(q, r);
  const alvo = { x: r.x, y: r.y + r.T.alto * 0.6, z: r.z }; assert.ok(Math.hypot(p.x - alvo.x, p.y - alvo.y, p.z - alvo.z) < 2); S.atirar(E, d); for (let i = 0; i < 60 * 4 && !E.acertos; i++) S.passo(E, 1 / 60); assert.equal(E.acertos, 1);
});
test('serra: Casca-dura aguenta um acerto no corpo, mas não na luz', () => {
  for (const luz of [false, true]) { const E = S.criarPartida(5); S.passo(E, 1.1); const r = E.robos[0]; r.para = 99; for (let i = 0; i < 30; i++) S.passo(E, 1 / 60); r.rumo = Math.atan2(-r.x, -r.z); S.atirar(E, luz ? S.mirarEm(E, r, true) : { ...S.mirarEm(E, r), y: S.mirarEm(E, r).y - r.T.alto * 0.2 }); for (let i = 0; i < 60 * 3; i++) S.passo(E, 1 / 60); assert.equal(E.naLuz, luz ? 1 : 0); assert.equal(r.estado === 'dorme', luz); }
});
test('serra: dados guardados resistem a lixo, juntam o melhor e pagam cada estrela uma vez', () => {
  assert.deepEqual(S.normalizarDados({ estrelas: [9, 'a', -1], robos: 'x', ajuda: 0 }).estrelas.slice(0, 3), [3, 0, 0]); const d = S.normalizarDados(null); assert.equal(S.liberada(d, 1), false);
  const E = jogar(0, 0.002); const p = S.fechar(d, E); assert.equal(p.moedas, 22); assert.equal(S.fechar(d, E).moedas, 4); assert.equal(S.liberada(d, 1), true); assert.equal(S.mesclarDados(d, null).estrelas[0], 3);
});
