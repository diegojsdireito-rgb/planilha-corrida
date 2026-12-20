import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLIENTES, TINTAS, ESMALTES, PALETAS, SOMBRAS, BATONS, ACESSORIOS, DESENHOS, ADESIVOS, PINTURINHAS, DECOR, PENTEADOS, BASES, TONS_PELE,
  LOJA, itemDaLoja, ETAPAS, TODAS_ETAPAS, progressoDaEstacao, brilhoDaPele, novoLook, lookValido, corDoCabelo, penteadoCabe, podeComprimento,
  TIPOS_PEDIDO, textoDoPedido, textoDoItem, itemCumprido, conferirCapricho, avaliar, gorjeta, DIAS, TOTAL_DIAS, estrelasDoDia, moedasDoDia,
  CONQUISTAS, novasConquistas, normalizarDados, mesclarDados, tem, comprar, usarDecor, registrarAtendimento, gorjetasRestantesHoje,
  LIMITE_GORJETAS_DIA, registrarDia, marcarConquistas, apagarDoMural, diaLiberado, proximoDia, totalEstrelas, MAX_MURAL, sombraLiberada,
  corDaPele, ehBichinho, clientePorId,
} from '../jogos/src/salao.js';

// deixa o look do jeito que o item pede (como faria quem joga)
function cumprir(look, { t, v }) {
  if (t === 'cabeloCor') look.cabelo.cor = v;
  else if (t === 'mechas') look.cabelo.mechas.push({ x: 0.2, cor: v });
  else if (t === 'ombre') look.cabelo.ombre = v;
  else if (t === 'penteado') look.cabelo.penteado = v;
  else if (t === 'acessorio') look.cabelo.acessorio = v;
  else if (t === 'corte') look.cabelo.comp = v;
  else if (t === 'unhaCor') look.unhas.cor = v;
  else if (t === 'unhaDesenho') look.unhas.desenhos.push(v);
  else if (t === 'unhaFormato') look.unhas.formato = v;
  else if (t === 'francesinha') look.unhas.franc = true;
  else if (t === 'adesivo') look.unhas.adesivos.push(v);
  else if (t === 'batom') look.maq.batom = v;
  else if (t === 'sombra') look.maq.sombras.push(v);
  else if (t === 'blush') look.maq.blush = 'rosa';
  else if (t === 'cilios') look.maq.cilios = true;
  else if (t === 'pinturinha') look.maq.pinturinhas.push(v);
  else if (t === 'mascara') look.pele.mascaras.push(v);
  else if (t === 'pele') look.pele.radiante = 1;
  return look;
}

test('catálogos: ids únicos, cores válidas, preços coerentes e tudo da loja existe', () => {
  for (const lst of [CLIENTES, TINTAS, ESMALTES, PALETAS, SOMBRAS, BATONS, ACESSORIOS, DESENHOS, ADESIVOS, PINTURINHAS, PENTEADOS, ...Object.values(DECOR)]) {
    const ids = lst.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, `ids repetidos em ${ids}`);
    for (const x of lst) {
      assert.ok(x.nome, `${x.id} sem nome`);
      if (x.preco !== undefined) assert.ok(x.preco === 0 || x.preco >= 20, `${x.id}: preço ${x.preco}`);
    }
  }
  for (const lst of [TINTAS, ESMALTES, BATONS, ADESIVOS, PINTURINHAS]) for (const x of lst) assert.match(x.cor, /^#[0-9a-f]{6}$/i, x.id);
  for (const cat of Object.keys(DECOR)) assert.ok(!DECOR[cat][0].preco, `a primeira decoração de ${cat} é grátis`);
  assert.ok(LOJA.length >= 30, 'loja com bastante coisa');
  for (const ch of LOJA) assert.ok(itemDaLoja(ch)?.item.preco > 0, ch);
  assert.equal(itemDaLoja('tinta:nao-existe'), null);
  // cada paleta tem sombras e só a primeira é grátis
  for (const p of PALETAS) assert.ok(SOMBRAS.filter((s) => s.paleta === p.id).length >= 4, p.id);
  assert.ok(!PALETAS[0].preco && PALETAS.slice(1).every((p) => p.preco > 0));
  // as bases cobrem os tons de pele
  assert.equal(BASES.length, TONS_PELE.length);
  // clientes: pessoas de vários tons e bichinhos pagos
  assert.ok(new Set(CLIENTES.filter((c) => c.tipo === 'pessoa').map((c) => c.pele)).size >= 5);
  assert.ok(CLIENTES.some((c) => ehBichinho(c) && c.preco > 0));
  for (const c of CLIENTES) assert.match(corDaPele(c), /^#[0-9a-f]{6}$/i, c.id);
});

test('look: novo look é válido e lookValido limpa o que não presta', () => {
  for (const c of CLIENTES) assert.deepEqual(lookValido(novoLook(c.id)), novoLook(c.id), c.id);
  assert.equal(lookValido(null), null);
  assert.equal(lookValido({ c: 'ninguem' }), null);
  const l = novoLook('lia');
  l.cabelo.cor = 'inventada';
  l.cabelo.mechas = [{ x: 3, cor: 'roxo' }, { x: 0, cor: 'xx' }, null];
  l.unhas.desenhos = ['coracoes', 'coracoes', 'bobagem'];
  l.maq.base = 'z9';
  l.pele.radiante = 7;
  const v = lookValido(l);
  assert.equal(v.cabelo.cor, null);
  assert.deepEqual(v.cabelo.mechas, [{ x: 1, cor: 'roxo' }]);
  assert.deepEqual(v.unhas.desenhos, ['coracoes']);
  assert.equal(v.maq.base, null);
  assert.equal(v.pele.radiante, 1);
  // corte só encurta; penteado preso só com cabelo que dá
  const longo = CLIENTES.find((c) => c.cabelo.comp === 'longo');
  assert.ok(podeComprimento('longo', 'curto') && !podeComprimento('curto', 'longo'));
  const curto = novoLook(longo.id); curto.cabelo.comp = 'curto'; curto.cabelo.penteado = 'tranca';
  assert.equal(lookValido(curto).cabelo.penteado, 'solto', 'trança não cabe em cabelo curto');
  assert.ok(!penteadoCabe('tranca', 'curto') && penteadoCabe('tranca', 'longo'));
  const cresce = novoLook(CLIENTES.find((c) => c.cabelo.comp === 'curto').id); cresce.cabelo.comp = 'longo';
  assert.equal(lookValido(cresce).cabelo.comp, 'curto', 'cabelo não cresce na tesoura');
  // cor do cabelo: natural até pintar
  const p = novoLook('malu');
  const natural = corDoCabelo(p);
  p.cabelo.cor = 'roxo';
  assert.notEqual(corDoCabelo(p), natural);
});

test('pedidos: cada tipo tem texto em português concordando e sabe conferir', () => {
  assert.equal(textoDoPedido([{ t: 'unhaCor', v: 'azul' }]), 'Unhas azuis.');
  assert.equal(textoDoPedido([{ t: 'cabeloCor', v: 'roxo' }, { t: 'penteado', v: 'tranca' }]), 'Cabelo roxo e trança.');
  assert.equal(textoDoPedido([]), 'Pode escolher o que quiser!');
  assert.match(textoDoItem({ t: 'mechas', v: 'loiro' }), /mechas loiras/);
  for (const t of Object.keys(TIPOS_PEDIDO)) assert.ok(['pele', 'cabelo', 'unhas', 'maq'].includes(TIPOS_PEDIDO[t].estacao), t);
  const l = novoLook('lia');
  assert.ok(!itemCumprido(l, { t: 'batom', v: 'morango' }));
  l.maq.batom = 'morango';
  assert.ok(itemCumprido(l, { t: 'batom', v: 'morango' }));
});

test('dias: 30 dias, os 3 primeiros fáceis, dificuldade crescente e todo pedido dá para cumprir com o que é grátis', () => {
  assert.equal(DIAS.length, TOTAL_DIAS);
  assert.deepEqual(DIAS.slice(0, 3).map((d) => d.clientes.length), [1, 1, 1]);
  assert.deepEqual(DIAS[0].clientes[0].itens, [{ t: 'unhaCor', v: 'rosa' }]);
  const media = (a, b) => { const lst = DIAS.slice(a, b); return lst.reduce((t, d) => t + d.clientes.reduce((s, c) => s + c.itens.length, 0), 0) / lst.length; };
  assert.ok(media(20, 30) > media(0, 10), 'os últimos dias pedem mais coisas');
  for (const d of DIAS) {
    assert.ok(d.clientes.length >= 1 && d.clientes.length <= 3, `dia ${d.n}`);
    assert.equal(new Set(d.clientes.map((c) => c.c)).size, d.clientes.length, `dia ${d.n}: cliente repetido`);
    for (const { c, itens } of d.clientes) {
      assert.ok(!clientePorId(c).preco, `dia ${d.n}: cliente da loja`);
      assert.ok(itens.length >= 1 && itens.length <= 4, `dia ${d.n}`);
      for (const it of itens) {
        assert.ok(TIPOS_PEDIDO[it.t], `dia ${d.n}: tipo ${it.t}`);
        assert.ok(!textoDoItem(it).includes('undefined'), `dia ${d.n}: ${textoDoItem(it)}`);
        if (it.v && ['cabeloCor', 'mechas', 'ombre'].includes(it.t)) assert.ok(!itemDaLoja(`tinta:${it.v}`)?.item.preco, `dia ${d.n}: tinta paga`);
        if (it.t === 'sombra') assert.ok(sombraLiberada({}, it.v), `dia ${d.n}: sombra paga`);
      }
      const look = lookValido(itens.reduce(cumprir, novoLook(c)));
      for (const it of itens) assert.ok(itemCumprido(look, it), `dia ${d.n}, ${c}: não dá para cumprir ${textoDoItem(it)}`);
    }
  }
});

test('capricho: a ordem das etapas conta', () => {
  assert.ok(conferirCapricho(['p.espuma', 'p.enxaguar', 'p.mascara', 'p.tirarMascara'], novoLook('lia')).ok);
  assert.deepEqual(conferirCapricho(['p.mascara'], novoLook('lia')).quebradas.sort(), ['lavar-mascara', 'tirar-mascara']);
  assert.ok(conferirCapricho(['p.espuma'], novoLook('lia')).quebradas.includes('tirar-espuma'));
  assert.ok(conferirCapricho(['u.esmalte', 'u.base'], novoLook('lia')).quebradas.includes('base-esmalte'));
  assert.ok(conferirCapricho(['u.base', 'u.esmalte', 'u.adesivo'], novoLook('lia')).quebradas.includes('secar-adesivo'));
  assert.ok(conferirCapricho(['u.base', 'u.esmalte', 'u.secar', 'u.adesivo', 'u.topcoat'], novoLook('lia')).ok);
  assert.ok(conferirCapricho(['u.base', 'u.esmalte', 'u.topcoat', 'u.desenho'], novoLook('lia')).quebradas.includes('topcoat-fim'));
  assert.ok(conferirCapricho(['c.xampu', 'c.enxaguar', 'c.penteado'], novoLook('lia')).quebradas.includes('secar-pentear'));
  assert.ok(conferirCapricho(['c.xampu', 'c.enxaguar', 'c.secar', 'c.penteado'], novoLook('lia')).ok);
  // base no tom da pele (bichinho não conta)
  const l = novoLook('lia'); l.maq.base = `t${(clientePorId('lia').pele + 3) % 6}`;
  assert.ok(conferirCapricho([], l).quebradas.includes('base-tom'));
  l.maq.base = `t${clientePorId('lia').pele}`;
  assert.ok(conferirCapricho([], l).ok);
});

test('avaliação: estrelas pelo pedido e pelo capricho, gorjeta e estrelas do dia', () => {
  const pedido = [{ t: 'unhaCor', v: 'rosa' }, { t: 'batom', v: 'morango' }];
  const l = novoLook('lia');
  assert.equal(avaliar(pedido, l, []).estrelas, 0);
  l.unhas.cor = 'rosa';
  assert.equal(avaliar(pedido, l, ['u.base', 'u.esmalte']).estrelas, 2, 'metade + capricho');
  l.maq.batom = 'morango';
  const r = avaliar(pedido, l, ['u.base', 'u.esmalte', 'm.batom']);
  assert.equal(r.estrelas, 3);
  assert.equal(r.reacao, 'uau');
  assert.equal(avaliar(pedido, l, ['u.esmalte', 'u.base']).estrelas, 2, 'sem capricho');
  // livre: o quanto fez
  assert.equal(avaliar([], novoLook('lia'), []).estrelas, 0);
  assert.equal(avaliar([], novoLook('lia'), TODAS_ETAPAS.filter((e) => e.id.startsWith('m.')).map((e) => e.id).filter((x) => x !== 'm.base')).estrelas, 3);
  assert.equal(gorjeta(3), 6);
  assert.equal(gorjeta(3, true), 9);
  assert.equal(gorjeta(0, true), 0);
  assert.equal(estrelasDoDia([3, 2]), 2);
  assert.equal(estrelasDoDia([3, 3, 3]), 3);
  assert.equal(estrelasDoDia([]), 0);
  assert.equal(moedasDoDia(0, 3), 30);
  assert.equal(moedasDoDia(1, 3), 10);
  assert.equal(moedasDoDia(3, 2), 0, 'repetir pior não dá moeda');
});

test('progresso e pele radiante', () => {
  assert.equal(progressoDaEstacao('pele', []), 0);
  assert.equal(progressoDaEstacao('unhas', ETAPAS.unhas.map((e) => e.id)), 1);
  assert.ok(progressoDaEstacao('cabelo', ['c.xampu']) > 0);
  assert.equal(brilhoDaPele(ETAPAS.pele.map((e) => e.id)), 1);
  assert.ok(brilhoDaPele(['p.mascara']) < 0.2, 'máscara sem tirar não brilha');
});

test('loja: compra com as moedas da carteira, decoração e coisas grátis', () => {
  const chave = 'tinta:galaxia';
  assert.ok(LOJA.includes(chave));
  const preco = itemDaLoja(chave).item.preco;
  assert.match(comprar({ moedas: preco - 1 }, {}, chave).erro, /Faltam 1 moeda/);
  const r = comprar({ moedas: preco + 5 }, {}, chave);
  assert.equal(r.carteira.moedas, 5);
  assert.ok(tem(r.dados, chave));
  assert.match(comprar({ moedas: 999 }, r.dados, chave).erro, /já tem/);
  assert.ok(comprar({ moedas: 999 }, {}, 'tinta:rosa').erro, 'o que é grátis não se compra');
  assert.ok(tem({}, 'tinta:rosa'));
  // decoração comprada já entra no salão; dá para voltar à de graça
  const d = comprar({ moedas: 999 }, {}, 'decor-parede:bolinhas');
  assert.equal(d.dados.decor.parede, 'bolinhas');
  assert.equal(usarDecor(d.dados, 'parede', 'listras').decor.parede, 'listras');
  assert.equal(usarDecor({}, 'parede', 'bolinhas').decor.parede, 'listras', 'não usa o que não comprou');
  // paleta comprada libera as sombras dela
  const pal = PALETAS[1].id; const sombra = SOMBRAS.find((s) => s.paleta === pal).id;
  assert.ok(!sombraLiberada({}, sombra));
  assert.ok(sombraLiberada(comprar({ moedas: 999 }, {}, `paleta:${pal}`).dados, sombra));
});

test('atendimento: mural, felizes e gorjeta com limite por dia', () => {
  const t0 = new Date(2026, 11, 20, 10).getTime();
  let d = {};
  let total = 0;
  for (let k = 0; k < 10; k++) {
    const r = registrarAtendimento(d, { look: novoLook('lia'), estrelas: 3, gorjeta: 9 }, t0 + k * 1000);
    d = r.dados; total += r.ganhas;
  }
  assert.equal(total, LIMITE_GORJETAS_DIA);
  assert.equal(gorjetasRestantesHoje(d, t0 + 20000), 0);
  assert.equal(gorjetasRestantesHoje(d, t0 + 86400000), LIMITE_GORJETAS_DIA, 'no outro dia volta');
  assert.equal(registrarAtendimento(d, { look: novoLook('lia'), estrelas: 3, gorjeta: 9 }, t0 + 86400000).ganhas, 9);
  assert.equal(d.atendidos, 10);
  assert.equal(d.felizes, 10);
  assert.equal(d.mural.length, 10);
  assert.equal(apagarDoMural(d, t0).mural.length, 9);
  // o mural guarda no máximo MAX_MURAL fotos
  for (let k = 0; k < MAX_MURAL; k++) d = registrarAtendimento(d, { look: novoLook('davi'), estrelas: 1 }, t0 + 50000 + k).dados;
  assert.equal(d.mural.length, MAX_MURAL);
  assert.equal(d.felizes, 10, 'uma estrela não conta como feliz');
  assert.equal(registrarAtendimento({}, { look: { c: 'x' }, estrelas: 3, gorjeta: 5 }).ganhas, 0);
});

test('dias de salão: liberar, registrar estrelas e moedas só de estrelas novas', () => {
  assert.ok(diaLiberado({}, 1) && !diaLiberado({}, 2));
  let r = registrarDia({}, 1, 2);
  assert.equal(r.moedas, 20);
  assert.ok(diaLiberado(r.dados, 2));
  r = registrarDia(r.dados, 1, 1);
  assert.equal(r.moedas, 0);
  assert.equal(r.dados.dias[1], 2);
  r = registrarDia(r.dados, 1, 3);
  assert.equal(r.moedas, 5);
  assert.equal(proximoDia(r.dados), 2);
  assert.equal(totalEstrelas(r.dados), 3);
});

test('conquistas', () => {
  assert.equal(CONQUISTAS.length, new Set(CONQUISTAS.map((c) => c.id)).size);
  const look = novoLook('bel'); look.cabelo.cor = 'arcoiris';
  const log = ['p.espuma', 'p.enxaguar', 'c.xampu', 'c.enxaguar', 'u.base', 'u.esmalte', 'u.segunda', 'u.desenho', 'u.topcoat', 'u.secar', 'm.batom'];
  const d = registrarAtendimento({}, { look, estrelas: 3 }).dados;
  const novas = novasConquistas(d, { look, log });
  for (const id of ['primeiro', 'arcoiris', 'unhas', 'completo', 'bichinho']) assert.ok(novas.includes(id), id);
  const d2 = marcarConquistas(d, novas, 5);
  assert.deepEqual(novasConquistas(d2, { look, log }), [], 'não ganha de novo');
  let dd = {};
  for (let n = 1; n <= TOTAL_DIAS; n++) dd = registrarDia(dd, n, 3).dados;
  assert.ok(novasConquistas(dd).includes('todos-dias'));
});

test('normalizar e mesclar prefs.salao', () => {
  const n = normalizarDados({ comprados: ['tinta:galaxia', 'tinta:rosa', 'lixo', 'tinta:galaxia'], decor: { parede: 'floral' }, dias: { 1: 3, 2: 9, 40: 2, x: 1, 3: 0 }, atendidos: -3, mural: [{ t: 1, look: novoLook('lia'), e: 2 }, { look: { c: 'nada' } }], conquistas: { primeiro: 1, falsa: 2 }, ultimo: 'zzz' });
  assert.deepEqual(n.comprados, ['tinta:galaxia']);
  assert.equal(n.decor.parede, 'listras', 'decoração não comprada volta para a de graça');
  assert.deepEqual(n.dias, { 1: 3, 2: 3 });
  assert.equal(n.atendidos, 0);
  assert.equal(n.mural.length, 1);
  assert.deepEqual(Object.keys(n.conquistas), ['primeiro']);
  assert.equal(n.ultimo, 'lia');
  assert.deepEqual(normalizarDados(null), normalizarDados({}));
  const a = { comprados: ['tinta:galaxia'], dias: { 1: 3, 2: 1 }, mural: [{ t: 5, look: novoLook('lia'), e: 3 }], atendidos: 4, conquistas: { primeiro: 9 } };
  const b = { comprados: ['esmalte:' + ESMALTES.find((e) => e.preco).id], dias: { 2: 3, 3: 2 }, mural: [{ t: 5, look: novoLook('lia'), e: 3 }, { t: 2, look: novoLook('davi'), e: 1 }], atendidos: 9, conquistas: { dez: 1 } };
  const m = mesclarDados(a, b);
  assert.equal(m.comprados.length, 2);
  assert.deepEqual(m.dias, { 1: 3, 2: 3, 3: 2 });
  assert.equal(m.mural.length, 2, 'a mesma foto não duplica');
  assert.equal(m.mural[0].t, 2, 'em ordem');
  assert.equal(m.atendidos, 9);
  assert.deepEqual(Object.keys(m.conquistas).sort(), ['dez', 'primeiro']);
});

test('dados.js: prefs.salao fica guardado, vai na cópia de segurança e volta mesclado', async () => {
  const mapa = new Map();
  globalThis.localStorage = {
    get length() { return mapa.size; }, key: (k) => [...mapa.keys()][k] ?? null,
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null), setItem: (k, v) => mapa.set(k, String(v)), removeItem: (k) => mapa.delete(k),
  };
  mapa.set('mesa-de-jogos', JSON.stringify({ salao: { comprados: ['tinta:galaxia', 'xx'], dias: { 1: 2 }, mural: [{ t: 3, look: novoLook('lia'), e: 2 }] }, outraCoisa: 1 }));
  const d = await import('../jogos/src/dados.js?salao=1');
  assert.deepEqual(d.prefs.salao.comprados, ['tinta:galaxia']);
  assert.equal(d.prefs.outraCoisa, undefined);
  const copia = d.montarCopia([]);
  assert.equal(copia.salao.dias[1], 2);
  assert.equal(copia.salao.mural.length, 1);
  d.prefs.salao = { comprados: ['batom:' + BATONS.find((b) => b.preco).id], dias: { 1: 3, 2: 1 } };
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.ok(d.prefs.salao.comprados.includes('tinta:galaxia'));
  assert.equal(d.prefs.salao.comprados.length, 2);
  assert.equal(d.prefs.salao.dias[1], 3);
  assert.equal(d.prefs.salao.dias[2], 1);
  assert.equal(d.prefs.salao.mural.length, 1);
  mapa.clear();
  const d2 = await import('../jogos/src/dados.js?salao=2');
  assert.equal(d2.prefs.salao, null);
});
