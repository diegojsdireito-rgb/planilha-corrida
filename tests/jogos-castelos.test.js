import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../jogos/src/castelos.js';

const sobrepoe = (a, b) => a.forma === 'caixa' && b.forma === 'caixa'
  && Math.abs(a.x - b.x) * 2 < a.w + b.w - 1e-6
  && Math.abs(a.y - b.y) * 2 < a.h + b.h - 1e-6
  && Math.abs(a.z - b.z) * 2 < a.d + b.d - 1e-6;

test('castelos: todas as variantes cabem no limite de blocos e nenhum bloco entra no outro', () => {
  for (const v of Object.keys(c.VARIANTES)) {
    for (const lado of ['voce', 'robo']) {
      const k = c.gerarCastelo(lado, v);
      assert.ok(k.blocos.length <= c.LIMITE_BLOCOS, `${v}: ${k.blocos.length} blocos`);
      assert.ok(k.blocos.length >= 20);
      for (let i = 0; i < k.blocos.length; i++) {
        for (let j = i + 1; j < k.blocos.length; j++) assert.ok(!sobrepoe(k.blocos[i], k.blocos[j]), `${v}: ${i} e ${j} se sobrepõem`);
      }
    }
  }
  // os dois castelos de uma partida juntos ficam abaixo de 250 corpos
  assert.ok(c.gerarCastelo('voce', 'fortaleza').blocos.length * 2 + 2 <= 250);
});

test('castelos: cada bloco está apoiado no chão ou em cima de outro', () => {
  for (const v of Object.keys(c.VARIANTES)) {
    const k = c.gerarCastelo('robo', v);
    for (const b of k.blocos) {
      const base = b.y - b.h / 2;
      if (Math.abs(base) < 1e-6) continue;
      const apoio = k.blocos.some((o) => o !== b && o.forma === 'caixa' && Math.abs(o.y + o.h / 2 - base) < 1e-6
        && Math.abs(o.x - b.x) * 2 < o.w + b.w && Math.abs(o.z - b.z) * 2 < o.d + b.d);
      assert.ok(apoio, `${v}: bloco ${b.id} (${b.tipo}) flutuando`);
    }
    // a coroa fica em cima da almofada, no alto do castelo
    const almofada = k.blocos.find((b) => b.tipo === 'almofada');
    assert.ok(Math.abs(almofada.y + almofada.h / 2 - (k.coroa.y - k.coroa.h / 2)) < 1e-6);
    assert.ok(k.coroa.y > 3);
  }
});

test('castelos: o castelo do robô é o espelho do seu', () => {
  const a = c.gerarCastelo('voce', 'muralha');
  const b = c.gerarCastelo('robo', 'muralha');
  assert.equal(a.blocos.length, b.blocos.length);
  a.blocos.forEach((x, k) => {
    assert.ok(Math.abs(x.x + b.blocos[k].x) < 1e-9);
    assert.equal(x.y, b.blocos[k].y);
    assert.equal(x.tipo, b.blocos[k].tipo);
  });
  assert.ok(a.coroa.x < 0 && b.coroa.x > 0);
  // o canhão fica na frente do castelo, virado para o vale
  assert.ok(c.xDe('voce', c.CANHAO_U) > c.centroDe('voce'));
  assert.ok(c.xDe('robo', c.CANHAO_U) < c.centroDe('robo'));
});

test('coroa: cai quando desce abaixo da parte de baixo do castelo ou sai dele', () => {
  const k = c.gerarCastelo('robo', 'classico');
  const ini = k.coroa;
  assert.equal(c.coroaCaiu({ ...ini }, ini, 'robo'), false);
  assert.equal(c.coroaCaiu({ ...ini, y: ini.y * 0.7 }, ini, 'robo'), false, 'tombou um pouco: ainda não');
  assert.equal(c.coroaCaiu({ ...ini, y: ini.y * 0.5 }, ini, 'robo'), true);
  assert.equal(c.coroaCaiu({ ...ini, y: 0.25 }, ini, 'robo'), true, 'no chão');
  assert.equal(c.coroaCaiu({ ...ini, x: ini.x + 5 }, ini, 'robo'), true, 'voou para fora do castelo');
  assert.equal(c.coroaCaiu({ ...ini, z: 6 }, ini, 'robo'), true);
});

test('resultado do tiro: quem derruba a coroa do outro vence; as duas juntas, vence quem atirou', () => {
  assert.equal(c.resultadoDoTiro({ caiuRobo: true, quem: 'voce' }), 'vitoria');
  assert.equal(c.resultadoDoTiro({ caiuVoce: true, quem: 'robo' }), 'derrota');
  assert.equal(c.resultadoDoTiro({ caiuVoce: true, caiuRobo: true, quem: 'voce' }), 'vitoria');
  assert.equal(c.resultadoDoTiro({ caiuVoce: true, caiuRobo: true, quem: 'robo' }), 'derrota');
  assert.equal(c.resultadoDoTiro({ quem: 'voce' }), null);
});

test('vento: muda a cada turno, com força limitada pelo nível', () => {
  const rng = c.semente(7);
  for (const n of c.NIVEIS) {
    const vistos = new Set();
    for (let k = 0; k < 200; k++) {
      const v = c.sortearVento(n, rng);
      assert.ok(v.forca >= 0 && v.forca <= c.VENTO_MAX[n]);
      assert.equal(v.ax, v.forca * v.sentido * c.VENTO_PASSO);
      vistos.add(v.ax);
    }
    assert.ok(vistos.size >= c.VENTO_MAX[n] * 2, `${n}: vento variado`);
  }
  let p = c.novaPartida({ nivel: 'dificil', rng: c.semente(3) });
  const ventos = new Set();
  for (let k = 0; k < 10; k++) { p = c.depoisDoTiro(p, {}, c.semente(k + 10)); ventos.add(p.vento.ax); }
  assert.ok(ventos.size > 2);
});

test('estilingue: puxar para trás e para baixo atira para a frente e para cima', () => {
  const a = c.lancamentoDoPuxao(-80, 80, 160);
  assert.ok(Math.abs(a.angulo - 45) < 1e-9);
  assert.ok(Math.abs(a.forca - Math.SQRT2 / 2) < 1e-9);
  assert.ok(a.v > c.VMIN && a.v < c.VMAX);
  assert.equal(c.lancamentoDoPuxao(3, 4), null, 'puxão curtinho cancela');
  assert.equal(c.lancamentoDoPuxao(-400, 0).forca, 1);
  assert.equal(c.lancamentoDoPuxao(-100, -50).angulo, c.ANG_MIN, 'puxar para cima atira rasante');
  assert.equal(c.lancamentoDoPuxao(100, 100).angulo, c.ANG_MAX, 'puxar para a frente atira bem alto');
  // a bola do seu canhão vai para a direita (para o robô) e a do robô para a esquerda
  assert.ok(c.velocidadeDe('voce', 45, 10).vx > 0);
  assert.ok(c.velocidadeDe('robo', 45, 10).vx < 0);
});

test('trajetória: é a parábola com gravidade e vento', () => {
  const pts = c.trajetoria({ x: 0, y: 0 }, { vx: 10, vy: 10 }, 0, { tMax: 3, chao: -100 });
  const t = pts[60].t;
  assert.ok(Math.abs(pts[60].x - 10 * t) < 1e-9);
  assert.ok(Math.abs(pts[60].y - (10 * t - 0.5 * c.G * t * t)) < 0.1);
  const comVento = c.trajetoria({ x: 0, y: 0 }, { vx: 10, vy: 10 }, 2, { tMax: 1, chao: -100 });
  assert.ok(comVento.at(-1).x > 10.9, 'vento a favor leva mais longe');
  // a linha da mira é mais longa no fácil
  const f = c.pontosDeMira('facil', 45, 15, 0); const d = c.pontosDeMira('dificil', 45, 15, 0);
  assert.ok(f.length > d.length * 2);
});

test('robô: sem ruído, a mira passa pela coroa; o difícil erra menos que o fácil', () => {
  const alvo = c.gerarCastelo('voce', 'classico').coroa;
  for (const ax of [-2.4, 0, 1.8]) {
    for (const ang of [30, 45, 60]) {
      const v = c.velocidadePara('robo', ang, alvo, ax);
      assert.ok(v, `ângulo ${ang}, vento ${ax}`);
      assert.ok(c.erroDoTiro('robo', ang, v, alvo, ax) < 0.15);
    }
  }
  const media = (nivel) => {
    const rng = c.semente(42);
    let soma = 0;
    for (let k = 0; k < 150; k++) {
      const m = c.mirarRobo({ alvo, ax: 1.2, nivel, rng });
      soma += c.erroDoTiro('robo', m.angulo, m.v, alvo, 1.2);
    }
    return soma / 150;
  };
  const [f, m, d] = [media('facil'), media('medio'), media('dificil')];
  assert.ok(f > m && m > d, `fácil ${f.toFixed(2)} > médio ${m.toFixed(2)} > difícil ${d.toFixed(2)}`);
  assert.ok(d < 1.1, 'difícil passa bem perto');
  assert.ok(f > 1.5, 'fácil erra bastante');
});

test('munições: grátis primeiro, depois as compradas; a bola normal nunca acaba', () => {
  const dados = c.normalizarDados({ estoque: { fogo: 2 } });
  let p = c.novaPartida({ nivel: 'medio', rng: c.semente(1) });
  assert.equal(c.disponivel(p, dados, 'voce', 'normal'), Infinity);
  assert.equal(c.disponivel(p, dados, 'voce', 'fogo'), 3);
  let r = c.gastarMunicao(p, dados, 'voce', 'fogo');
  assert.equal(r.de, 'gratis');
  assert.equal(r.dados.estoque.fogo, 2);
  p = r.partida;
  r = c.gastarMunicao(p, r.dados, 'voce', 'fogo');
  assert.equal(r.de, 'estoque');
  assert.equal(r.dados.estoque.fogo, 1);
  assert.equal(c.disponivel(r.partida, r.dados, 'voce', 'fogo'), 1);
  assert.equal(c.disponivel(r.partida, r.dados, 'voce', 'tinta'), 1);
  const sem = c.gastarMunicao(r.partida, c.normalizarDados({}), 'voce', 'fogo');
  assert.ok(sem.erro);
  // o robô só tem as grátis
  assert.equal(c.disponivel(p, dados, 'robo', 'fogo'), 1);
  const rr = c.gastarMunicao(p, dados, 'robo', 'gigante');
  assert.equal(c.disponivel(rr.partida, dados, 'robo', 'gigante'), 0);
});

test('munições: comprar com as moedas do app', () => {
  const r = c.comprarMunicao({ moedas: 40, skate: 'x' }, null, 'tripla');
  assert.equal(r.carteira.moedas, 20);
  assert.equal(r.carteira.skate, 'x', 'o resto da carteira fica igual');
  assert.equal(r.dados.estoque.tripla, 1);
  assert.ok(c.comprarMunicao({ moedas: 5 }, null, 'gigante').erro);
  assert.ok(c.comprarMunicao({ moedas: 500 }, null, 'normal').erro);
});

test('dados guardados: normaliza lixo e mescla com a cópia de segurança', () => {
  const d = c.normalizarDados({ estoque: { fogo: -3, tinta: 2.7, xx: 5 }, cenario: 'marte', desafios: { 1: 3, 2: 9, abc: 1 } });
  assert.deepEqual(d, { estoque: { fogo: 0, tripla: 0, gigante: 0, tinta: 2 }, cenario: 'sortear', desafios: { 1: 3, 2: 3 } });
  const m = c.mesclarDados({ estoque: { fogo: 1 }, desafios: { 1: 2 }, cenario: 'noite' }, { estoque: { fogo: 3, gigante: 1 }, desafios: { 1: 1, 2: 2 } });
  assert.deepEqual(m, { estoque: { fogo: 3, tripla: 0, gigante: 1, tinta: 0 }, cenario: 'noite', desafios: { 1: 2, 2: 2 } });
  assert.equal(c.escolherCenario('noite'), 'noite');
  assert.ok(['dia', 'tarde', 'noite'].includes(c.escolherCenario('sortear', c.semente(2))));
});

test('partida contra o robô: vez alternada, moedas por nível, empate no limite de turnos', () => {
  let p = c.novaPartida({ nivel: 'facil', roboComeca: true, rng: c.semente(5) });
  assert.equal(p.vez, 'robo');
  p = c.depoisDoTiro(p, {});
  assert.equal(p.vez, 'voce');
  assert.equal(p.turno, 2);
  const v = c.depoisDoTiro(p, { caiuRobo: true });
  assert.deepEqual(v.fim, { resultado: 'vitoria' });
  assert.deepEqual([c.moedasPorVitoria('facil'), c.moedasPorVitoria('medio'), c.moedasPorVitoria('dificil')], [20, 35, 50]);
  let q = c.novaPartida({ nivel: 'medio', rng: c.semente(9) });
  for (let k = 0; k < c.LIMITE_TURNOS && !q.fim; k++) q = c.depoisDoTiro(q, {});
  assert.deepEqual(q.fim, { resultado: 'empate' });
  assert.equal(q.tiros.voce + q.tiros.robo, c.LIMITE_TURNOS);
});

test('desafios: poucas bolas, estrelas pelas que sobram, fases liberadas em ordem e moedas só das estrelas novas', () => {
  let p = c.novaPartida({ modo: 'desafio', fase: 5, rng: c.semente(1) });
  assert.equal(p.bolas, 5);
  assert.equal(p.vez, 'voce');
  assert.equal(c.disponivel(p, { estoque: { gigante: 9 } }, 'voce', 'gigante'), 0, 'nos desafios só valem os extras da fase');
  assert.equal(c.disponivel(p, null, 'voce', 'fogo'), 1);
  p = c.depoisDoTiro(p, {});
  p = c.depoisDoTiro(p, {});
  assert.equal(p.vez, 'voce');
  const fim = c.depoisDoTiro(p, { caiuRobo: true });
  assert.deepEqual(fim.fim, { resultado: 'vitoria', estrelas: 3 });
  assert.equal(c.estrelasDesafio(1), 2);
  assert.equal(c.estrelasDesafio(0), 1);
  let q = c.novaPartida({ modo: 'desafio', fase: 6 });
  for (let k = 0; k < 4; k++) q = c.depoisDoTiro(q, {});
  assert.equal(q.fim.resultado, 'derrota');

  let dados = c.normalizarDados(null);
  assert.ok(c.faseLiberada(dados, 1));
  assert.ok(!c.faseLiberada(dados, 2));
  let r = c.registrarDesafio(dados, 1, 2);
  assert.equal(r.moedas, 20);
  dados = r.dados;
  assert.ok(c.faseLiberada(dados, 2));
  r = c.registrarDesafio(dados, 1, 3);
  assert.equal(r.moedas, 10, 'só a estrela nova paga');
  r = c.registrarDesafio(r.dados, 1, 1);
  assert.equal(r.moedas, 0);
  assert.equal(r.dados.desafios[1], 3, 'fica a melhor');
  assert.equal(c.totalEstrelas(r.dados), 3);
});

test('robô: às vezes usa as bolas especiais que tem', () => {
  const p = c.novaPartida({ nivel: 'dificil', rng: c.semente(1) });
  const rng = c.semente(11);
  const usados = new Set();
  for (let k = 0; k < 100; k++) usados.add(c.escolherMunicaoRobo(p, rng));
  assert.ok(usados.has('normal') && usados.size > 2);
  const sem = { ...p, gratis: { ...p.gratis, robo: { fogo: 0, tripla: 0, gigante: 0, tinta: 0 } } };
  for (let k = 0; k < 20; k++) assert.equal(c.escolherMunicaoRobo(sem, rng), 'normal');
});

test('dados.js: a chave nova do jogo fica guardada e vai na cópia de segurança', async () => {
  const m = new Map();
  globalThis.localStorage = {
    get length() { return m.size; }, key: (k) => [...m.keys()][k] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
  };
  m.set('mesa-de-jogos', JSON.stringify({ castelos: { estoque: { fogo: 2 }, desafios: { 1: 3 } }, desconhecida: 1 }));
  const d = await import('../jogos/src/dados.js?castelos=1');
  assert.equal(d.prefs.castelos.estoque.fogo, 2);
  assert.equal(d.prefs.desconhecida, undefined);
  const copia = d.montarCopia([]);
  assert.equal(copia.castelos.desafios[1], 3);
  d.prefs.castelos = { estoque: { fogo: 0, gigante: 1 }, desafios: {} };
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.equal(d.prefs.castelos.estoque.fogo, 2);
  assert.equal(d.prefs.castelos.estoque.gigante, 1);
  assert.equal(d.prefs.castelos.desafios[1], 3);
});
