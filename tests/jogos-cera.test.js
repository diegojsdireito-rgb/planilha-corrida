import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../jogos/src/cera.js';

const semente = (s = 1) => { let x = s; return () => { x = (x * 16807) % 2147483647; return x / 2147483647; }; };
const inteira = (cera, e = 0.04) => ({ c: cera, e, m: 'p', a: 0, h: -9 });

test('cera: todo squishy tem um contorno fechado, cabendo no quadrado de -1 a 1, com área de verdade', () => {
  assert.ok(c.SQUISHIES.length >= 8);
  assert.ok(c.SQUISHIES.filter((s) => s.preco === 0).length >= 3, 'alguns liberados de início');
  assert.ok(c.SQUISHIES.some((s) => s.preco > 0), 'outros comprados com moedas');
  for (const s of c.SQUISHIES) {
    const f = c.forma(s.id);
    assert.ok(f.pts.length >= 60, s.id);
    for (const [x, y] of f.pts) assert.ok(Math.abs(x) <= 1.0001 && Math.abs(y) <= 1.0001, `${s.id} fora do quadrado`);
    assert.ok(c.area(f.pts) > 1.5, `${s.id} muito pequeno`);
    assert.ok(c.dentroDoPoligono(f.pts, 0, 0), `${s.id}: o centro fica dentro`);
  }
});

test('cera: ceras básicas de graça e especiais (glitter, perolada, neon, brilha no escuro, arco-íris) à venda', () => {
  const efeitos = new Set(c.CERAS.map((x) => x.efeito).filter(Boolean));
  for (const e of ['glitter', 'perola', 'neon', 'brilha', 'arcoiris']) assert.ok(efeitos.has(e), e);
  assert.ok(c.CERAS.filter((x) => !x.preco).length >= 6);
  for (const x of c.CERAS) if (x.efeito) assert.ok(x.preco > 0, `${x.id} custa moedas`);
});

test('cera: quanto mais tempo na cera, mais grossa a camada (com limite)', () => {
  assert.equal(c.espessuraDoTempo(0), c.ESPESSURA_MIN);
  assert.ok(c.espessuraDoTempo(500) < c.espessuraDoTempo(1500));
  assert.equal(c.espessuraDoTempo(99999), c.ESPESSURA_MAX);
});

test('cera: camadas empilham até 8 e o desfazer tira a última', () => {
  let cri = c.novaCriacao('gato');
  for (let k = 0; k < 10; k++) cri = c.mergulhar(cri, inteira(k % 2 ? 'rosa' : 'azul'));
  assert.equal(cri.camadas.length, c.MAX_CAMADAS);
  cri = c.desfazer(cri);
  assert.equal(cri.camadas.length, 7);
  assert.ok(Math.abs(c.espessuraTotal(cri.camadas) - 7 * 0.04) < 1e-9);
  // valores esquisitos viram valores válidos
  const x = c.mergulhar(c.novaCriacao('nada'), { c: 'xyz', e: 9, a: 33 });
  assert.equal(x.s, 'pao');
  assert.equal(x.camadas[0].c, c.CERAS[0].id);
  assert.equal(x.camadas[0].e, c.ESPESSURA_MAX);
  assert.equal(x.camadas[0].a, 0);
});

test('cera: o jeito do mergulho (inteiro, metade, de lado, borda) sai da cobertura', () => {
  const f = c.forma('urso');
  assert.equal(c.modoDaCamada(f, { m: 'p', a: 0, h: -9 }), 'inteiro');
  assert.equal(c.modoDaCamada(f, { m: 'p', a: 0, h: 0 }), 'metade');
  assert.equal(c.modoDaCamada(f, { m: 'p', a: 90, h: 0.1 }), 'lado');
  assert.equal(c.modoDaCamada(f, { m: 'p', a: 45, h: 0 }), 'lado');
  assert.equal(c.modoDaCamada(f, { m: 'p', a: 0, h: 0.95 }), 'pontinha');
  assert.equal(c.modoDaCamada(f, { m: 'g', r: 0.6 }), 'borda');
  assert.equal(c.modoDaCamada(f, { m: 'g', r: 0 }), 'inteiro');
  // metade de baixo cobre embaixo e não em cima; de lado (90°) cobre a direita
  assert.ok(c.cobre({ m: 'p', a: 0, h: 0 }, 0, 0.5) && !c.cobre({ m: 'p', a: 0, h: 0 }, 0, -0.5));
  assert.ok(c.cobre({ m: 'p', a: 90, h: 0 }, 0.5, 0) && !c.cobre({ m: 'p', a: 90, h: 0 }, -0.5, 0));
  assert.ok(c.cobre({ m: 'g', r: 0.5 }, 0.8, 0) && !c.cobre({ m: 'g', r: 0.5 }, 0.1, 0));
});

test('cera: pingos saem da parte de baixo do mergulho', () => {
  const f = c.forma('morango');
  const idx = c.pontosDePingo(f, 0, 4, semente(3));
  assert.ok(idx.length >= 2);
  const maxY = Math.max(...f.pts.map((p) => p[1]));
  for (const i of idx) assert.ok(f.pts[i][1] >= maxY - 0.25, 'pingo embaixo');
  const lado = c.pontosDePingo(f, 90, 3, semente(4));
  const maxX = Math.max(...f.pts.map((p) => p[0]));
  for (const i of lado) assert.ok(f.pts[i][0] >= maxX - 0.25, 'deitado, pinga do lado');
});

test('cera: a casca racha em placas que cobrem tudo, sem buracos, e cada uma conhece as vizinhas', () => {
  const caixa = { x0: -1.4, y0: -1.3, x1: 1.4, y1: 1.3 };
  const pl = c.voronoi(c.sementes(caixa, 40, semente(7)), caixa);
  const soma = pl.reduce((t, p) => t + c.area(p.pts), 0);
  assert.ok(Math.abs(soma - 2.8 * 2.6) < 1e-6, 'as placas somam a caixa inteira');
  for (let k = 0; k < pl.length; k++) {
    assert.equal(pl[k].arestas.length, pl[k].pts.length);
    for (const v of pl[k].vizinhos) assert.ok(pl[v].vizinhos.includes(k), 'vizinhança dos dois lados');
  }
  // todas ligadas: um grupo só com todas as placas
  assert.equal(c.gruposLigados(pl, pl.map((_, k) => k)).length, 1);
  // duas placas longe uma da outra são duas lascas
  const longe = [0, pl.length - 1];
  assert.equal(c.gruposLigados(pl, longe).length, 2);
  // pesos: só o que está dentro da casca conta, e somam 1
  const f = c.forma('pao');
  const pesos = c.pesosDasPlacas(pl, (x, y) => c.dentroDoPoligono(f.pts, x, y), caixa, 0.05);
  assert.ok(Math.abs(pesos.reduce((t, n) => t + n, 0) - 1) < 1e-9);
  assert.ok(pesos.some((p) => p === 0), 'placas do canto ficam fora');
});

test('cera: pontos por camadas, cores, lascas, descascada perfeita e combos', () => {
  const pouco = c.pontuar({ camadas: [inteira('rosa')], lascas: 2, maior: 0.05, descascado: 0.5 });
  const camadas = ['vermelha', 'laranja', 'amarela', 'verde', 'azul', 'roxa'].map((x) => inteira(x, 0.05));
  const muito = c.pontuar({ camadas, lascas: 20, maior: 0.3, descascado: 1 });
  assert.ok(muito.total > pouco.total);
  const ids = muito.itens.map((i) => i.id);
  for (const id of ['camadas', 'cores', 'lascas', 'perfeita', 'arcoiris', 'festa']) assert.ok(ids.includes(id), id);
  assert.equal(muito.estrelas, 3);
  assert.equal(c.estrelasLivre(0), 0);
  // brilho e degradê
  const brilho = c.combos([inteira('dourada'), inteira('neon-rosa')]).map((x) => x.id);
  assert.ok(brilho.includes('brilho'));
  const deg = c.combos([inteira('rosa'), { c: 'branca', e: 0.03, m: 'p', a: 0, h: 0 }, { c: 'azul', e: 0.03, m: 'p', a: 0, h: 0.2 }, { c: 'roxa', e: 0.03, m: 'g', r: 0.5 }]).map((x) => x.id);
  assert.ok(deg.includes('degrade'));
});

test('encomendas: 30 fases que ficam mais difíceis, com pedidos possíveis', () => {
  assert.equal(c.FASES.length, 30);
  assert.deepEqual(c.FASES[2].pedido.map((p) => p.c), ['rosa', 'branca', 'vermelha'], 'a do morango com rosa, branca e vermelha');
  assert.equal(c.FASES[2].s, 'morango');
  for (const f of c.FASES) {
    assert.ok(f.pedido.length >= 2 && f.pedido.length <= c.MAX_CAMADAS, `fase ${f.n}`);
    assert.ok(!f.pedido[0].modo, 'a primeira camada cobre tudo');
    for (const p of f.pedido) assert.ok(f.panelas.includes(p.c), `fase ${f.n}: a panela da cor ${p.c} está lá`);
    assert.ok(f.panelas.every(Boolean));
    assert.ok(c.textoPedido(f).length > 10 && c.textoDesafio(f.desafio).length > 5);
  }
  const media = (a, b) => c.FASES.slice(a, b).reduce((t, f) => t + f.pedido.length, 0) / (b - a);
  assert.ok(media(20, 30) > media(0, 10) + 1.5, 'camadas aumentam');
  assert.ok(c.FASES.slice(0, 5).every((f) => f.pedido.every((p) => !p.modo)), 'começo só com camadas inteiras');
  assert.ok(c.FASES.some((f) => f.pedido.some((p) => p.modo === 'borda')));
  assert.ok(c.FASES.slice(20).some((f) => f.pedido.some((p) => c.ceraPorId(p.c).efeito)), 'ceras especiais no fim');
});

test('encomendas: confere o pedido e dá estrelas e moedas', () => {
  const f = c.FASES[2];
  let cri = c.novaCriacao('morango');
  cri = c.mergulhar(cri, inteira('rosa'));
  let conf = c.conferirPedido(f, cri);
  assert.deepEqual(conf.itens, ['ok', 'falta', 'falta']);
  cri = c.mergulhar(cri, inteira('azul'));
  assert.equal(c.conferirPedido(f, cri).itens[1], 'errada');
  cri = c.mergulhar(c.desfazer(cri), inteira('branca'));
  cri = c.mergulhar(cri, inteira('vermelha'));
  conf = c.conferirPedido(f, cri);
  assert.ok(conf.certo);
  assert.equal(c.conferirPedido(f, c.mergulhar(cri, inteira('rosa'))).certo, false, 'camada a mais não vale');
  const r = c.estrelasDaEncomenda(f, cri, { lascas: 10, maior: 0.1, descascado: 1 });
  assert.equal(r.estrelas, 3);
  assert.equal(c.estrelasDaEncomenda(f, cri, { lascas: 1, maior: 0.05, descascado: 0.2 }).estrelas, 1);
  assert.equal(c.estrelasDaEncomenda(f, c.novaCriacao('morango'), { lascas: 9 }).estrelas, 0);
  // camada pela metade tem de ser feita pela metade
  const comMetade = c.FASES.find((x) => x.pedido.some((p) => p.modo === 'metade'));
  let cm = c.novaCriacao(comMetade.s);
  const fm = c.forma(comMetade.s);
  for (const p of comMetade.pedido) {
    const { M, m } = c.extensao(fm, [0, 1]);
    const cam = p.modo === 'metade' ? { c: p.c, e: 0.04, m: 'p', a: 0, h: M - (M - m) * 0.5 }
      : p.modo === 'lado' ? { c: p.c, e: 0.04, m: 'p', a: 90, h: 0 }
        : p.modo === 'borda' ? { c: p.c, e: 0.04, m: 'g', r: 0.6 } : inteira(p.c);
    cm = c.mergulhar(cm, cam);
  }
  assert.ok(c.conferirPedido(comMetade, cm).certo);
  assert.equal(c.moedasGanhas(0, 3), 30);
  assert.equal(c.moedasGanhas(1, 3), 10);
  assert.equal(c.moedasGanhas(3, 2), 0);
});

test('encomendas: fases abrem em ordem e a melhor nota fica', () => {
  let d = c.normalizarDados(null);
  assert.ok(c.faseLiberada(d, 1));
  assert.ok(!c.faseLiberada(d, 2));
  let r = c.registrarFase(d, 1, 2);
  assert.equal(r.moedas, 20);
  d = r.dados;
  assert.ok(c.faseLiberada(d, 2));
  assert.equal(c.proximaFase(d), 2);
  r = c.registrarFase(d, 1, 1);
  assert.equal(r.dados.fases[1], 2, 'não perde estrela');
  assert.equal(r.moedas, 0);
  assert.equal(c.totalEstrelas(r.dados), 2);
});

test('loja: comprar squishy e cera com as moedas do app', () => {
  const carteira = { moedas: 100, skates: ['classico'] };
  let r = c.comprar(carteira, null, 'squishy', 'urso');
  assert.equal(r.carteira.moedas, 40);
  assert.equal(r.carteira.skates[0], 'classico', 'o resto da carteira fica');
  assert.ok(c.temSquishy(r.dados, 'urso'));
  assert.ok(c.temSquishy(null, 'pao'), 'os de graça já são seus');
  assert.ok(!c.temSquishy(null, 'urso'));
  assert.match(c.comprar(r.carteira, r.dados, 'squishy', 'urso').erro, /já tem/);
  assert.match(c.comprar(r.carteira, r.dados, 'cera', 'arcoiris').erro, /Faltam 110/);
  assert.match(c.comprar(r.carteira, r.dados, 'cera', 'rosa').erro, /não está à venda/);
  r = c.comprar({ moedas: 200 }, r.dados, 'cera', 'brilha');
  assert.ok(c.temCera(r.dados, 'brilha'));
  assert.ok(c.temSquishy(r.dados, 'urso'));
});

test('estante: guarda as fotos (até o limite) e apaga', () => {
  let d = null;
  const cri = c.mergulhar(c.novaCriacao('nuvem'), inteira('azul'));
  d = c.guardarNaEstante(d, c.novaCriacao('nuvem'), 0, 1);
  assert.equal(d.estante.length, 0, 'squishy sem cera não vai para a estante');
  for (let k = 0; k < c.MAX_ESTANTE + 5; k++) d = c.guardarNaEstante(d, cri, 10, 1000 + k);
  assert.equal(d.estante.length, c.MAX_ESTANTE);
  assert.equal(d.estante[d.estante.length - 1].t, 1000 + c.MAX_ESTANTE + 4);
  d = c.apagarDaEstante(d, 1000 + c.MAX_ESTANTE + 4);
  assert.equal(d.estante.length, c.MAX_ESTANTE - 1);
});

test('prefs.cera: dados estranhos viram dados válidos e a cópia junta sem perder nada', () => {
  const d = c.normalizarDados({ squishies: ['urso', 'pao', 'xyz'], ceras: ['neon-rosa', 'rosa'], fases: { 1: 3, 2: 9, 99: 2, x: 1 }, estante: [{ s: 'gato', camadas: [inteira('rosa')], t: 5 }, { s: 'nada', camadas: [] }], criados: -3, ultimo: 'xyz' });
  assert.deepEqual(d.squishies, ['urso']);
  assert.deepEqual(d.ceras, ['neon-rosa']);
  assert.deepEqual(d.fases, { 1: 3, 2: 3 });
  assert.equal(d.estante.length, 1);
  assert.equal(d.criados, 0);
  assert.equal(d.ultimo, 'pao');
  const m = c.mesclarDados(
    { squishies: ['urso'], fases: { 1: 1 }, estante: [{ s: 'gato', camadas: [inteira('rosa')], t: 5 }], criados: 4, ultimo: 'gato' },
    { squishies: ['coelho'], ceras: ['brilha'], fases: { 1: 3, 2: 2 }, estante: [{ s: 'gato', camadas: [inteira('rosa')], t: 5 }, { s: 'urso', camadas: [inteira('azul')], t: 7 }], criados: 9, recorde: 800 },
  );
  assert.deepEqual(m.squishies.sort(), ['coelho', 'urso']);
  assert.deepEqual(m.ceras, ['brilha']);
  assert.deepEqual(m.fases, { 1: 3, 2: 2 });
  assert.equal(m.estante.length, 2, 'a mesma foto não duplica');
  assert.equal(m.criados, 9);
  assert.equal(m.recorde, 800);
  assert.equal(m.ultimo, 'gato');
});

test('dados.js: prefs.cera fica guardado, vai na cópia de segurança e volta mesclado', async () => {
  const mapa = new Map();
  globalThis.localStorage = {
    get length() { return mapa.size; }, key: (k) => [...mapa.keys()][k] ?? null,
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null), setItem: (k, v) => mapa.set(k, String(v)), removeItem: (k) => mapa.delete(k),
  };
  mapa.set('mesa-de-jogos', JSON.stringify({ cera: { squishies: ['urso'], fases: { 1: 2 }, estante: [{ s: 'gato', camadas: [inteira('rosa')], t: 5 }] }, outraCoisa: 1 }));
  const d = await import('../jogos/src/dados.js?cera=1');
  assert.deepEqual(d.prefs.cera.squishies, ['urso']);
  assert.equal(d.prefs.outraCoisa, undefined);
  const copia = d.montarCopia([]);
  assert.equal(copia.cera.fases[1], 2);
  assert.equal(copia.cera.estante.length, 1);
  d.prefs.cera = { squishies: [], ceras: ['brilha'], fases: { 1: 3 } };
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.ok(d.prefs.cera.squishies.includes('urso'));
  assert.ok(d.prefs.cera.ceras.includes('brilha'));
  assert.equal(d.prefs.cera.fases[1], 3);
  assert.equal(d.prefs.cera.estante.length, 1);
  // perfil sem o jogo ainda: null, e a tela cria na hora
  mapa.clear();
  const d2 = await import('../jogos/src/dados.js?cera=2');
  assert.equal(d2.prefs.cera, null);
});
