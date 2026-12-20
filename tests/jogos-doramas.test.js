import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as dr from '../jogos/src/doramas.js';

const { PERGUNTAS, CATEGORIAS, DIFICULDADES } = dr;

// ---------- Qualidade do banco de perguntas ----------

test('banco: pelo menos 400 perguntas, todas completas', () => {
  assert.ok(PERGUNTAS.length >= 400, `só ${PERGUNTAS.length}`);
  for (const q of PERGUNTAS) {
    assert.ok(q.p.length > 10 && q.p.length < 220, `pergunta de tamanho estranho: ${q.p}`);
    assert.ok(q.info && q.info.length > 10, `sem curiosidade: ${q.p}`);
    assert.ok(CATEGORIAS[q.cat], `categoria desconhecida em: ${q.p}`);
    assert.ok(DIFICULDADES[q.dif], `dificuldade desconhecida em: ${q.p}`);
  }
});

test('banco: 4 alternativas distintas e a certa entre elas', () => {
  for (const q of PERGUNTAS) {
    const { opcoes, certa } = dr.alternativas(q);
    assert.equal(opcoes.length, 4, q.p);
    assert.equal(new Set(opcoes.map((o) => o.trim().toLowerCase())).size, 4, `alternativas repetidas: ${q.p}`);
    assert.equal(opcoes[certa], q.c, q.p);
    for (const o of opcoes) assert.ok(o.trim().length > 0, `alternativa vazia: ${q.p}`);
  }
});

test('banco: nenhuma pergunta repetida', () => {
  const vistos = new Set();
  for (const q of PERGUNTAS) {
    const k = q.p.toLowerCase().replace(/\s+/g, ' ').trim();
    assert.ok(!vistos.has(k), `pergunta repetida: ${q.p}`);
    vistos.add(k);
  }
});

test('banco: texto sem marcas de rascunho', () => {
  for (const q of PERGUNTAS) {
    for (const t of [q.p, q.c, ...q.e, q.info]) {
      assert.ok(!/quer dizer, |… não|Não: |digo, |TODO|\?\?\?/.test(t), `rascunho em: ${t}`);
      assert.ok(!/<|>/.test(t), `HTML no texto: ${t}`);
    }
  }
});

test('banco: contagens mínimas por dificuldade', () => {
  const min = { facil: 90, medio: 110, dificil: 100, expert: 70 };
  for (const [d, n] of Object.entries(min)) assert.ok(dr.doNivel(d).length >= n, `${d}: ${dr.doNivel(d).length}`);
});

test('banco: contagens mínimas por categoria (atores, episódios e figurinos reforçados)', () => {
  const min = { atores: 80, episodios: 60, figurinos: 40, famosos: 30, personagens: 30, sinopse: 25, cultura: 25, coreano: 25, lugares: 15, musica: 15, premios: 20, cliches: 15 };
  for (const [c, n] of Object.entries(min)) assert.ok(dr.daCategoria(c).length >= n, `${c}: ${dr.daCategoria(c).length}`);
  for (const c of Object.keys(CATEGORIAS)) {
    const difs = new Set(dr.daCategoria(c).map((q) => q.dif));
    assert.equal(difs.size, 4, `${c} precisa ter perguntas nos quatro níveis`);
  }
});

test('banco: nenhuma pergunta usa palavras de temas pesados', () => {
  for (const q of PERGUNTAS) {
    const t = `${q.p} ${q.c} ${q.e.join(' ')} ${q.info}`.toLowerCase();
    assert.ok(!/\b(morre|morte|mata|matar|sangue|zumbi|assassin|suicíd|beijo na cama)\b/.test(t), `tema pesado: ${q.p}`);
  }
});

// ---------- Episódios ----------

test('episódios: mais de 30, cada um com 10 perguntas do próprio nível, sem repetir entre episódios', () => {
  assert.ok(dr.EPISODIOS.length >= 30, `${dr.EPISODIOS.length}`);
  const usadas = new Set();
  dr.EPISODIOS.forEach((ep, k) => {
    assert.equal(ep.n, k + 1);
    assert.equal(ep.ids.length, dr.POR_EPISODIO);
    for (const id of ep.ids) {
      const q = dr.porId.get(id);
      assert.equal(q.dif, ep.dif);
      assert.ok(!usadas.has(id), `pergunta ${id} em dois episódios`);
      usadas.add(id);
    }
  });
  for (const t of dr.TEMPORADAS) assert.ok(dr.EPISODIOS.some((e) => e.dif === t.dif), t.dif);
  // as temporadas vêm em ordem: fácil, médio, difícil e fã
  const ordem = dr.EPISODIOS.map((e) => dr.NIVEIS.indexOf(e.dif));
  assert.deepEqual(ordem, [...ordem].sort((a, b) => a - b));
});

test('episódios: as mesmas perguntas toda vez (sorteio com semente fixa)', async () => {
  const outra = await import('../jogos/src/doramas.js?de-novo=1');
  assert.deepEqual(outra.EPISODIOS.map((e) => e.ids), dr.EPISODIOS.map((e) => e.ids));
});

test('estrelas e desbloqueio', () => {
  assert.equal(dr.estrelasDe(10), 3);
  assert.equal(dr.estrelasDe(9), 2);
  assert.equal(dr.estrelasDe(8), 2);
  assert.equal(dr.estrelasDe(7), 1);
  assert.equal(dr.estrelasDe(6), 1);
  assert.equal(dr.estrelasDe(5), 0);
  const d = dr.dadosNovos();
  assert.ok(dr.liberado(d, 1));
  assert.ok(!dr.liberado(d, 2));
  d.episodios[1] = 1;
  assert.ok(dr.liberado(d, 2));
  assert.equal(dr.proximoEpisodio(d), 2);
});

// ---------- Sorteio ----------

test('sorteio: sem repetir e evitando as recentes', () => {
  const pool = dr.doNivel('facil');
  const recentes = pool.slice(0, pool.length - 10).map((q) => q.id);
  const s = dr.sortear(pool, 10, { recentes, rng: dr.gerador(1) });
  assert.equal(new Set(s.map((q) => q.id)).size, 10);
  for (const q of s) assert.ok(!recentes.includes(q.id), 'pegou uma recente com outras disponíveis');
  // quando faltam novas, usa as mais antigas primeiro
  const tudo = pool.map((q) => q.id);
  const s2 = dr.sortear(pool, 3, { recentes: tudo, rng: dr.gerador(2) });
  assert.deepEqual(s2.map((q) => q.id), tudo.slice(0, 3));
  const s3 = dr.sortear(pool, 5, { evitar: tudo.slice(0, pool.length - 2) });
  assert.equal(s3.length, 2);
});

test('desafio do dia: 5 perguntas, iguais no mesmo dia e diferentes em outro dia', () => {
  const a = dr.perguntasDoDia('2026-12-20').map((q) => q.id);
  const b = dr.perguntasDoDia('2026-12-20').map((q) => q.id);
  const c = dr.perguntasDoDia('2026-12-21').map((q) => q.id);
  assert.equal(a.length, dr.POR_DIA);
  assert.equal(new Set(a).size, dr.POR_DIA);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, c);
  assert.deepEqual(dr.perguntasDoDia('2026-01-05').map((q) => q.dif), ['facil', 'facil', 'medio', 'dificil', 'expert']);
});

// ---------- Pontos, moedas, ajudas ----------

test('pontos: nível, rapidez e combo', () => {
  assert.equal(dr.pontosDaResposta('facil', 1, 0), 100);
  assert.equal(dr.pontosDaResposta('facil', 1, dr.TEMPO_PERGUNTA), 150);
  assert.ok(dr.pontosDaResposta('expert', 1, 0) > dr.pontosDaResposta('dificil', 1, 0));
  assert.equal(dr.multiplicador(1), 1);
  assert.equal(dr.multiplicador(4), 1.5);
  assert.equal(dr.multiplicador(100), 3);
});

test('moedas: por estrela nova e com limite do dia', () => {
  assert.equal(dr.moedasDoEpisodio(0, 3), 15);
  assert.equal(dr.moedasDoEpisodio(1, 3), 6);
  assert.equal(dr.moedasDoEpisodio(3, 3), 0);
  assert.equal(dr.moedasDoEpisodio(2, 1), 0);
  assert.equal(dr.moedasDoModo('dia', 5), 15);
  assert.equal(dr.moedasDoModo('diaRepetido', 5), 0);
  assert.equal(dr.moedasDoModo('rapida', 7), 3);
  const agora = new Date(2026, 11, 20, 15).getTime();
  let d = dr.dadosNovos();
  let r = dr.receberMoedas(d, 50, agora);
  assert.equal(r.ganhas, 50);
  r = dr.receberMoedas(r.dados, 50, agora);
  assert.equal(r.ganhas, dr.LIMITE_MOEDAS_DIA - 50);
  assert.equal(dr.moedasRestantesHoje(r.dados, agora), 0);
  r = dr.receberMoedas(r.dados, 20, agora + 86400000);
  assert.equal(r.ganhas, 20, 'no dia seguinte o limite recomeça');
});

test('ajudas: começa com 2, compra, usa e elimina só erradas', () => {
  let d = dr.dadosNovos();
  for (const t of Object.keys(dr.AJUDAS)) assert.equal(d.ajudas[t], 2);
  assert.ok(dr.comprarAjuda({ moedas: 10 }, d, 'cinquenta').erro);
  const c = dr.comprarAjuda({ moedas: 100 }, d, 'cinquenta');
  assert.equal(c.carteira.moedas, 100 - dr.AJUDAS.cinquenta.preco);
  assert.equal(c.dados.ajudas.cinquenta, 3);
  d = c.dados;
  d = dr.usarAjuda(d, 'dica').dados;
  d = dr.usarAjuda(d, 'dica').dados;
  assert.ok(dr.usarAjuda(d, 'dica').erro);
  for (let k = 0; k < 50; k++) {
    const q = PERGUNTAS[k];
    const { opcoes, certa } = dr.alternativas(q);
    const fora = dr.eliminarDuas(opcoes, certa);
    assert.equal(fora.length, 2);
    assert.ok(!fora.includes(certa));
  }
  for (const q of PERGUNTAS) assert.match(dr.textoDica(q), /começa com “.” e tem \d+ letras?\./);
});

test('loja de temas', () => {
  const d = dr.dadosNovos();
  assert.deepEqual(d.temas, ['classico']);
  assert.ok(dr.comprarTema({ moedas: 10 }, d, 'seul').erro);
  const r = dr.comprarTema({ moedas: 500 }, d, 'seul');
  assert.equal(r.carteira.moedas, 300);
  assert.equal(r.dados.tema, 'seul');
  assert.ok(dr.comprarTema({ moedas: 500 }, r.dados, 'seul').erro);
});

// ---------- Partida, conquistas, figurinhas ----------

test('fechar partida: estrelas, moedas, recorde, conquista e figurinha', () => {
  const agora = new Date(2026, 11, 20, 10).getTime();
  let d = dr.dadosNovos();
  const ep = dr.episodio(1);
  let combo = 0;
  for (const id of ep.ids) { combo += 1; d = dr.registrarResposta(d, dr.porId.get(id), true, combo); }
  const r = dr.fecharPartida(d, { modo: 'episodio', episodio: 1, dif: 'facil', acertos: 10, total: 10, pontos: 1500, erros: 0 }, { agora, rng: () => 0 });
  assert.equal(r.estrelas, 3);
  assert.equal(r.moedas, 15);
  assert.ok(r.recorde);
  assert.equal(r.dados.episodios[1], 3);
  assert.equal(r.dados.stats.perfeitos, 1);
  const ids = r.novasConquistas.map((c) => c.id);
  for (const id of ['primeira', 'combo5', 'combo10', 'perfeito']) assert.ok(ids.includes(id), id);
  assert.ok(r.ajudasGanhas.length >= 1, 'episódio perfeito dá uma ajuda');
  // jogar de novo com menos estrelas não tira nada nem dá moedas
  const r2 = dr.fecharPartida(r.dados, { modo: 'episodio', episodio: 1, dif: 'facil', acertos: 6, total: 10, pontos: 300, erros: 4 }, { agora });
  assert.equal(r2.dados.episodios[1], 3);
  assert.equal(r2.moedas, 0);
  assert.equal(r2.novasConquistas.length, 0);
  // figurinha por categoria
  let f = dr.dadosNovos();
  const atores = dr.daCategoria('atores').slice(0, 15);
  for (const q of atores) f = dr.registrarResposta(f, q, true, 1);
  const v = dr.verificarPremios(f, agora);
  assert.ok(v.novasFigurinhas.some((x) => x.id === 'estrela'));
});

test('desafio do dia só premia uma vez', () => {
  const agora = new Date(2026, 11, 20, 10).getTime();
  const d = dr.dadosNovos();
  assert.ok(!dr.fezDesafioHoje(d, agora));
  const r = dr.fecharPartida(d, { modo: 'dia', acertos: 4, total: 5, pontos: 800, erros: 1 }, { agora });
  assert.equal(r.moedas, 12);
  assert.ok(dr.fezDesafioHoje(r.dados, agora));
  assert.equal(r.dados.stats.dias, 1);
  const r2 = dr.fecharPartida(r.dados, { modo: 'diaRepetido', acertos: 5, total: 5, pontos: 900, erros: 0 }, { agora });
  assert.equal(r2.moedas, 0);
  assert.equal(r2.dados.stats.dias, 1);
});

test('títulos sobem com os acertos', () => {
  assert.equal(dr.tituloDe(0).nome, 'Iniciante');
  assert.equal(dr.tituloDe(25).nome, 'Dorameira(o)');
  assert.equal(dr.tituloDe(150).nome, 'Oppa/Unnie dos Doramas');
  assert.equal(dr.tituloDe(1000).nome, 'Lenda da Hallyu');
  assert.equal(dr.tituloDe(1000).proximo, null);
  assert.equal(dr.tituloDe(10).proximo.nome, 'Dorameira(o)');
});

test('conquistas e figurinhas têm ids únicos', () => {
  assert.equal(new Set(dr.CONQUISTAS.map((c) => c.id)).size, dr.CONQUISTAS.length);
  assert.equal(new Set(dr.FIGURINHAS.map((c) => c.id)).size, dr.FIGURINHAS.length);
  for (const f of dr.FIGURINHAS) if (f.cat) assert.ok(dr.daCategoria(f.cat).length >= f.meta, f.id);
});

// ---------- Dados guardados ----------

test('normalizar: dados estranhos viram dados válidos', () => {
  const d = dr.normalizarDados({ episodios: { 1: 3, 2: 9, 999: 2, x: 1, 3: -1 }, ajudas: { pular: 500, dica: 'a' }, temas: ['seul', 'inventado'], tema: 'inventado', stats: { acertos: 12, porCat: { atores: 3, nada: 4 } }, recentes: [1, 2, 999999], conquistas: { primeira: 5, falsa: 1 } });
  assert.deepEqual(d.episodios, { 1: 3, 2: 3 });
  assert.equal(d.ajudas.pular, 99);
  assert.equal(d.ajudas.dica, 0);
  assert.equal(d.ajudas.tempo, 2);
  assert.deepEqual(d.temas, ['classico', 'seul']);
  assert.equal(d.tema, 'classico');
  assert.equal(d.stats.acertos, 12);
  assert.deepEqual(d.stats.porCat, { atores: 3 });
  assert.deepEqual(d.recentes, [1, 2]);
  assert.deepEqual(d.conquistas, { primeira: 5 });
  assert.equal(d.relogio, true);
  assert.deepEqual(dr.normalizarDados(null), dr.dadosNovos());
});

test('mesclar: vale o melhor dos dois lados', () => {
  const a = { episodios: { 1: 3, 2: 1 }, ajudas: { pular: 5 }, temas: ['jeju'], tema: 'jeju', stats: { acertos: 30, porCat: { atores: 5 } }, conquistas: { primeira: 200 }, recordes: { 'rapida-facil': 900 } };
  const b = { episodios: { 2: 3, 3: 2 }, ajudas: { pular: 1, dica: 7 }, temas: ['seul'], tema: 'seul', stats: { acertos: 50, porCat: { atores: 2, cultura: 4 } }, conquistas: { primeira: 100, cem: 300 }, recordes: { 'rapida-facil': 500, relogio: 3 } };
  const m = dr.mesclarDados(a, b);
  assert.deepEqual(m.episodios, { 1: 3, 2: 3, 3: 2 });
  assert.equal(m.ajudas.pular, 5);
  assert.equal(m.ajudas.dica, 7);
  assert.deepEqual(m.temas.sort(), ['classico', 'jeju', 'seul']);
  assert.equal(m.tema, 'jeju', 'a escolha do aparelho fica');
  assert.equal(m.stats.acertos, 50);
  assert.deepEqual(m.stats.porCat, { atores: 5, cultura: 4 });
  assert.deepEqual(m.conquistas, { primeira: 100, cem: 300 });
  assert.equal(m.recordes['rapida-facil'], 900);
  assert.equal(m.recordes.relogio, 3);
});

test('dados.js: prefs.doramas fica guardado e vai na cópia de segurança', async () => {
  const m = new Map();
  globalThis.localStorage = {
    get length() { return m.size; }, key: (k) => [...m.keys()][k] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
  };
  m.set('mesa-de-jogos', JSON.stringify({ doramas: { episodios: { 1: 2 }, stats: { acertos: 9 } }, desconhecida: 1 }));
  const d = await import('../jogos/src/dados.js?doramas=1');
  assert.equal(d.prefs.doramas.episodios[1], 2);
  assert.equal(d.prefs.desconhecida, undefined);
  const copia = d.montarCopia([]);
  assert.equal(copia.doramas.stats.acertos, 9);
  d.prefs.doramas = { episodios: { 2: 1 }, stats: { acertos: 3 } };
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.equal(d.prefs.doramas.episodios[1], 2);
  assert.equal(d.prefs.doramas.episodios[2], 1);
  assert.equal(d.prefs.doramas.stats.acertos, 9);
  d.guardar();
  assert.equal(JSON.parse(m.get('mesa-de-jogos')).doramas.episodios[1], 2);
});
