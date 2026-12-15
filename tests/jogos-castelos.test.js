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
  const d = c.normalizarDados({ estoque: { fogo: -3, tinta: 2.7, xx: 5 }, cenario: 'marte', terreno: 'lua', desafios: { 1: 3, 2: 9, abc: 1 } });
  assert.deepEqual(d, { estoque: { fogo: 0, tripla: 0, gigante: 0, tinta: 2 }, cenario: 'sortear', terreno: 'sortear', desafios: { 1: 3, 2: 3 } });
  const m = c.mesclarDados({ estoque: { fogo: 1 }, desafios: { 1: 2 }, cenario: 'noite', terreno: 'montanhas' }, { estoque: { fogo: 3, gigante: 1 }, desafios: { 1: 1, 2: 2 }, terreno: 'colinas' });
  assert.deepEqual(m, { estoque: { fogo: 3, tripla: 0, gigante: 1, tinta: 0 }, cenario: 'noite', terreno: 'montanhas', desafios: { 1: 2, 2: 2 } });
  assert.equal(c.normalizarDados({ terreno: 'montanha-vale' }).terreno, 'montanha-vale');
  assert.equal(c.escolherTerreno('desfiladeiro'), 'desfiladeiro');
  const sorteados = new Set(Array.from({ length: 60 }, (_, k) => c.escolherTerreno('sortear', c.semente(k + 1))));
  assert.equal(sorteados.size, c.TERRENOS.length, 'sortear passa por todos os terrenos');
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
  m.set('mesa-de-jogos', JSON.stringify({ castelos: { estoque: { fogo: 2 }, desafios: { 1: 3 }, terreno: 'colinas' }, desconhecida: 1 }));
  const d = await import('../jogos/src/dados.js?castelos=1');
  assert.equal(d.prefs.castelos.estoque.fogo, 2);
  assert.equal(d.prefs.desconhecida, undefined);
  const copia = d.montarCopia([]);
  assert.equal(copia.castelos.desafios[1], 3);
  assert.equal(copia.castelos.terreno, 'colinas', 'o terreno escolhido vai na cópia');
  d.prefs.castelos = { estoque: { fogo: 0, gigante: 1 }, desafios: {} };
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.equal(d.prefs.castelos.estoque.fogo, 2);
  assert.equal(d.prefs.castelos.estoque.gigante, 1);
  assert.equal(d.prefs.castelos.desafios[1], 3);
  assert.equal(c.normalizarDados(d.prefs.castelos).terreno, 'colinas');
});

// ---------- Terrenos ----------
const IDS = () => c.TERRENOS.map((t) => t.id);
const terrenosTodos = () => IDS().flatMap((id) => (id === 'montanha-vale' ? ['voce', 'robo'].map((alto) => c.gerarTerreno(id, { alto })) : [c.gerarTerreno(id)]));

test('terrenos: cada castelo fica num platô plano, na altura da sua base; o vale fica no meio', () => {
  const esperado = { planicie: [0, 0], montanhas: [c.ALTURA_MONTANHA, c.ALTURA_MONTANHA], colinas: [3.4, 3.4], desfiladeiro: [0, 0] };
  for (const t of terrenosTodos()) {
    if (esperado[t.id]) assert.deepEqual([t.base.voce, t.base.robo], esperado[t.id], t.id);
    // o perfil vai da esquerda para a direita
    for (let k = 1; k < t.perfil.length; k++) assert.ok(t.perfil[k][0] >= t.perfil[k - 1][0], `${t.id}: perfil em ordem`);
    for (const lado of ['voce', 'robo']) {
      // do fundo do castelo até a frente do canhão o chão é plano, na base
      for (let u = -8; u <= 7.2; u += 0.4) assert.ok(Math.abs(c.alturaDoChao(t, c.xDe(lado, u)) - t.base[lado]) < 1e-9, `${t.id}/${lado}: platô em u=${u}`);
      const k = c.gerarCastelo(lado, 'fortaleza', t);
      const minY = Math.min(...k.blocos.map((b) => b.y - b.h / 2));
      assert.ok(Math.abs(minY - t.base[lado]) < 1e-9, `${t.id}/${lado}: castelo apoiado no platô`);
      assert.equal(k.coroa.base, t.base[lado]);
    }
    // o meio do vale é o ponto mais baixo da faixa entre os castelos
    const meio = c.alturaDoChao(t, 0);
    for (let x = -c.BORDA; x <= c.BORDA; x += 0.25) assert.ok(c.alturaDoChao(t, x) >= meio - 1e-9);
    assert.equal(t.fundo, Math.min(...t.perfil.map((q) => q[1])));
  }
  // montanha × vale: um lá em cima, o outro embaixo
  const mv = c.gerarTerreno('montanha-vale', { alto: 'voce' });
  assert.deepEqual([mv.base.voce, mv.base.robo], [c.ALTURA_ALTO, 0]);
  assert.equal(mv.alto, 'voce');
  assert.equal(c.gerarTerreno('xyz').id, 'planicie');
  // as encostas são inclinadas (a bola para ali) e o desfiladeiro é bem fundo
  assert.ok(Math.abs(c.inclinacao(c.gerarTerreno('montanhas'), -2.6)) > 1);
  assert.ok(Math.abs(c.inclinacao(c.gerarTerreno('montanhas'), 4.4)) > 1);
  assert.ok(Math.abs(c.inclinacao(c.gerarTerreno('colinas'), -3.2)) > 0.5);
  assert.ok(c.alturaDoChao(c.gerarTerreno('desfiladeiro'), 0) <= -10);
});

test('coroa: a regra mede a partir da base do castelo, também no alto da montanha', () => {
  const t = c.gerarTerreno('montanha-vale', { alto: 'robo' });
  const alto = c.gerarCastelo('robo', 'classico', t).coroa;
  const baixo = c.gerarCastelo('voce', 'classico', t).coroa;
  assert.ok(alto.y > baixo.y + 7);
  // a mesma queda relativa vale lá em cima e embaixo
  for (const k of [alto, baixo]) {
    const h = k.y - k.base;
    assert.equal(c.coroaCaiu({ ...k, y: k.base + h * 0.7 }, k, k.lado), false, 'tombou um pouco: ainda não');
    assert.equal(c.coroaCaiu({ ...k, y: k.base + h * 0.5 }, k, k.lado), true, 'caiu para a metade de baixo');
    assert.equal(c.coroaCaiu({ ...k, y: k.base + 0.25 }, k, k.lado), true, 'no chão do platô');
  }
  // lá no alto, cair para "metade da altura contada do vale" ainda está em cima do castelo: não conta
  assert.equal(c.coroaCaiu({ ...alto, y: alto.y * 0.6 }, alto, 'robo'), true);
  assert.equal(c.coroaCaiu({ ...alto, y: alto.base + (alto.y - alto.base) * 0.6 }, alto, 'robo'), false);
  // rolou morro abaixo: caiu
  assert.equal(c.coroaCaiu({ ...alto, x: c.BORDA - 1, y: 2 }, alto, 'robo'), true);
});

test('tiro com desnível: sai da altura do canhão e a trajetória para no morro', () => {
  const t = c.gerarTerreno('montanhas');
  const o = c.origemDoTiro('voce', 45, t);
  assert.ok(Math.abs(o.y - (c.ALTURA_MONTANHA + c.CANHAO_ALTURA + Math.sin(Math.PI / 4) * c.CANO)) < 1e-9);
  // de cima para baixo: o mesmo tiro chega mais longe que na planície
  const v = c.velocidadeDe('voce', 45, 12);
  const noPlano = c.trajetoria(c.origemDoTiro('voce', 45), v, 0, { tMax: 8, chao: c.PLANO }).at(-1);
  const deCima = c.trajetoria(o, v, 0, { tMax: 8, chao: c.gerarTerreno('montanha-vale', { alto: 'voce' }) }).at(-1);
  assert.ok(deCima.x > noPlano.x + 3, `de cima vai mais longe (${deCima.x.toFixed(1)} > ${noPlano.x.toFixed(1)})`);
  // tiro baixo nas colinas bate na encosta do outro morro, bem abaixo do castelo
  const col = c.gerarTerreno('colinas');
  const baixo = c.trajetoria(c.origemDoTiro('voce', 15, col), c.velocidadeDe('voce', 15, 9), 0, { tMax: 8, chao: col }).at(-1);
  assert.ok(baixo.x > 0.7 && baixo.x < c.BORDA && Math.abs(baixo.y - c.alturaDoChao(col, baixo.x)) < 0.3, `parou na encosta (${baixo.x.toFixed(2)}, ${baixo.y.toFixed(2)})`);
  assert.ok(Math.abs(c.inclinacao(col, baixo.x)) > 0.35);
  assert.equal(c.caminhoLivre('voce', 15, 9, c.gerarCastelo('robo', 'classico', col).coroa, 0, col), false);
  // a linha pontilhada também para no morro
  const pts = c.pontosDeMira('facil', 15, 9, 0, 'voce', col);
  assert.ok(pts.at(-1).y >= c.alturaDoChao(col, pts.at(-1).x) - 0.4);
  // de baixo para cima precisa de mais força, mas dá
  const mv = c.gerarTerreno('montanha-vale', { alto: 'robo' });
  const alvo = c.gerarCastelo('robo', 'classico', mv).coroa;
  const vCima = c.velocidadePara('voce', 58, alvo, 0, mv); const vPlano = c.velocidadePara('voce', 58, c.gerarCastelo('robo', 'classico').coroa, 0);
  assert.ok(vCima > vPlano + 1.5 && vCima < c.VMAX);
});

test('terrenos: sempre existe um tiro que passa por cima dos morros e acerta a coroa, mesmo com vento forte contra', () => {
  for (const t of terrenosTodos()) {
    for (const lado of ['voce', 'robo']) {
      const outro = lado === 'voce' ? 'robo' : 'voce';
      for (const variante of ['classico', 'alto', 'fortaleza']) {
        const alvo = c.gerarCastelo(outro, variante, t).coroa;
        for (const ax of [-2.4, 0, 2.4]) {
          let ok = false;
          for (let a = 15; a <= 80 && !ok; a += 1) {
            const v = c.velocidadePara(lado, a, alvo, ax, t);
            ok = v !== null && c.caminhoLivre(lado, a, v, alvo, ax, t) && c.erroDoTiro(lado, a, v, alvo, ax, t) < 0.2;
          }
          assert.ok(ok, `${t.id}${t.alto ? `(alto ${t.alto})` : ''}: ${lado} → ${variante}, vento ${ax}`);
        }
      }
    }
  }
});

test('robô: em cada terreno a mira passa por cima do morro e a precisão segue o nível', () => {
  for (const t of terrenosTodos()) {
    const alvo = c.gerarCastelo('voce', 'classico', t).coroa;
    const media = (nivel) => {
      const rng = c.semente(42);
      let soma = 0; let livres = 0;
      for (let k = 0; k < 120; k++) {
        const m = c.mirarRobo({ alvo, ax: 1.2, nivel, rng, terreno: t });
        soma += c.erroDoTiro('robo', m.angulo, m.v, alvo, 1.2, t);
        if (c.caminhoLivre('robo', m.exato.angulo, m.exato.v, alvo, 1.2 * c.MIRA[nivel].vento, t)) livres++;
      }
      assert.equal(livres, 120, `${t.id}/${nivel}: a mira sem tremer sempre passa por cima`);
      return soma / 120;
    };
    const [f, m, d] = [media('facil'), media('medio'), media('dificil')];
    const nome = `${t.id}${t.alto ? `(alto ${t.alto})` : ''}`;
    assert.ok(f > m && m > d, `${nome}: fácil ${f.toFixed(2)} > médio ${m.toFixed(2)} > difícil ${d.toFixed(2)}`);
    assert.ok(d < 1.2, `${nome}: difícil passa bem perto (${d.toFixed(2)})`);
    assert.ok(f > 1.5, `${nome}: fácil erra bastante (${f.toFixed(2)})`);
  }
});

test('partida: guarda o terreno; no Montanha × Vale quem fica embaixo ganha munição extra', () => {
  const p = c.novaPartida({ nivel: 'medio', terreno: 'montanhas', rng: c.semente(1) });
  assert.equal(p.terreno, 'montanhas');
  assert.equal(p.alto, null);
  assert.deepEqual(c.terrenoDaPartida(p).base, { voce: c.ALTURA_MONTANHA, robo: c.ALTURA_MONTANHA });
  const vistos = new Set();
  for (let k = 0; k < 40; k++) {
    const q = c.novaPartida({ nivel: 'facil', terreno: 'montanha-vale', rng: c.semente(k + 3) });
    vistos.add(q.alto);
    const baixo = q.alto === 'voce' ? 'robo' : 'voce';
    assert.equal(q.gratis[baixo].fogo, 2); assert.equal(q.gratis[baixo].gigante, 2);
    assert.equal(q.gratis[q.alto].fogo, 1); assert.equal(q.gratis[q.alto].gigante, 1);
    assert.equal(c.terrenoDaPartida(q).base[q.alto], c.ALTURA_ALTO);
  }
  assert.equal(vistos.size, 2, 'às vezes você fica no alto, às vezes o robô');
  const s = c.novaPartida({ terreno: 'sortear', rng: c.semente(5) });
  assert.ok(IDS().includes(s.terreno));
});

test('desafios: doze fases, várias com terrenos novos, e todas dá para vencer', () => {
  assert.equal(c.FASES.length, 12);
  c.FASES.forEach((f, k) => assert.equal(f.n, k + 1));
  const usados = new Set(c.FASES.map((f) => f.terreno ?? 'planicie'));
  for (const id of IDS()) assert.ok(usados.has(id), `alguma fase usa ${id}`);
  for (const f of c.FASES) {
    const p = c.novaPartida({ modo: 'desafio', fase: f.n, rng: c.semente(f.n) });
    assert.equal(p.terreno, f.terreno ?? 'planicie');
    const t = c.terrenoDaPartida(p);
    if (f.terreno === 'montanha-vale') assert.equal(t.alto, f.alto);
    const alvo = c.gerarCastelo('robo', f.castelo, t).coroa;
    const ax = -(f.vento ?? 0) * c.VENTO_PASSO; // o pior vento: contra
    let ok = false;
    for (let a = 15; a <= 80 && !ok; a++) { const v = c.velocidadePara('voce', a, alvo, ax, t); ok = v !== null && c.caminhoLivre('voce', a, v, alvo, ax, t); }
    assert.ok(ok, `fase ${f.n} dá para acertar`);
  }
  const fase10 = c.novaPartida({ modo: 'desafio', fase: 10 });
  assert.equal(fase10.gratis.voce.fogo, 1, 'nos desafios a munição é só a da fase');
});
