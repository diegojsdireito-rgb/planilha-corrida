import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as s from '../jogos/src/slime.js';
import * as F from '../jogos/src/slime-fisica.js';

// receita completa do tipo, com n gotinhas de ativador e bem mexida
function fazer(tipo, gotas, { mexer = true, extra = {} } = {}) {
  let r = s.novaReceita();
  for (const [id, q] of Object.entries({ ...s.tipoPorId(tipo).receita, ...extra })) r = s.adicionar(r, id, q);
  r = s.adicionar(r, 'ativador', gotas);
  if (mexer) r = s.mexer(r, 2);
  return r;
}

test('slime: tipos grátis e com moedas, cada um com receita, jeito de se mexer e som', () => {
  assert.deepEqual(s.TIPOS_GRATIS, ['fofinho', 'transparente', 'manteiga', 'crocante']);
  for (const id of ['glitter', 'metalico', 'termo', 'brilha', 'geleia', 'argila', 'holo']) assert.ok(s.tipoPorId(id).preco > 0, id);
  const sons = new Set();
  for (const t of s.TIPOS) {
    assert.ok(Object.keys(t.receita).some((id) => id.startsWith('cola')), `${t.id} leva cola`);
    for (const id of Object.keys(t.receita)) assert.ok(s.ingredientePorId(id), `${t.id}: ingrediente ${id}`);
    for (const k of ['k', 'visc', 'plast', 'volta', 'rasgo', 'junta', 'afunda', 'zVolta']) assert.ok(Number.isFinite(t.fis[k]), `${t.id}.${k}`);
    sons.add(t.som);
  }
  assert.equal(sons.size, s.TIPOS.length, 'cada tipo com som próprio');
  // o transparente estica mais que o crocante; a geleia é a mais elástica; a argila a que mais cede
  assert.ok(s.tipoPorId('transparente').fis.rasgo > s.tipoPorId('crocante').fis.rasgo);
  assert.equal(Math.max(...s.TIPOS.map((t) => t.fis.k)), s.tipoPorId('geleia').fis.k);
  assert.equal(Math.max(...s.TIPOS.map((t) => t.fis.plast)), s.tipoPorId('argila').fis.plast);
});

test('slime: o ponto depende do ativador e só aparece depois de mexer', () => {
  const nec = Math.round(s.ativadorNecessario(fazer('fofinho', 0).ing));
  assert.ok(nec >= 3 && nec <= 8, 'pede umas gotinhas');
  const semMexer = fazer('fofinho', nec, { mexer: false });
  assert.equal(s.pontoDe(semMexer), 0);
  assert.equal(s.estadoDaMassa('fofinho', semMexer).faixa, 'liquido');
  assert.equal(s.estadoDaMassa('fofinho', semMexer).pronto, false);
  // mexendo aos poucos, o ponto sobe aos poucos
  let r = semMexer; let antes = 0;
  for (let k = 0; k < 4; k++) { r = s.mexer(r, 0.25); const p = s.pontoDe(r); assert.ok(p > antes); antes = p; }
  const perfeito = s.estadoDaMassa('fofinho', fazer('fofinho', nec));
  assert.equal(perfeito.faixa, 'perfeito');
  assert.ok(perfeito.qualidade >= 90);
  assert.ok(perfeito.pronto);
  assert.equal(s.estadoDaMassa('fofinho', fazer('fofinho', Math.max(1, Math.floor(nec * 0.6)))).faixa, 'grudento');
  assert.equal(s.estadoDaMassa('fofinho', fazer('fofinho', nec * 2)).faixa, 'duro');
  assert.equal(s.estadoDaMassa('fofinho', fazer('fofinho', 0)).faixa, 'liquido');
});

test('slime: água amolece o duro e ingrediente novo pede para mexer de novo', () => {
  let r = fazer('transparente', 12);
  assert.equal(s.estadoDaMassa('transparente', r).faixa, 'duro');
  const p0 = s.pontoDe(r);
  r = s.adicionar(r, 'agua', 4);
  r = s.mexer(r, 2);
  assert.ok(s.pontoDe(r) < p0);
  const mexida = fazer('fofinho', 5);
  assert.ok(s.adicionar(mexida, 'ativador', 1).mexido < mexida.mexido);
  assert.equal(s.adicionar(mexida, 'nada', 1), mexida, 'ingrediente desconhecido não entra');
});

test('slime: o que falta na receita aparece na dica', () => {
  let r = s.adicionar(s.novaReceita(), 'cola-branca', 4);
  const e = s.estadoDaMassa('fofinho', r);
  assert.deepEqual(e.falta, ['espuma', 'agua']);
  assert.match(e.dica, /espuma de barbear/);
  assert.match(s.estadoDaMassa('fofinho', s.novaReceita()).dica, /cola/);
  r = fazer('fofinho', 0);
  assert.match(s.estadoDaMassa('fofinho', r).dica, /ativador/);
});

test('slime: a física muda com o ponto (grudento gruda e estica, duro é rígido e quebra)', () => {
  const ok = s.fisicaDe('fofinho', 1);
  const gr = s.fisicaDe('fofinho', 0.5);
  const du = s.fisicaDe('fofinho', 1.8);
  assert.equal(ok.gruda, 0);
  assert.ok(gr.gruda > 0.3 && gr.k < ok.k && gr.rasgo > ok.rasgo);
  assert.ok(du.k > ok.k * 1.5 && du.rasgo < ok.rasgo);
});

test('slime: corantes vão até 3 e o nome sai das cores', () => {
  let c = [];
  for (const id of ['rosa', 'azul', 'verde', 'roxo']) c = s.alternarCor(c, id);
  assert.deepEqual(c, ['azul', 'verde', 'roxo']);
  assert.deepEqual(s.alternarCor(c, 'verde'), ['azul', 'roxo']);
  assert.deepEqual(s.alternarCor(c, 'natural'), c);
  assert.equal(s.nomeSugerido({ tipo: 'fofinho', cores: ['rosa'] }), 'Nuvem de Morango');
  assert.equal(s.nomeSugerido({ tipo: 'transparente', cores: [] }), 'Cristal de Leite');
  assert.match(s.nomeSugerido({ tipo: 'geleia', cores: ['rosa', 'azul', 'verde'] }), /Arco-íris/);
  assert.equal(s.limparNome('   ', { tipo: 'crocante', cores: ['azul'] }), 'Crocante de Mirtilo');
  assert.equal(s.limparNome('x'.repeat(40), {}).length, 24);
});

test('slime: 30 encomendas, as três primeiras fáceis e a terceira é o crocante rosa com estrelas', () => {
  assert.equal(s.FASES.length, s.TOTAL_FASES);
  assert.equal(s.TOTAL_FASES, 30);
  assert.deepEqual([s.FASES[0].tipo, s.FASES[0].cores], ['fofinho', ['rosa']]);
  assert.equal(s.textoPedido(s.FASES[2]), 'Um slime crocante rosa com 3 estrelas.');
  for (const f of s.FASES) {
    assert.ok(f.cliente.nome && f.cliente.icone);
    assert.ok(f.cores.length >= 1 && f.cores.length <= 3);
    for (const e of f.enfeites) assert.equal(s.enfeitePorId(e.id).preco, 0, 'encomenda só pede enfeite grátis');
    if (!s.TIPOS_GRATIS.includes(f.tipo)) assert.ok(f.emprestado, 'tipo especial vem emprestado');
    assert.ok(s.DESAFIOS.includes(f.desafio.tipo));
    assert.ok(s.textoDesafio(f.desafio).length > 5);
  }
  // fica mais difícil: mais cores e enfeites no fim
  const media = (a, b, fn) => s.FASES.slice(a, b).reduce((t, f) => t + fn(f), 0) / (b - a);
  assert.ok(media(20, 30, (f) => f.cores.length) > media(0, 10, (f) => f.cores.length));
  assert.ok(media(20, 30, (f) => f.enfeites.length) > media(0, 10, (f) => f.enfeites.length));
  assert.equal(new Set(s.FASES.map((f) => f.lugar)).size, 3);
});

test('slime: avaliação das encomendas dá 0 a 3 estrelas', () => {
  const f = s.FASES[2]; // crocante rosa com 3 estrelas, apertar 8 vezes
  const certo = { tipo: 'crocante', cores: ['rosa'], enfeites: { estrelas: 3, confeitos: 2 }, faixa: 'perfeito', qualidade: 95 };
  assert.equal(s.estrelasDaEncomenda(f, certo, { apertos: 8 }).estrelas, 3);
  assert.equal(s.estrelasDaEncomenda(f, certo, { apertos: 2 }).estrelas, 2);
  assert.equal(s.estrelasDaEncomenda(f, { ...certo, faixa: 'grudento', qualidade: 50 }, { apertos: 1 }).estrelas, 1);
  assert.equal(s.estrelasDaEncomenda(f, { ...certo, enfeites: { estrelas: 2 } }, { apertos: 9 }).estrelas, 0);
  assert.equal(s.estrelasDaEncomenda(f, { ...certo, cores: ['rosa', 'azul'] }, {}).estrelas, 0);
  assert.equal(s.estrelasDaEncomenda(f, { ...certo, tipo: 'fofinho' }, {}).estrelas, 0);
  assert.equal(s.estrelasDaEncomenda(f, { ...certo, faixa: 'liquido' }, {}).estrelas, 0);
  const conf = s.conferirPedido(f, { ...certo, enfeites: { estrelas: 1 } });
  assert.deepEqual(conf.enfeites, [{ id: 'estrelas', min: 3, tem: 1, ok: false }]);
  // a ordem das cores não importa
  const f2 = { ...f, cores: ['rosa', 'azul'] };
  assert.ok(s.conferirPedido(f2, { ...certo, cores: ['azul', 'rosa'] }).certo);
  // desafios
  assert.ok(s.cumpriuDesafio({ tipo: 'bolhas', alvo: 3 }, certo, { bolhas: 3 }));
  assert.ok(s.cumpriuDesafio({ tipo: 'esticar', alvo: 2 }, certo, { esticou: 2.1 }));
  assert.ok(!s.cumpriuDesafio({ tipo: 'rasgar' }, certo, { rasgos: 1 }), 'precisa juntar de novo');
  assert.ok(s.cumpriuDesafio({ tipo: 'rasgar' }, certo, { rasgos: 1, juntou: true }));
  assert.ok(s.cumpriuDesafio({ tipo: 'perfeito' }, certo, {}));
  assert.ok(!s.cumpriuDesafio({ tipo: 'perfeito' }, { qualidade: 80 }, {}));
});

test('slime: moedas das encomendas, com limite por dia', () => {
  assert.equal(s.moedasGanhas(0, 3), 30);
  assert.equal(s.moedasGanhas(1, 3), 10);
  assert.equal(s.moedasGanhas(3, 2), 0);
  const dia = new Date(2026, 11, 20, 10).getTime();
  let d = s.normalizarDados(null);
  let r = s.receberMoedas(d, 60, dia);
  assert.equal(r.ganhas, 60);
  r = s.receberMoedas(r.dados, 60, dia + 3600e3);
  assert.equal(r.ganhas, s.LIMITE_MOEDAS_DIA - 60);
  assert.equal(s.moedasRestantesHoje(r.dados, dia), 0);
  r = s.receberMoedas(r.dados, 20, dia + 86400e3);
  assert.equal(r.ganhas, 20, 'no outro dia volta');
  d = s.registrarFase(s.normalizarDados({}), 1, 2);
  assert.equal(d.moedas, 20);
  assert.equal(d.dados.fases[1], 2);
  assert.ok(s.faseLiberada(d.dados, 2) && !s.faseLiberada(d.dados, 3));
  assert.equal(s.proximaFase(d.dados), 2);
  assert.equal(s.totalEstrelas(d.dados), 2);
  const de2 = s.registrarFase(d.dados, 1, 3);
  assert.equal(de2.moedas, 5);
  assert.equal(s.registrarFase(de2.dados, 1, 1).dados.fases[1], 3, 'não perde estrelas');
});

test('slime: loja compra tipos, enfeites e potinhos com a carteira do app', () => {
  const r = s.comprar({ moedas: 100 }, null, 'tipo', 'geleia');
  assert.equal(r.carteira.moedas, 20);
  assert.ok(s.temTipo(r.dados, 'geleia'));
  assert.ok(s.temTipo(null, 'fofinho'), 'grátis');
  assert.match(s.comprar({ moedas: 10 }, null, 'tipo', 'holo').erro, /Faltam 140/);
  assert.match(s.comprar({ moedas: 999 }, r.dados, 'tipo', 'geleia').erro, /já tem/);
  assert.match(s.comprar({ moedas: 999 }, null, 'tipo', 'fofinho').erro, /não está à venda/);
  const e = s.comprar({ moedas: 80 }, null, 'enfeite', 'unicornio');
  assert.ok(s.temEnfeite(e.dados, 'unicornio') && e.carteira.moedas === 0);
  const p = s.comprar({ moedas: 50 }, null, 'pote', 'coracao');
  assert.ok(s.temPote(p.dados, 'coracao'));
  assert.match(s.comprar({ moedas: 50 }, null, 'nada', 'x').erro, /não está à venda/);
});

test('slime: estante guarda os potinhos (com limite) e tira', () => {
  let d = s.normalizarDados(null);
  for (let k = 0; k < s.MAX_ESTANTE + 3; k++) d = s.guardarNaEstante(d, { tipo: 'fofinho', cores: ['rosa'], enfeites: { estrelas: 2 }, qualidade: 90, faixa: 'perfeito', nome: `Slime ${k}`, pote: 'menta' }, 1000 + k);
  assert.equal(d.estante.length, s.MAX_ESTANTE);
  assert.equal(d.estante.at(-1).nome, `Slime ${s.MAX_ESTANTE + 2}`);
  assert.equal(d.estante.at(-1).pote, 'menta');
  d = s.apagarDaEstante(d, d.estante.at(-1).t);
  assert.equal(d.estante.length, s.MAX_ESTANTE - 1);
  assert.equal(s.guardarNaEstante(d, { tipo: 'inexistente' }).estante.length, s.MAX_ESTANTE - 1);
});

test('slime: conquistas saem dos números guardados e dão moedas uma vez só', () => {
  let d = s.registrarSlime(null, { tipo: 'fofinho', faixa: 'perfeito' });
  d = s.registrarBrincadeira(d, { apertos: 10, bolhas: 3, rasgos: 1, cores: 3, enfeites: 16 });
  const r = s.novasConquistas(d, 123);
  const ids = r.novas.map((c) => c.id).sort();
  assert.deepEqual(ids, ['enfeitado', 'esticou', 'marmore', 'perfeito', 'primeiro']);
  assert.equal(r.moedas, r.novas.reduce((t, c) => t + c.moedas, 0));
  assert.equal(r.dados.conquistas.primeiro, 123);
  assert.equal(s.novasConquistas(r.dados).novas.length, 0, 'não repete');
  let d2 = r.dados;
  for (const t of s.TIPOS_GRATIS) d2 = s.registrarSlime(d2, { tipo: t, faixa: 'duro' });
  d2 = s.registrarSlime(d2, { tipo: 'transparente', faixa: 'grudento' });
  const r2 = s.novasConquistas(d2);
  assert.deepEqual(r2.novas.map((c) => c.id).sort(), ['borracha', 'colecao', 'meleca']);
  assert.equal(r2.dados.stats.feitos, 6);
  assert.ok(sl(s.CONQUISTAS));
  function sl(lst) { return lst.length >= 12 && new Set(lst.map((c) => c.id)).size === lst.length; }
});

test('slime: normalizar descarta lixo e mesclar junta duas cópias sem perder nada', () => {
  const lixo = s.normalizarDados({ tipos: ['fofinho', 'geleia', 'zzz'], enfeites: ['estrelas', 'unicornio'], potes: ['classico', 'coroa'], fases: { 0: 3, 1: 9, 2: 'a', 31: 2, 5: 2 }, estante: [{ tipo: 'nada' }, { tipo: 'geleia', cores: ['rosa', 'xx'], enfeites: { estrelas: 3, foo: 2 }, t: 5 }], conquistas: { primeiro: 1, falsa: 2 }, stats: { feitos: -3, bolhas: 4.7, tipos: ['geleia', 'x'] }, moedasDia: { dia: '2026-12-20', ganhas: 999 } });
  assert.deepEqual(lixo.tipos, ['geleia'], 'só os que custam moedas ficam guardados');
  assert.deepEqual(lixo.enfeites, ['unicornio']);
  assert.deepEqual(lixo.potes, ['coroa']);
  assert.deepEqual(lixo.fases, { 1: 3, 5: 2 });
  assert.equal(lixo.estante.length, 1);
  assert.deepEqual(lixo.estante[0].cores, ['rosa']);
  assert.deepEqual(lixo.estante[0].enfeites, { estrelas: 3 });
  assert.equal(lixo.estante[0].nome, 'Gelatina de Morango');
  assert.deepEqual(Object.keys(lixo.conquistas), ['primeiro']);
  assert.equal(lixo.stats.feitos, 0);
  assert.equal(lixo.stats.bolhas, 4);
  assert.equal(lixo.moedasDia.ganhas, s.LIMITE_MOEDAS_DIA);
  const m = s.mesclarDados(
    { tipos: ['geleia'], fases: { 1: 1 }, estante: [{ tipo: 'fofinho', t: 5 }], conquistas: { primeiro: 1 }, stats: { feitos: 4, tipos: ['fofinho'] }, ultimo: 'crocante' },
    { tipos: ['holo'], enfeites: ['kiwi'], fases: { 1: 3, 2: 2 }, estante: [{ tipo: 'fofinho', t: 5 }, { tipo: 'manteiga', t: 7 }], conquistas: { perfeito: 2 }, stats: { feitos: 9, bolhas: 30, tipos: ['manteiga'], escuro: true } },
  );
  assert.deepEqual(m.tipos.sort(), ['geleia', 'holo']);
  assert.deepEqual(m.enfeites, ['kiwi']);
  assert.deepEqual(m.fases, { 1: 3, 2: 2 });
  assert.equal(m.estante.length, 2, 'o mesmo potinho não duplica');
  assert.deepEqual(Object.keys(m.conquistas).sort(), ['perfeito', 'primeiro']);
  assert.equal(m.stats.feitos, 9);
  assert.equal(m.stats.bolhas, 30);
  assert.deepEqual(m.stats.tipos.sort(), ['fofinho', 'manteiga']);
  assert.equal(m.stats.escuro, true);
  assert.equal(m.ultimo, 'crocante');
  assert.equal(s.mesclarDados(null, null), null);
});

test('slime: cor quente do termocrômico é outra cor', () => {
  const q = s.corQuente([180, 130, 255]);
  assert.ok(q.every((v) => v >= 0 && v <= 255));
  assert.ok(Math.abs(q[0] - 180) + Math.abs(q[1] - 130) + Math.abs(q[2] - 255) > 60);
});

test('física: a massa afunda onde aperta e volta, estica e rasga se puxar demais', () => {
  const m = F.criarMassa({ h: 15, fis: s.fisicaDe('fofinho', 1), limites: { tipo: 'caixa', x0: 0, y0: 0, x1: 390, y1: 560 } });
  const n = F.bolaDeMassa(m, 195, 170, 80);
  assert.ok(n > 80 && m.nl > n * 2);
  for (let k = 0; k < 20; k++) F.passo(m, 1 / 60);
  F.dedoDescer(m, 1, 195, 170, 'aperta');
  for (let k = 0; k < 20; k++) F.passo(m, 1 / 60);
  const fundo = Math.min(...m.z.slice(0, m.n));
  assert.ok(fundo < 0.5, 'afundou');
  F.dedoSubir(m, 1);
  for (let k = 0; k < 240; k++) F.passo(m, 1 / 60);
  assert.ok(Math.min(...m.z.slice(0, m.n)) > fundo + 0.3, 'voltou');
  assert.equal(F.pedacosGrandes(m), 1);
  F.dedoDescer(m, 2, 195, 240, 'puxa');
  let maior = 0;
  for (let k = 0; k < 200; k++) { F.dedoMover(m, 2, 195, Math.min(550, 240 + k * 3)); F.passo(m, 1 / 60); maior = Math.max(maior, F.esticamento(m, 80)); }
  assert.ok(maior > 1.5, 'esticou');
  assert.ok(F.pedacosGrandes(m, 6) >= 2, 'rasgou');
  for (let i = 0; i < m.n; i++) assert.ok(Number.isFinite(m.x[i]) && Number.isFinite(m.y[i]));
});

test('física: pedaços que se encostam grudam de novo', () => {
  const m = F.criarMassa({ h: 15, fis: s.fisicaDe('fofinho', 1), limites: { tipo: 'caixa', x0: 0, y0: 0, x1: 400, y1: 400 } });
  F.bolaDeMassa(m, 120, 200, 45);
  F.bolaDeMassa(m, 280, 200, 45);
  assert.equal(F.pedacosGrandes(m), 2);
  for (let k = 0; k < 240; k++) F.passo(m, 1 / 60, 8); // botão "juntar"
  assert.equal(F.pedacosGrandes(m), 1);
});

test('física: duro quebra antes de esticar muito; transparente estica mais', () => {
  const quandoRasga = (tipo, ponto) => {
    const m = F.criarMassa({ h: 15, fis: s.fisicaDe(tipo, ponto), limites: { tipo: 'caixa', x0: 0, y0: 0, x1: 390, y1: 560 } });
    F.bolaDeMassa(m, 195, 170, 80);
    for (let k = 0; k < 20; k++) F.passo(m, 1 / 60);
    F.dedoDescer(m, 1, 195, 242, 'puxa');
    for (let k = 0; k < 300; k++) {
      F.dedoMover(m, 1, 195, Math.min(550, 242 + k * 2)); F.passo(m, 1 / 60);
      if (k % 3 === 0 && F.pedacosGrandes(m, 4) > 1) return F.esticamento(m, 80);
    }
    return 9;
  };
  const duro = quandoRasga('fofinho', 1.8); const bom = quandoRasga('fofinho', 1); const vidro = quandoRasga('transparente', 1);
  assert.ok(duro < bom, `duro ${duro} < no ponto ${bom}`);
  assert.ok(vidro > bom, `transparente ${vidro} > fofinho ${bom}`);
});

test('física: na tigela a massa fica dentro e a colher mistura as cores', () => {
  const m = F.criarMassa({ h: 13, fis: s.fisicaDe('fofinho', 0), limites: { tipo: 'circulo', cx: 200, cy: 200, r: 120 } });
  m.atrito = 0;
  for (let k = 0; k < 40; k++) F.adicionarBolinha(m, 180 + (k % 7) * 4, 190 + Math.floor(k / 7) * 4, k < 20 ? [255, 255, 255] : [100, 180, 255]);
  m.mistura = 3;
  F.dedoDescer(m, 1, 200, 200, 'mexe', 20);
  for (let k = 0; k < 300; k++) { const a = k * 0.12; F.dedoMover(m, 1, 200 + Math.cos(a) * 60, 200 + Math.sin(a) * 60); F.passo(m, 1 / 60); }
  for (let i = 0; i < m.n; i++) assert.ok(Math.hypot(m.x[i] - 200, m.y[i] - 200) <= 120.01);
  const rs = Array.from(m.r.slice(0, m.n));
  assert.ok(Math.max(...rs) - Math.min(...rs) < 155, 'as cores se misturaram um pouco');
});

test('dados.js: prefs.slime fica guardado, vai na cópia de segurança e volta mesclado', async () => {
  const mapa = new Map();
  globalThis.localStorage = {
    get length() { return mapa.size; }, key: (k) => [...mapa.keys()][k] ?? null,
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null), setItem: (k, v) => mapa.set(k, String(v)), removeItem: (k) => mapa.delete(k),
  };
  mapa.set('mesa-de-jogos', JSON.stringify({ slime: { tipos: ['geleia'], fases: { 1: 2 }, estante: [{ tipo: 'fofinho', cores: ['rosa'], t: 5, nome: 'Fofura' }], lixo: 1 } }));
  const d = await import('../jogos/src/dados.js?slime=1');
  assert.deepEqual(d.prefs.slime.tipos, ['geleia']);
  assert.equal(d.prefs.slime.lixo, undefined);
  const copia = d.montarCopia([]);
  assert.equal(copia.slime.fases[1], 2);
  assert.equal(copia.slime.estante[0].nome, 'Fofura');
  d.prefs.slime = { tipos: ['holo'], fases: { 1: 3 } };
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.deepEqual(d.prefs.slime.tipos.sort(), ['geleia', 'holo']);
  assert.equal(d.prefs.slime.fases[1], 3);
  assert.equal(d.prefs.slime.estante.length, 1);
  // perfil sem o jogo ainda: null, e a tela cria na hora
  mapa.clear();
  const d2 = await import('../jogos/src/dados.js?slime=2');
  assert.equal(d2.prefs.slime, null);
});
