import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../jogos/src/castelos.js';

const sobrepoe = (a, b) => a.forma === 'caixa' && b.forma === 'caixa'
  && Math.abs(a.x - b.x) * 2 < a.w + b.w - 1e-6
  && Math.abs(a.y - b.y) * 2 < a.h + b.h - 1e-6
  && Math.abs(a.z - b.z) * 2 < a.d + b.d - 1e-6;

test('castelos: pelo menos seis plantas, todas no limite de corpos, e nenhum bloco entra no outro', () => {
  const nomes = Object.keys(c.VARIANTES);
  assert.ok(nomes.length >= 6);
  const contas = [];
  for (const v of nomes) {
    for (const lado of ['voce', 'robo']) {
      const k = c.gerarCastelo(lado, v);
      assert.ok(k.blocos.length <= c.LIMITE_BLOCOS, `${v}: ${k.blocos.length} blocos`);
      assert.ok(k.blocos.length >= 20);
      for (let i = 0; i < k.blocos.length; i++) {
        for (let j = i + 1; j < k.blocos.length; j++) assert.ok(!sobrepoe(k.blocos[i], k.blocos[j]), `${v}: ${i} e ${j} se sobrepõem`);
      }
    }
    contas.push(c.gerarCastelo('voce', v).blocos.length);
  }
  // os dois maiores castelos juntos (mais as duas coroas) ficam dentro do limite da partida
  contas.sort((a, b) => b - a);
  assert.ok(contas[0] + contas[1] + 2 <= c.LIMITE_PARTIDA, `${contas[0]} + ${contas[1]}`);
  // castelos grandes e com profundidade: vão bem para trás e para os lados, não são uma parede fina
  for (const v of nomes.filter((x) => x !== 'pequeno')) {
    const m = c.medidasDoCastelo(c.gerarCastelo('voce', v));
    assert.ok(m.u1 - m.u0 > 7 && m.z1 - m.z0 > 5.5 && m.altura > 7.5, `${v}: ${JSON.stringify(m)}`);
  }
  // as plantas são diferentes umas das outras
  const formas = new Set(nomes.map((v) => c.gerarCastelo('voce', v).blocos.map((b) => `${b.tipo}${b.x.toFixed(1)}${b.y.toFixed(1)}${b.z.toFixed(1)}`).join()));
  assert.equal(formas.size, nomes.length);
});

test('castelos: detalhes sem física (janelas, ameias, estandartes, trepadeiras, lampiões, flâmulas) presos aos blocos', () => {
  for (const v of Object.keys(c.VARIANTES)) {
    const k = c.gerarCastelo('robo', v);
    const tipos = {};
    for (const b of k.blocos) {
      for (const e of b.enfeites) {
        tipos[e.tipo] = (tipos[e.tipo] ?? 0) + 1;
        // perto do bloco que o carrega
        assert.ok(Math.abs(e.dx) <= b.w / 2 + 1.2 && Math.abs(e.dz) <= b.d / 2 + 1.2 && Math.abs(e.dy) <= b.h / 2 + 1.6, `${v}: ${e.tipo} longe do bloco ${b.id}`);
        if (e.celula !== undefined) assert.ok(e.celula >= 4 && e.celula < 8, 'o robô usa os brasões dele');
      }
    }
    for (const t of ['janela', 'merlao', 'estandarte', 'lampiao', 'portao', 'flamula', 'mastro']) assert.ok(tipos[t] > 0, `${v}: tem ${t}`);
    assert.equal(k.enfeites, Object.values(tipos).reduce((a, b) => a + b, 0));
  }
  // o seu castelo usa os brasões do seu lado (estrela, coração, lua, trevo)
  for (const b of c.gerarCastelo('voce', 'fortaleza').blocos) for (const e of b.enfeites) if (e.celula !== undefined) assert.ok(e.celula < 4);
  assert.equal(c.EMBLEMAS.length, 8);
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
    // a coroa fica em cima da almofada, no ponto mais alto das pedras, na faixa do tiro (z = 0)
    const almofada = k.blocos.find((b) => b.tipo === 'almofada');
    assert.ok(Math.abs(almofada.y + almofada.h / 2 - (k.coroa.y - k.coroa.h / 2)) < 1e-6);
    assert.ok(Math.abs(almofada.x - k.coroa.x) < 1e-9 && k.coroa.z === 0);
    for (const b of k.blocos) if (b.forma === 'caixa') assert.ok(b.y + b.h / 2 <= k.coroa.y - k.coroa.h / 2 + 1e-6, `${v}: bloco ${b.id} acima da coroa`);
    // os telhados pontudos ficam fora da faixa do tiro (não escondem a coroa)
    for (const b of k.blocos) if (b.forma === 'cone') assert.ok(Math.abs(b.z) - b.d / 2 > 0.3, `${v}: telhado ${b.id} na faixa do tiro`);
    assert.ok(k.coroa.y > (v === 'pequeno' ? 5 : 7));
  }
});

test('castelos: o castelo do robô é o espelho do seu', () => {
  const a = c.gerarCastelo('voce', 'muralha');
  const b = c.gerarCastelo('robo', 'muralha');
  assert.equal(a.blocos.length, b.blocos.length);
  a.blocos.forEach((x, k) => {
    assert.ok(Math.abs(x.x + b.blocos[k].x) < 1e-9);
    assert.equal(x.y, b.blocos[k].y);
    assert.equal(x.z, b.blocos[k].z);
    assert.equal(x.tipo, b.blocos[k].tipo);
    x.enfeites.forEach((e, j) => { assert.ok(Math.abs(e.dx + b.blocos[k].enfeites[j].dx) < 1e-9); assert.equal(e.tipo, b.blocos[k].enfeites[j].tipo); });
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
  assert.equal(c.coroaCaiu({ ...ini, y: ini.y * 0.8 }, ini, 'robo'), false, 'tombou um pouco: ainda não');
  assert.equal(c.coroaCaiu({ ...ini, y: ini.y - 0.4, x: ini.x + 0.6 }, ini, 'robo'), false, 'escorregou na laje lá de cima');
  assert.equal(c.coroaCaiu({ ...ini, y: ini.y * 0.6 }, ini, 'robo'), true);
  assert.equal(c.coroaCaiu({ ...ini, y: 0.25 }, ini, 'robo'), true, 'no chão');
  assert.equal(c.coroaCaiu({ ...ini, x: c.centroDe('robo') + 8 }, ini, 'robo'), true, 'voou para fora do castelo');
  assert.equal(c.coroaCaiu({ ...ini, z: 8 }, ini, 'robo'), true);
  // caiu da laje para o patamar de baixo da torre de menagem: já conta
  const menagem = k.blocos.filter((b) => b.tipo === 'tijolo' && Math.abs(b.x - ini.x) < 1.5 && b.w + b.d > 3.5);
  const patamar = Math.max(...menagem.map((b) => b.y + b.h / 2));
  assert.equal(c.coroaCaiu({ ...ini, y: patamar + 0.25 }, ini, 'robo'), true, `caiu no patamar (${patamar})`);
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
    for (const ang of [40, 50, 60]) {
      const v = c.velocidadePara('robo', ang, alvo, ax);
      assert.ok(v, `ângulo ${ang}, vento ${ax}`);
      assert.ok(c.erroDoTiro('robo', ang, v, alvo, ax) < 0.2); // a trajetória é amostrada em pontos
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
    // o meio do vale é o ponto mais baixo da faixa entre os castelos (na Montanha no Meio, o mais alto)
    const meio = c.alturaDoChao(t, 0);
    const pico = t.id === 'pico';
    for (let x = -c.BORDA; x <= c.BORDA; x += 0.25) assert.ok(pico ? c.alturaDoChao(t, x) <= meio + 1e-9 : c.alturaDoChao(t, x) >= meio - 1e-9);
    if (pico) assert.ok(meio >= 9, 'a montanha do meio é alta');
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
    assert.equal(c.coroaCaiu({ ...k, y: k.base + h * 0.8 }, k, k.lado), false, 'tombou um pouco: ainda não');
    assert.equal(c.coroaCaiu({ ...k, y: k.base + h * 0.6 }, k, k.lado), true, 'caiu para baixo do alto do castelo');
    assert.equal(c.coroaCaiu({ ...k, y: k.base + 0.25 }, k, k.lado), true, 'no chão do platô');
  }
  // lá no alto, cair para "metade da altura contada do vale" ainda está em cima do castelo: não conta
  assert.equal(c.coroaCaiu({ ...alto, y: alto.y * 0.6 }, alto, 'robo'), true);
  assert.equal(c.coroaCaiu({ ...alto, y: alto.base + (alto.y - alto.base) * 0.8 }, alto, 'robo'), false);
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
  const baixo = c.trajetoria(c.origemDoTiro('voce', 15, col), c.velocidadeDe('voce', 15, 10), 0, { tMax: 8, chao: col }).at(-1);
  assert.ok(baixo.x > 0.7 && baixo.x < c.BORDA && Math.abs(baixo.y - c.alturaDoChao(col, baixo.x)) < 0.3, `parou na encosta (${baixo.x.toFixed(2)}, ${baixo.y.toFixed(2)})`);
  assert.ok(Math.abs(c.inclinacao(col, baixo.x)) > 0.35);
  assert.equal(c.caminhoLivre('voce', 15, 10, c.gerarCastelo('robo', 'classico', col).coroa, 0, col), false);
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

test('desafios: treze fases, várias com terrenos novos, e todas dá para vencer', () => {
  assert.equal(c.FASES.length, 13);
  c.FASES.forEach((f, k) => assert.equal(f.n, k + 1));
  const usados = new Set(c.FASES.map((f) => f.terreno ?? 'planicie'));
  for (const id of IDS()) assert.ok(usados.has(id), `alguma fase usa ${id}`);
  for (const f of c.FASES) {
    const p = c.novaPartida({ modo: 'desafio', fase: f.n, rng: c.semente(f.n) });
    assert.equal(p.terreno, f.terreno ?? 'planicie');
    const t = c.terrenoDaPartida(p);
    if (f.terreno === 'montanha-vale') assert.equal(t.alto, f.alto);
    const k = c.gerarCastelo('robo', f.castelo, t);
    const alvo = k.coroa; const obs = c.obstaculosDoCastelo(k);
    const ax = -(f.vento ?? 0) * c.VENTO_PASSO; // o pior vento: contra
    // dá para acertar a coroa em cheio, por cima dos morros e das torres da frente, com uma boa folga de ângulos
    let angulos = 0;
    for (let a = 15; a <= 80; a++) { const v = c.velocidadePara('voce', a, alvo, ax, t); if (v !== null && c.caminhoLivre('voce', a, v, alvo, ax, t, obs)) angulos++; }
    assert.ok(angulos >= 8, `fase ${f.n} dá para acertar (${angulos} ângulos)`);
  }
  const fase10 = c.novaPartida({ modo: 'desafio', fase: 10 });
  assert.equal(fase10.gratis.voce.fogo, 1, 'nos desafios a munição é só a da fase');
});

// ---------- Castelos grandes: platô, câmera, mira e física ----------
test('castelos: cada planta cabe no platô do seu lado em todos os terrenos, sem encostar no canhão', () => {
  for (const t of terrenosTodos()) {
    for (const lado of ['voce', 'robo']) {
      for (const v of Object.keys(c.VARIANTES)) {
        const k = c.gerarCastelo(lado, v, t);
        for (const b of k.blocos) {
          for (const x of [b.x - b.w / 2, b.x, b.x + b.w / 2]) assert.ok(Math.abs(c.alturaDoChao(t, x) - t.base[lado]) < 1e-9, `${t.id}/${lado}/${v}: bloco ${b.id} fora do platô`);
        }
        const m = c.medidasDoCastelo(k);
        assert.ok(m.u1 < c.CANHAO_U - 0.75 - 0.3, `${v}: a frente do castelo deixa lugar para o canhão`);
        assert.ok(c.xDe(lado, m.u0) !== undefined && Math.abs(c.alturaDoChao(t, c.xDe(lado, m.u0 - 0.8)) - t.base[lado]) < 1e-9, `${t.id}/${v}: sobra chão atrás do castelo para os guardinhas`);
      }
    }
  }
});

// raio do canhão até a câmera em diagonal atrás do seu castelo (a do celular em pé)
function bateNaCaixa(o, d, q) {
  let t0 = 0; let t1 = 300;
  for (let a = 0; a < 3; a++) {
    let ta = (q[a] - o[a]) / d[a]; let tb = (q[a + 3] - o[a]) / d[a];
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  return true;
}
test('câmera: do celular em pé dá para ver o seu canhão por cima do castelo', () => {
  for (const v of Object.keys(c.VARIANTES)) {
    const k = c.gerarCastelo('voce', v);
    const caixas = [];
    for (const b of k.blocos) {
      caixas.push([b.x - b.w / 2, b.y - b.h / 2, b.z - b.d / 2, b.x + b.w / 2, b.y + b.h / 2, b.z + b.d / 2]);
      for (const e of b.enfeites) if (e.tipo === 'merlao') caixas.push([b.x + e.dx - e.w / 2, b.y + e.dy - e.h / 2, b.z + e.dz - e.d / 2, b.x + e.dx + e.w / 2, b.y + e.dy + e.h / 2, b.z + e.dz + e.d / 2]);
    }
    for (const yaw of [58, 62, 66]) {
      const a = (yaw * Math.PI) / 180; const p = (34 * Math.PI) / 180;
      const d = [-Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)];
      // o cano e a boca do canhão
      for (const [u, y] of [[c.CANHAO_U, c.CANHAO_ALTURA + 0.3], [c.CANHAO_U + 0.9, c.CANHAO_ALTURA + 0.65]]) {
        const o = [c.xDe('voce', u), y, 0];
        assert.ok(!caixas.some((q) => bateNaCaixa(o, d, q)), `${v}, giro ${yaw}°: canhão escondido`);
      }
    }
  }
});

test('robô: por cima das torres da frente, a mira sem tremer chega na coroa', () => {
  for (const t of terrenosTodos()) {
    for (const v of ['classico', 'fortaleza', 'palacio', 'torres']) {
      const k = c.gerarCastelo('voce', v, t);
      const obs = c.obstaculosDoCastelo(k);
      const rng = c.semente(7);
      let livres = 0;
      for (let n = 0; n < 30; n++) {
        const ax = (n % 7 - 3) * 0.6;
        const m = c.mirarRobo({ alvo: k.coroa, ax, nivel: 'dificil', rng, terreno: t, obstaculos: obs });
        if (c.caminhoLivre('robo', m.exato.angulo, m.exato.v, k.coroa, ax, t, obs)) livres++;
        assert.ok(c.erroDoTiro('robo', m.exato.angulo, m.exato.v, k.coroa, ax, t) < 0.2, `${t.id}/${v}: a mira passa pela coroa`);
      }
      assert.equal(livres, 30, `${t.id}${t.alto ? `(alto ${t.alto})` : ''}/${v}: ${livres}/30 sem bater numa torre antes`);
    }
  }
  // a torre de menagem embaixo da coroa está na faixa do tiro (é nela que a bola bate quando passa baixo)
  const k = c.gerarCastelo('robo', 'classico');
  const obs = c.obstaculosDoCastelo(k);
  const meio = { x: k.coroa.x, y: k.coroa.y - 3 };
  assert.ok(obs.some((q) => meio.x > q.x0 && meio.x < q.x1 && meio.y > q.y0 && meio.y < q.y1), 'a torre de menagem está na faixa do tiro');
});

// A mesma física do jogo (cannon-es, com os ajustes de FISICA), sem a tela.
async function mundoDoCastelo(variante, terreno = null) {
  const CANNON = await import('../jogos/vendor/cannon-es.js');
  const F = c.FISICA;
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -c.G, 0), allowSleep: true });
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.solver.iterations = F.iteracoes;
  Object.assign(world.defaultContactMaterial, { friction: F.atrito, restitution: F.quique, contactEquationStiffness: F.rigidez, contactEquationRelaxation: F.relaxa });
  const chao = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane(), position: new CANNON.Vec3(0, terreno ? c.baseDe(terreno, 'robo') : 0, 0) });
  chao.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(chao);
  const k = c.gerarCastelo('robo', variante, terreno);
  const corpos = k.blocos.map((b) => {
    const shape = b.forma === 'cone' ? new CANNON.Cylinder(0.04, b.w / 2, b.h, 8) : new CANNON.Box(new CANNON.Vec3(b.w / 2, b.h / 2, b.d / 2));
    const body = new CANNON.Body({ mass: b.massa, shape, position: new CANNON.Vec3(b.x, b.y, b.z) });
    Object.assign(body, { sleepSpeedLimit: F.sonoVel, sleepTimeLimit: F.sonoTempo, linearDamping: F.amortece, angularDamping: F.amorteceGiro });
    world.addBody(body);
    return { body, b };
  });
  const kc = k.coroa;
  const coroa = new CANNON.Body({ mass: F.massaCoroa, shape: new CANNON.Box(new CANNON.Vec3(kc.w / 2, kc.h / 2, kc.d / 2)), position: new CANNON.Vec3(kc.x, kc.y, kc.z) });
  world.addBody(coroa);
  const bola = (alvo, angulo, tipo = 'normal') => {
    const m = c.MUNICOES[tipo];
    const v = c.velocidadePara('voce', angulo, alvo, 0, terreno);
    const o = c.origemDoTiro('voce', angulo, terreno); const vel = c.velocidadeDe('voce', angulo, v);
    world.addBody(new CANNON.Body({ mass: m.massa, shape: new CANNON.Sphere(m.raio), position: new CANNON.Vec3(o.x, o.y, 0), velocity: new CANNON.Vec3(vel.vx, vel.vy, 0) }));
  };
  const passos = (n) => { for (let i = 0; i < n; i++) world.step(c.DT); };
  return { k, corpos, coroa, bola, passos };
}

test('física: os castelos ficam de pé sozinhos (todos os blocos acordados, sem tiro nenhum)', async () => {
  for (const v of Object.keys(c.VARIANTES)) {
    const m = await mundoDoCastelo(v, v === 'fortaleza' ? c.gerarTerreno('montanhas') : null);
    m.passos(240);
    let pior = 0;
    for (const { body, b } of m.corpos) pior = Math.max(pior, Math.hypot(body.position.x - b.x, body.position.y - b.y, body.position.z - b.z));
    assert.ok(pior < 0.15, `${v}: um bloco andou ${pior.toFixed(3)} m sozinho`);
    assert.equal(c.coroaCaiu(m.coroa.position, m.k.coroa, 'robo'), false, `${v}: a coroa caiu sozinha`);
  }
});

test('física: bola de ferro em cheio na coroa derruba; na portaria, não', async () => {
  let caiu = 0; let total = 0;
  for (const v of Object.keys(c.VARIANTES)) {
    for (const ang of [45, 58]) {
      const m = await mundoDoCastelo(v);
      m.bola({ x: m.k.coroa.x, y: m.k.coroa.y }, ang);
      m.passos(300);
      total++;
      if (c.coroaCaiu(m.coroa.position, m.k.coroa, 'robo')) caiu++;
    }
    const f = await mundoDoCastelo(v);
    f.bola({ x: c.xDe('robo', 3.7), y: 1.2 }, 40);
    f.passos(300);
    assert.equal(c.coroaCaiu(f.coroa.position, f.k.coroa, 'robo'), false, `${v}: tiro fraco na frente não derruba a coroa`);
  }
  assert.ok(caiu >= total - 2, `acertar a coroa derruba (${caiu}/${total})`);
});
