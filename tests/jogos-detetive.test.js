import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as dt from '../jogos/src/detetive.js';

const NIVEIS = ['facil', 'medio', 'dificil'];
const MODOS = ['brasil', 'mundo'];

// Joga certo: investiga os três lugares de cada cidade, anota as características e voa
// para a cidade certa; na última, acha o esconderijo só no último lugar (pior caso).
function jogarCerto(caso, { anotar = true } = {}) {
  const est = dt.novoEstado(caso);
  const n = caso.rota.length - 1;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      const f = dt.investigar(caso, est, k);
      if (anotar && f.tipo === 'traco') dt.anotar(est, f.cat, f.valor);
    }
    dt.viajar(caso, est, caso.rota[i + 1]);
  }
  const ordem = [0, 1, 2].filter((k) => k !== caso.final.escondido).concat(caso.final.escondido);
  for (const k of ordem) dt.investigar(caso, est, k);
  return est;
}

test('a quadrilha: duas características diferentes sempre apontam um suspeito só', () => {
  assert.equal(dt.SUSPEITOS.length, 8);
  for (const cat of dt.CATEGORIAS) {
    for (const v of dt.VALORES[cat.id]) assert.equal(dt.SUSPEITOS.filter((s) => s[cat.id] === v.id).length, 2, `${cat.id}:${v.id}`);
  }
  for (const s of dt.SUSPEITOS) {
    for (const a of dt.CATEGORIAS) for (const b of dt.CATEGORIAS) {
      if (a === b) continue;
      assert.equal(dt.mandado({ [a.id]: s[a.id], [b.id]: s[b.id] }), s.id);
    }
    assert.equal(dt.filtrar({ cor: s.cor }).length, 2, 'uma característica só ainda deixa dúvida');
  }
});

test('filtro do caderno e mandado', () => {
  assert.equal(dt.filtrar({}).length, 8);
  assert.equal(dt.mandado({}), null);
  assert.deepEqual(dt.filtrar({ cor: 'laranja' }).map((s) => s.id), ['gato', 'raposa']);
  assert.equal(dt.mandado({ cor: 'laranja', acessorio: 'oculos' }), 'raposa');
  assert.equal(dt.filtrar({ cor: 'laranja', acessorio: 'cartola' }).length, 0, 'combinação impossível');
  assert.equal(dt.mandado({ cor: 'laranja', acessorio: 'cartola' }), null);
  const est = dt.novoEstado(dt.gerarCaso('brasil', 'facil', dt.semente(1)));
  dt.anotar(est, 'cor', 'cinza');
  assert.equal(est.marcas.cor, 'cinza');
  dt.anotar(est, 'cor', 'cinza');
  assert.equal(est.marcas.cor, undefined, 'tocar de novo desmarca');
});

test('dados das cidades: completos, sem repetição e com pistas suficientes', () => {
  assert.ok(dt.CIDADES.brasil.length >= 40, 'as 27 capitais e mais cidades famosas');
  assert.ok(dt.CIDADES.mundo.length >= 45);
  for (const m of MODOS) {
    const ids = new Set(); const nomes = new Set();
    for (const c of dt.CIDADES[m]) {
      assert.ok(!ids.has(c.id), `id repetido ${c.id}`); ids.add(c.id);
      assert.ok(!nomes.has(c.nome), `nome repetido ${c.nome}`); nomes.add(c.nome);
      assert.ok(c.diretas.length >= 2 && c.indiretas.length >= 3, `${m}/${c.id}: pistas`);
      assert.ok(Math.abs(c.lat) <= 70 && Math.abs(c.lon) <= 180);
      assert.ok(c.tesouro && c.cor && c.cena);
      for (const t of [...c.diretas, ...c.indiretas]) assert.match(t, /\{Ele\}/, `${c.id}: "${t}"`);
      if (m === 'mundo') assert.ok(c.pais && c.bandeira);
      else assert.match(c.uf, /^[A-Z]{2}$/);
    }
    // As 27 primeiras são as capitais, uma por estado (e o DF).
    assert.equal(new Set(dt.CIDADES.brasil.slice(0, 27).map((c) => c.uf)).size, 27, 'um estado por capital');
  }
  // As pistas de uma cidade não podem citar o nome de outra cidade do mesmo modo
  // (senão a pista apontaria para o lugar errado).
  for (const m of MODOS) {
    for (const c of dt.CIDADES[m]) {
      for (const outra of dt.CIDADES[m]) {
        if (outra === c || outra.nome.length < 5) continue;
        // Única exceção: o Rio "foi capital até Brasília ficar pronta" (Brasília não é a resposta).
        if (c.id === 'rio' && outra.id === 'bsb') continue;
        for (const t of [...c.diretas, ...c.indiretas, c.tesouro]) assert.ok(!new RegExp(`\\b${outra.nome}\\b`).test(t), `${m}/${c.id} cita ${outra.nome}: "${t}"`);
      }
    }
  }
});

test('caso gerado: rota sem repetir, opções com a certa e 3 erradas fora da rota', () => {
  for (const m of MODOS) for (const nivel of NIVEIS) for (let s = 1; s <= 60; s++) {
    const caso = dt.gerarCaso(m, nivel, dt.semente(s * 7 + 1));
    const n = dt.NIVEIS[nivel].cidades;
    assert.equal(caso.rota.length, n + 1);
    assert.equal(new Set(caso.rota).size, n + 1);
    assert.equal(caso.paradas.length, n);
    caso.paradas.forEach((p, i) => {
      assert.equal(p.cidade, caso.rota[i]);
      assert.equal(p.opcoes.length, 4);
      assert.equal(new Set(p.opcoes).size, 4);
      assert.equal(p.opcoes.filter((id) => id === caso.rota[i + 1]).length, 1, 'a certa aparece uma vez');
      for (const id of p.opcoes) if (id !== caso.rota[i + 1]) assert.ok(!caso.rota.includes(id), 'errada fora da rota');
      assert.equal(p.lugares.length, 3);
      assert.equal(new Set(p.lugares.map((l) => l.lugar)).size, 3);
    });
    assert.ok(caso.final.escondido >= 0 && caso.final.escondido < 3);
    assert.equal(caso.tesouro, dt.cidade(m, caso.rota[0]).tesouro);
  }
});

test('as pistas da cidade certa apontam o próximo destino', () => {
  for (const m of MODOS) for (const nivel of NIVEIS) for (let s = 1; s <= 40; s++) {
    const caso = dt.gerarCaso(m, nivel, dt.semente(s));
    const v = dt.suspeito(caso.vilao);
    caso.paradas.forEach((p, i) => {
      const prox = dt.cidade(m, caso.rota[i + 1]);
      const validas = [...prox.diretas, ...prox.indiretas].map((t) => dt.comPronome(t, v.pronome));
      const destino = p.lugares.filter((l) => l.tipo === 'destino');
      assert.ok(destino.length >= 2);
      for (const l of destino) assert.ok(validas.includes(l.texto), `${l.texto} não é de ${prox.nome}`);
      assert.equal(new Set(destino.map((l) => l.texto)).size, destino.length, 'sem pista repetida');
      // As pistas não falam de nenhuma das cidades erradas.
      for (const id of p.opcoes) {
        if (id === prox.id) continue;
        const errada = dt.cidade(m, id);
        const delas = [...errada.diretas, ...errada.indiretas].map((t) => dt.comPronome(t, v.pronome));
        for (const l of destino) assert.ok(!delas.includes(l.texto));
      }
      if (nivel === 'facil') assert.ok(destino.filter((l) => prox.diretas.map((t) => dt.comPronome(t, v.pronome)).includes(l.texto)).length >= 2, 'fácil: pistas diretas');
      if (nivel === 'dificil') for (const l of destino) assert.ok(prox.indiretas.map((t) => dt.comPronome(t, v.pronome)).includes(l.texto), 'difícil: pistas indiretas');
    });
  }
});

test('as características contadas são do trapalhão e bastam para o mandado', () => {
  for (const m of MODOS) for (const nivel of NIVEIS) for (let s = 1; s <= 40; s++) {
    const caso = dt.gerarCaso(m, nivel, dt.semente(s + 100));
    const v = dt.suspeito(caso.vilao);
    const tracos = caso.paradas.flatMap((p) => p.lugares.filter((l) => l.tipo === 'traco'));
    assert.equal(tracos.length, dt.NIVEIS[nivel].tracos);
    assert.equal(new Set(tracos.map((t) => t.cat)).size, tracos.length, 'categorias diferentes');
    for (const t of tracos) assert.equal(v[t.cat], t.valor);
    assert.equal(caso.paradas[0].lugares.filter((l) => l.tipo === 'traco').length, 1, 'a primeira pista sobre o trapalhão vem logo na primeira cidade');
    const marcas = Object.fromEntries(tracos.map((t) => [t.cat, t.valor]));
    assert.equal(dt.mandado(marcas), caso.vilao);
    if (nivel === 'facil') assert.equal(tracos.length, 2, 'no fácil, 2 características bastam');
  }
});

test('o prazo basta para quem joga certo em cada nível, e é mais justo no difícil', () => {
  for (const m of MODOS) for (const nivel of NIVEIS) for (let s = 1; s <= 40; s++) {
    const caso = dt.gerarCaso(m, nivel, dt.semente(s + 500));
    const est = jogarCerto(caso);
    assert.equal(est.fim, 'preso', `${m}/${nivel}/${s}`);
    assert.ok(est.tempo <= caso.prazo);
    assert.equal(est.tempo, dt.prazoMinimo(dt.NIVEIS[nivel].cidades) + dt.horasDeCapangas(caso), 'só os capangas tiram horas a mais');
  }
  const folga = (n) => dt.NIVEIS[n].folga;
  assert.ok(folga('facil') > folga('medio') && folga('medio') > folga('dificil'));
  // Folga do fácil dá para errar 3 viagens (ida, uma investigação e volta).
  assert.ok(folga('facil') >= 3 * (2 * dt.HORAS.viajar + dt.HORAS.investigar));
  assert.ok(folga('dificil') >= 2 * dt.HORAS.viajar, 'no difícil ainda dá para errar uma vez');
});

test('sem mandado, ou com o mandado errado, o trapalhão foge', () => {
  const caso = dt.gerarCaso('mundo', 'medio', dt.semente(9));
  assert.equal(jogarCerto(caso, { anotar: false }).fim, 'semMandado');
  const v = dt.suspeito(caso.vilao);
  const outro = dt.SUSPEITOS.find((s) => s.cor !== v.cor && s.acessorio !== v.acessorio);
  const est = dt.novoEstado(caso);
  est.marcas = { cor: outro.cor, acessorio: outro.acessorio };
  for (let i = 0; i < caso.rota.length - 1; i++) dt.viajar(caso, est, caso.rota[i + 1]);
  dt.investigar(caso, est, caso.final.escondido);
  assert.equal(est.fim, 'mandadoErrado');
});

test('cidade errada: ninguém viu nada, só dá para voltar e o caminho certo continua', () => {
  const caso = dt.gerarCaso('brasil', 'medio', dt.semente(3));
  const est = dt.novoEstado(caso);
  const errada = caso.paradas[0].opcoes.find((id) => id !== caso.rota[1]);
  dt.viajar(caso, est, errada);
  assert.equal(est.passo, 0);
  assert.equal(dt.indiceNaRota(caso, est), -1);
  for (let k = 0; k < 3; k++) assert.equal(dt.investigar(caso, est, k).tipo, 'beco');
  assert.equal(dt.lugaresAqui(caso, est).length, 3);
  const op = dt.opcoesDeViagem(caso, est);
  assert.deepEqual(op, { destinos: [], anterior: caso.rota[0] });
  assert.throws(() => dt.viajar(caso, est, caso.rota[1]), 'de uma cidade errada não se pula para a certa');
  dt.viajar(caso, est, caso.rota[0]);
  assert.equal(est.onde, caso.rota[0]);
  const antes = est.tempo;
  dt.investigar(caso, est, 0);
  dt.investigar(caso, est, 0);
  assert.equal(est.tempo, antes + dt.HORAS.investigar, 'rever um lugar já investigado não gasta tempo');
  dt.viajar(caso, est, caso.rota[1]);
  assert.equal(est.passo, 1);
  // Voltar para a cidade anterior da rota mostra as mesmas pistas de antes.
  assert.equal(dt.opcoesDeViagem(caso, est).anterior, caso.rota[0]);
  dt.viajar(caso, est, caso.rota[0]);
  assert.equal(dt.fala(caso, est, 1).texto, caso.paradas[0].lugares[1].texto);
  assert.equal(est.passo, 1, 'voltar não desfaz o progresso');
});

test('cidade final: testemunhas avisam que está perto, e acabar o prazo faz perder', () => {
  const caso = dt.gerarCaso('mundo', 'facil', dt.semente(12));
  const est = dt.novoEstado(caso);
  for (let i = 0; i < caso.rota.length - 1; i++) dt.viajar(caso, est, caso.rota[i + 1]);
  assert.ok(dt.naCidadeFinal(caso, est));
  assert.deepEqual(dt.opcoesDeViagem(caso, est).destinos, []);
  const outro = [0, 1, 2].find((k) => k !== caso.final.escondido);
  assert.equal(dt.investigar(caso, est, outro).tipo, 'perto');
  assert.equal(est.fim, null);

  const lento = dt.novoEstado(caso);
  const errada = caso.paradas[0].opcoes.find((id) => id !== caso.rota[1]);
  let voos = 0;
  while (!lento.fim) { dt.viajar(caso, lento, lento.onde === errada ? caso.rota[0] : errada); voos++; }
  assert.equal(lento.fim, 'tempo');
  assert.ok(lento.tempo > caso.prazo);
  assert.equal(voos, Math.floor(caso.prazo / dt.HORAS.viajar) + 1);
  assert.equal(dt.investigar(caso, lento, 0), null, 'depois do fim nada acontece');
});

test('mesma semente, mesmo caso; relógio e álbum', () => {
  assert.deepEqual(dt.gerarCaso('mundo', 'dificil', dt.semente(77)), dt.gerarCaso('mundo', 'dificil', dt.semente(77)));
  assert.notDeepEqual(dt.gerarCaso('mundo', 'dificil', dt.semente(77)), dt.gerarCaso('mundo', 'dificil', dt.semente(78)));
  assert.deepEqual(dt.horario(0), { dia: 0, hora: 8, nomeDia: 'segunda-feira', texto: 'segunda, 8h' });
  assert.equal(dt.horario(20).texto, 'terça, 4h');
  assert.equal(dt.horario(24 * 6 + 16).texto, 'segunda, 0h');
  assert.equal(dt.comPronome('{Ele} disse que {ele} ia.', 'ela'), 'Ela disse que ela ia.');
  const hist = [
    { j: 'detetive', r: 'vitoria', modo: 'brasil', cidades: ['rio', 'sp'] },
    { j: 'detetive', r: 'vitoria', modo: 'mundo', cidades: ['rio', 'paris', 'nada'] },
    { j: 'detetive', r: 'derrota', modo: 'brasil', cidades: ['bh'] },
    { j: 'velha', r: 'vitoria' },
  ];
  const a = dt.album(hist);
  assert.deepEqual([...a.brasil].sort(), ['rio', 'sp']);
  assert.deepEqual([...a.mundo].sort(), ['paris', 'rio']);
  assert.equal(dt.casosResolvidos(hist), 2);
  assert.deepEqual(dt.MOEDAS, { facil: 20, medio: 35, dificil: 50 });
});

// ---------- Novelinha ----------

// Joga certo guardando as cenas que aconteceram, cidade a cidade.
function jogarCertoComCenas(caso) {
  const est = dt.novoEstado(caso);
  const n = caso.rota.length - 1;
  const cenas = [];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      const f = dt.investigar(caso, est, k);
      if (f.evento) cenas.push({ ...f.evento, onde: est.onde, momento: 'investigar' });
      if (f.tipo === 'traco') dt.anotar(est, f.cat, f.valor);
    }
    dt.viajar(caso, est, caso.rota[i + 1]);
    if (est.evento) cenas.push({ ...est.evento, onde: est.onde, momento: 'chegar' });
  }
  const ordem = [0, 1, 2].filter((k) => k !== caso.final.escondido).concat(caso.final.escondido);
  for (const k of ordem) { const f = dt.investigar(caso, est, k); assert.equal(f.evento, undefined, 'na cidade final a perseguição é outra cena'); }
  return { est, cenas };
}

test('novelinha: só nas cidades da rota, no máximo uma vez por cidade, e o prazo ainda basta', () => {
  let correndo = 0; let capangas = 0; let total = 0; let cidades = 0;
  for (const m of MODOS) for (const nivel of NIVEIS) for (let s = 1; s <= 60; s++) {
    const caso = dt.gerarCaso(m, nivel, dt.semente(s + 900));
    const plano = dt.planoDaNovela(caso);
    const n = caso.rota.length - 1;
    assert.equal(plano.length, n, 'uma entrada por cidade com testemunhas');
    assert.ok(plano.some((p) => p?.tipo === 'correndo'), 'o trapalhão aparece correndo pelo menos uma vez');
    assert.ok(plano.filter((p) => p?.tipo === 'capanga').length <= dt.MAX_CAPANGAS);
    assert.ok(plano[0] === null || plano[0].quando === 'investigar', 'na cidade do roubo, só ao investigar');
    for (const p of plano) {
      if (!p) continue;
      if (p.tipo === 'correndo') assert.ok(dt.objeto(p.objeto), p.objeto);
      else assert.ok(dt.capanga(p.capanga) && p.horas === dt.HORAS.capanga);
    }
    const { est, cenas } = jogarCertoComCenas(caso);
    assert.equal(est.fim, 'preso', `${m}/${nivel}/${s}`);
    assert.ok(est.tempo <= caso.prazo, 'o prazo basta mesmo com os capangas');
    assert.ok(caso.prazo - est.tempo >= dt.NIVEIS[nivel].folga - dt.MAX_CAPANGAS * dt.HORAS.capanga);
    const onde = cenas.map((c) => c.onde);
    assert.equal(new Set(onde).size, onde.length, 'no máximo uma cena por cidade');
    for (const c of cenas) {
      const i = caso.rota.indexOf(c.onde);
      assert.ok(i >= 0 && i < n, 'só em cidades da rota, antes da final');
      assert.equal(c.momento, c.quando);
      assert.deepEqual({ ...plano[i], cidade: c.onde }, { tipo: c.tipo, quando: c.quando, vez: c.vez, horas: c.horas, cidade: c.cidade, ...(c.objeto ? { objeto: c.objeto } : { capanga: c.capanga }) });
    }
    // Quem investiga tudo vê todas as cenas do plano.
    assert.equal(cenas.length, plano.filter(Boolean).length);
    total += cenas.length; cidades += n;
    correndo += cenas.filter((c) => c.tipo === 'correndo').length;
    capangas += cenas.filter((c) => c.tipo === 'capanga').length;
  }
  assert.ok(total / cidades > 0.55 && total / cidades < 0.95, `cerca de uma vez por cidade, mas nem sempre (${(total / cidades).toFixed(2)})`);
  assert.ok(capangas > 0 && capangas < correndo, 'capangas aparecem às vezes');
});

test('novelinha: nunca na cidade errada, e não repete ao voltar para a cidade', () => {
  for (let s = 1; s <= 80; s++) {
    const caso = dt.gerarCaso(s % 2 ? 'brasil' : 'mundo', 'medio', dt.semente(s + 3000));
    const plano = dt.planoDaNovela(caso);
    const est = dt.novoEstado(caso);
    for (let k = 0; k < 3; k++) dt.investigar(caso, est, k);
    for (const errada of caso.paradas[0].opcoes.filter((id) => id !== caso.rota[1])) {
      dt.viajar(caso, est, errada);
      assert.equal(est.evento, undefined, 'chegar na cidade errada não mostra o trapalhão');
      for (let k = 0; k < 3; k++) assert.equal(dt.investigar(caso, est, k).evento, undefined);
      dt.viajar(caso, est, caso.rota[0]);
      assert.equal(est.evento, undefined, 'voltar para a cidade do roubo não repete');
    }
    dt.viajar(caso, est, caso.rota[1]);
    const viu = Boolean(est.evento) || [0, 1, 2].some((k) => dt.investigar(caso, est, k).evento);
    assert.equal(viu, Boolean(plano[1]));
    dt.viajar(caso, est, caso.rota[0]);
    dt.viajar(caso, est, caso.rota[1]);
    assert.equal(est.evento, undefined, 'a mesma cidade não tem cena duas vezes');
  }
});

test('novelinha: determinística pela semente e funciona com casos salvos antigos (v:1)', () => {
  const a = dt.gerarCaso('mundo', 'dificil', dt.semente(41));
  const b = dt.gerarCaso('mundo', 'dificil', dt.semente(41));
  assert.equal(typeof a.semente, 'number');
  assert.deepEqual(dt.planoDaNovela(a), dt.planoDaNovela(b));
  const planos = new Set();
  for (let s = 1; s <= 20; s++) planos.add(JSON.stringify(dt.planoDaNovela(dt.gerarCaso('mundo', 'dificil', dt.semente(s)))));
  assert.ok(planos.size > 10, 'casos diferentes, cenas diferentes');
  // Salvamento antigo: caso sem semente e estado sem `novela`, passando por JSON.
  const antigo = JSON.parse(JSON.stringify(a));
  delete antigo.semente;
  const estAntigo = JSON.parse(JSON.stringify(dt.novoEstado(antigo)));
  delete estAntigo.novela;
  assert.deepEqual(dt.planoDaNovela(antigo), dt.planoDaNovela(JSON.parse(JSON.stringify(antigo))));
  for (let i = 0; i < antigo.rota.length - 1; i++) {
    for (let k = 0; k < 3; k++) { const f = dt.investigar(antigo, estAntigo, k); if (f.tipo === 'traco') dt.anotar(estAntigo, f.cat, f.valor); }
    dt.viajar(antigo, estAntigo, antigo.rota[i + 1]);
  }
  for (let k = 0; k < 3 && !estAntigo.fim; k++) dt.investigar(antigo, estAntigo, k);
  assert.equal(estAntigo.fim, 'preso');
  assert.ok(estAntigo.tempo <= antigo.prazo);
});

test('capanga gasta 1 hora e pode acabar o prazo', () => {
  let achou = false;
  for (let s = 1; s <= 200 && !achou; s++) {
    const caso = dt.gerarCaso('brasil', 'facil', dt.semente(s + 7000));
    const plano = dt.planoDaNovela(caso);
    const i = plano.findIndex((p) => p?.tipo === 'capanga' && p.quando === 'chegar');
    if (i < 1) continue;
    achou = true;
    const est = dt.novoEstado(caso);
    for (let j = 0; j < i - 1; j++) dt.viajar(caso, est, caso.rota[j + 1]);
    const antes = est.tempo;
    est.tempo = caso.prazo - dt.HORAS.viajar; // chega com o tempo justinho
    dt.viajar(caso, est, caso.rota[i]);
    assert.equal(est.evento?.tipo, 'capanga');
    assert.equal(est.tempo, caso.prazo + dt.HORAS.capanga);
    assert.equal(est.fim, 'tempo', 'o atraso do capanga pode estourar o prazo');
    assert.ok(antes >= 0);
  }
  assert.ok(achou, 'achou um caso com capanga na chegada');
});

// ---------- Cidades novas ----------

const CAPITAIS_MUNDO = new Set(['roma', 'madri', 'londres', 'toquio']);
const ESTADOS = { PR: /Paraná|paranaense/, MG: /Minas Gerais|[Mm]ineir/, RS: /Rio Grande do Sul|gaúch/, MS: /Mato Grosso do Sul|sul-mato-grossense/,
  PE: /Pernambuco|pernambucan/, PB: /Paraíba|paraiban/, AM: /estado do Amazonas|amazonense|capital do Amazonas/, BA: /Bahia|baian/, SC: /Santa Catarina|catarinense/,
  SP: /paulista/, RJ: /fluminense/ };
const PAISES = { 'Itália': /Itália|italian/, Espanha: /Espanha|espanhol/, 'Estados Unidos': /Estados Unidos|americano|EUA/, 'Japão': /Japão|japonês|japonesa/ };

test('cidades novas: as famosas que não são capitais e as do mundo, com dados certinhos', () => {
  const br = dt.CIDADES.brasil.map((c) => c.id);
  for (const id of ['foz', 'ouropreto', 'gramado', 'paraty', 'bonito', 'petropolis', 'noronha', 'santos', 'campina', 'caruaru', 'parintins', 'portoseguro', 'blumenau', 'lencois', 'holambra']) assert.ok(br.includes(id), id);
  const mu = dt.CIDADES.mundo.map((c) => c.id);
  for (const id of ['veneza', 'madri', 'viena', 'praga', 'bangkok', 'seul', 'singapura', 'havana', 'bogota', 'saofrancisco', 'losangeles', 'marrakech', 'panama', 'edimburgo', 'dublin', 'copenhague', 'oslo', 'kyoto', 'kualalumpur', 'quito']) assert.ok(mu.includes(id), id);
  // Coordenadas no lugar certo do mapa (conferência grossa).
  const perto = (m, id, lon, lat) => { const c = dt.cidade(m, id); assert.ok(Math.abs(c.lon - lon) < 1.5 && Math.abs(c.lat - lat) < 1.5, `${id}: ${c.lon}, ${c.lat}`); };
  perto('brasil', 'foz', -54.6, -25.5); perto('brasil', 'noronha', -32.4, -3.9); perto('brasil', 'parintins', -56.7, -2.6); perto('brasil', 'gramado', -50.9, -29.4);
  perto('mundo', 'singapura', 103.8, 1.3); perto('mundo', 'quito', -78.5, -0.2); perto('mundo', 'havana', -82.4, 23.1); perto('mundo', 'oslo', 10.8, 59.9); perto('mundo', 'saofrancisco', -122.4, 37.8);
  assert.match(dt.MODOS.brasil.descricao, /27 capitais/);
  assert.match(dt.MODOS.mundo.descricao, new RegExp(`^${dt.CIDADES.mundo.length} `));
  // Todas do Brasil dentro do mapa do Brasil (mais ou menos).
  for (const c of dt.CIDADES.brasil) assert.ok(c.lon > -74.5 && c.lon < -32 && c.lat > -34 && c.lat < 5.5, c.id);
});

test('cidades do mesmo estado ou país: pistas de adivinhar que não servem para as duas', () => {
  const todas = [...dt.CIDADES.brasil.map((c) => ({ m: 'brasil', c, grupo: c.uf })), ...dt.CIDADES.mundo.map((c) => ({ m: 'mundo', c, grupo: c.pais }))];
  const capitalBr = new Set(dt.CIDADES.brasil.slice(0, 27).map((c) => c.id));
  for (const { m, c, grupo } of todas) {
    const irmas = todas.filter((o) => o.m === m && o.grupo === grupo && o.c !== c);
    for (const t of c.indiretas) {
      // Bandeira e dinheiro são do país (ou do estado) inteiro: não servem quando há duas cidades dele.
      if (irmas.length) assert.ok(!/bandeira|dinheiro|trocou|\beuros?\b|dólar|\blibras?\b|\bienes?\b/.test(t), `${c.id}: "${t}"`);
      // O euro é de muitos países: nunca serve de pista.
      assert.ok(!/\beuro\b/.test(t), `${c.id}: "${t}"`);
      // Falar do estado ou do país só vale para a capital, dizendo “capital”.
      const re = m === 'brasil' ? ESTADOS[grupo] : PAISES[grupo];
      if (irmas.length && re && re.test(t)) {
        const ehCapital = m === 'brasil' ? capitalBr.has(c.id) : CAPITAIS_MUNDO.has(c.id);
        assert.ok(ehCapital && /capital/.test(t), `${m}/${c.id} fala do estado/país sem ser a capital: "${t}"`);
      }
    }
  }
});

test('as pistas não repetem a mesma frase em duas cidades', () => {
  for (const m of MODOS) {
    const vistas = new Map();
    for (const c of dt.CIDADES[m]) for (const t of [...c.diretas, ...c.indiretas]) {
      assert.ok(!vistas.has(t), `${m}: "${t}" em ${c.id} e ${vistas.get(t)}`);
      vistas.set(t, c.id);
    }
  }
});

// ---------- A conversa com as testemunhas ----------

test('conversa: cada pergunta revela exatamente o que o lugar entrega', () => {
  for (const m of MODOS) for (const nivel of NIVEIS) for (let s = 1; s <= 25; s++) {
    const caso = dt.gerarCaso(m, nivel, dt.semente(s + 4000));
    const est = dt.novoEstado(caso);
    for (let i = 0; i < caso.rota.length - 1; i++) {
      for (let k = 0; k < 3; k++) {
        const f = dt.investigar(caso, est, k);
        assert.deepEqual(dt.perguntasFeitas(est, k), [], 'a conversa começa sem perguntas');
        const ab = dt.abertura(caso, est, k);
        assert.ok(ab.eu && ab.testemunha);
        const r = Object.fromEntries(dt.PERGUNTAS.map((p) => [p.id, dt.perguntar(caso, est, k, p.id)]));
        assert.equal(r.viu.revela, null);
        assert.equal(r.tchau.revela, null);
        assert.ok(r.viu.falas.length >= 1 && r.viu.humor === 'sim', 'na cidade certa, a testemunha viu');
        const reveladas = [r.destino.revela, r.como.revela].filter(Boolean);
        assert.equal(reveladas.length, 1, 'cada lugar entrega uma coisa só');
        const p = reveladas[0];
        assert.equal(p.tipo, f.tipo);
        assert.equal(p.texto, f.texto);
        if (f.tipo === 'destino') { assert.ok(r.destino.revela); assert.equal(r.como.revela, null); assert.ok(r.destino.falas.includes(f.texto)); }
        else { assert.ok(r.como.revela); assert.equal(r.destino.revela, null); assert.equal(p.cat, f.cat); assert.equal(p.valor, f.valor); assert.ok(r.como.falas.includes(f.texto)); }
        // A pista só aparece na resposta da pergunta certa.
        for (const id of ['viu', 'tchau', f.tipo === 'destino' ? 'como' : 'destino']) assert.ok(!r[id].falas.includes(f.texto), id);
        assert.deepEqual(dt.perguntasFeitas(est, k), ['viu', 'destino', 'como', 'tchau']);
        if (f.tipo === 'traco') dt.anotar(est, f.cat, f.valor);
      }
      assert.equal(dt.revelacoesAqui(caso, est).length, 3);
      dt.viajar(caso, est, caso.rota[i + 1]);
    }
    // Na cidade final: “está por perto”, sem pista nova.
    const outro = [0, 1, 2].find((k) => k !== caso.final.escondido);
    dt.investigar(caso, est, outro);
    for (const p of dt.PERGUNTAS) { const r = dt.perguntar(caso, est, outro, p.id); assert.equal(r.revela, null); if (p.id !== 'tchau') assert.equal(r.humor, 'perto'); }
  }
});

test('conversa: na cidade errada ninguém revela nada', () => {
  const pistas = new Set([...dt.CIDADES.brasil, ...dt.CIDADES.mundo].flatMap((c) => [...c.diretas, ...c.indiretas].flatMap((t) => [dt.comPronome(t, 'ele'), dt.comPronome(t, 'ela')])));
  const tracos = new Set(Object.values(dt.VALORES).flat().flatMap((v) => [v.direta, v.indireta].flatMap((t) => [dt.comPronome(t, 'ele'), dt.comPronome(t, 'ela')])));
  for (let s = 1; s <= 40; s++) {
    const caso = dt.gerarCaso(s % 2 ? 'brasil' : 'mundo', 'medio', dt.semente(s + 5000));
    const est = dt.novoEstado(caso);
    const errada = caso.paradas[0].opcoes.find((id) => id !== caso.rota[1]);
    dt.viajar(caso, est, errada);
    for (let k = 0; k < 3; k++) {
      assert.equal(dt.perguntar(caso, est, k, 'viu'), null, 'antes de entrar no lugar não dá para perguntar');
      dt.investigar(caso, est, k);
      for (const p of dt.PERGUNTAS) {
        const r = dt.perguntar(caso, est, k, p.id);
        assert.equal(r.revela, null);
        assert.equal(r.humor, 'nada');
        for (const t of r.falas) assert.ok(!pistas.has(t) && !tracos.has(t), t);
      }
    }
    assert.deepEqual(dt.revelacoesAqui(caso, est), []);
  }
});

test('conversa: perguntar não gasta tempo, e o caderno só mostra o que foi perguntado', () => {
  let testou = false;
  for (let s = 1; s <= 30 && !testou; s++) {
    const caso = dt.gerarCaso('brasil', 'facil', dt.semente(s + 6000));
    const est = dt.novoEstado(caso);
    const k = caso.paradas[0].lugares.findIndex((l) => l.tipo === 'traco');
    const antes = est.tempo;
    const f = dt.investigar(caso, est, k);
    if (f.evento) continue; // sem capanga no meio, para contar as horas certinho
    testou = true;
    assert.equal(est.tempo, antes + dt.HORAS.investigar);
    assert.deepEqual(dt.tracosDescobertos(caso, est), [], 'entrou, mas ainda não perguntou como era');
    dt.perguntar(caso, est, k, 'viu');
    dt.perguntar(caso, est, k, 'destino');
    assert.deepEqual(dt.tracosDescobertos(caso, est), []);
    dt.perguntar(caso, est, k, 'como');
    dt.perguntar(caso, est, k, 'como');
    assert.deepEqual(dt.tracosDescobertos(caso, est), [{ cat: f.cat, valor: f.valor, texto: f.texto }]);
    assert.deepEqual(dt.perguntasFeitas(est, k), ['viu', 'destino', 'como'], 'sem repetir');
    assert.equal(est.tempo, antes + dt.HORAS.investigar, 'conversar não gasta tempo');
    dt.investigar(caso, est, k);
    assert.deepEqual(dt.perguntasFeitas(est, k), ['viu', 'destino', 'como'], 'voltar ao lugar mantém a conversa');
    assert.equal(dt.perguntar(caso, est, k, 'dança'), null, 'pergunta que não existe');
  }
  assert.ok(testou);
});

test('conversa: salvamento antigo (v:1, sem `ouvidas`) continua funcionando', () => {
  const caso = dt.gerarCaso('mundo', 'medio', dt.semente(321));
  const est = dt.novoEstado(caso);
  for (let k = 0; k < 3; k++) dt.investigar(caso, est, k);
  const antigo = JSON.parse(JSON.stringify(est));
  delete antigo.ouvidas;
  const tr = caso.paradas[0].lugares.filter((l) => l.tipo === 'traco');
  assert.equal(dt.tracosDescobertos(caso, antigo).length, tr.length, 'no jogo antigo, entrar no lugar já contava');
  assert.equal(dt.revelacoesAqui(caso, antigo).length, 3);
  assert.deepEqual(dt.perguntasFeitas(antigo, 0), []);
  const r = dt.perguntar(caso, antigo, 0, 'destino');
  assert.ok(r);
  assert.deepEqual(antigo.ouvidas, { [`${caso.rota[0]}:0`]: ['destino'] });
});

test('conversa: frases variadas, mas sempre iguais para a mesma partida', () => {
  const frases = { viu: new Set(), destino: new Set(), como: new Set(), oi: new Set() };
  for (let s = 1; s <= 30; s++) {
    const caso = dt.gerarCaso('mundo', 'medio', dt.semente(s + 8000));
    const est = dt.novoEstado(caso);
    for (let k = 0; k < 3; k++) {
      dt.investigar(caso, est, k);
      const a = dt.resposta(caso, est, k, 'viu');
      assert.deepEqual(a, dt.resposta(caso, est, k, 'viu'));
      assert.deepEqual(a, dt.resposta(JSON.parse(JSON.stringify(caso)), est, k, 'viu'));
      frases.viu.add(a.falas[0]);
      frases.oi.add(dt.abertura(caso, est, k).eu);
      const d = dt.resposta(caso, est, k, 'destino'); if (d.revela) frases.destino.add(d.falas[0]);
      const c = dt.resposta(caso, est, k, 'como'); if (c.revela) frases.como.add(c.falas[0]);
    }
  }
  assert.ok(frases.viu.size >= 4 && frases.destino.size >= 3 && frases.como.size >= 3 && frases.oi.size >= 3, JSON.stringify(Object.fromEntries(Object.entries(frases).map(([k, v]) => [k, v.size]))));
  for (const t of frases.viu) assert.ok(!/\{/.test(t), 'pronome trocado');
});

// ---------- Mais cenas da novelinha ----------

// Joga certo (investigando tudo) guardando as cenas extras de cada ação, e pergunta pela decolagem
// antes de cada viagem, como a tela faz.
function jogarCertoComExtras(caso, est = dt.novoEstado(caso)) {
  const n = caso.rota.length - 1;
  const extras = []; const decolagens = []; const mandados = [];
  const junta = (lista, onde) => { for (const e of lista ?? []) extras.push({ ...e, onde, tempo: est.tempo }); };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      const f = dt.investigar(caso, est, k);
      junta(f.extras, est.onde);
      if (f.tipo === 'traco') { dt.anotar(est, f.cat, f.valor); const m = dt.mandadoNovo(est); if (m) mandados.push(m); }
    }
    decolagens.push(dt.decolagem(caso, est));
    assert.equal(dt.decolagem(caso, est), false, 'a mesma viagem não decola duas vezes');
    dt.viajar(caso, est, caso.rota[i + 1]);
    junta(est.extras, est.onde);
  }
  const ordem = [0, 1, 2].filter((k) => k !== caso.final.escondido).concat(caso.final.escondido);
  for (const k of ordem) { const f = dt.investigar(caso, est, k); junta(f.extras, est.onde); }
  return { est, extras, decolagens, mandados };
}

test('cenas extras: noite, chamadas e bilhete aparecem só na hora certa e no máximo uma vez', () => {
  let bilhetes = 0; let noites = 0; let meios = 0; let pressas = 0; let casos = 0;
  for (const m of MODOS) for (const nivel of NIVEIS) for (let s = 1; s <= 40; s++) {
    const caso = dt.gerarCaso(m, nivel, dt.semente(s + 12000));
    const { est, extras, decolagens, mandados } = jogarCertoComExtras(caso);
    casos++;
    assert.equal(est.fim, 'preso', 'as cenas não mudam o resultado');
    assert.ok(est.tempo <= caso.prazo);
    const de = (t) => extras.filter((e) => e.tipo === t);
    assert.equal(de('errada').length, 0, 'quem joga certo nunca vê a cena da cidade errada');
    assert.ok(de('noite').length <= 1);
    for (const e of de('noite')) assert.ok(dt.horario(e.tempo).dia >= 1, 'a noite só vem depois da meia-noite');
    // Toda partida que passa da meia-noite vê a noite (o caso começa às 8 h e dura mais de 16 h).
    assert.equal(de('noite').length, dt.horario(est.tempo).dia >= 1 ? 1 : 0);
    const chamadas = de('chamada');
    assert.ok(chamadas.filter((e) => e.quando === 'meio').length <= 1);
    assert.ok(chamadas.filter((e) => e.quando === 'pressa').length <= 1);
    for (const e of chamadas) {
      if (e.quando === 'meio') assert.ok(e.tempo * 2 >= caso.prazo && caso.prazo - e.tempo > dt.HORAS_PRESSA);
      else assert.ok(caso.prazo - e.tempo <= dt.HORAS_PRESSA);
      assert.equal(e.resta, caso.prazo - e.tempo);
    }
    // O bilhete: uma vez, na cidade sorteada (do meio da rota), e quem investiga tudo sempre acha.
    const b = dt.planoExtra(caso).bilhete;
    assert.ok(b.cidade >= 1 && b.cidade < caso.rota.length - 1, 'nem na cidade do roubo nem na final');
    assert.ok([1, 2, 3].includes(b.vez));
    const plano = dt.planoDaNovela(caso)[b.cidade];
    if (plano?.quando === 'investigar') assert.notEqual(plano.vez, b.vez, 'não cai junto com o trapalhão correndo');
    assert.equal(de('bilhete').length, 1);
    assert.equal(de('bilhete')[0].onde, caso.rota[b.cidade]);
    // Decolagem: a primeira viagem sempre; depois, só às vezes.
    assert.equal(decolagens[0], true);
    // Mandado: uma vez só (as características anotadas são todas do trapalhão).
    assert.deepEqual(mandados, [caso.vilao]);
    bilhetes += de('bilhete').length; noites += de('noite').length;
    meios += chamadas.filter((e) => e.quando === 'meio').length; pressas += chamadas.filter((e) => e.quando === 'pressa').length;
  }
  assert.equal(bilhetes, casos);
  assert.ok(noites > casos * 0.9, 'quase todo caso passa uma noite');
  assert.ok(meios > 0, 'a chamada da metade aparece');
  assert.ok(pressas < casos, 'quem joga certo quase nunca fica sem tempo');
});

test('cenas extras: a chamada “Corra!” vem quando faltam 12 h ou menos, uma vez só', () => {
  const caso = dt.gerarCaso('brasil', 'medio', dt.semente(77));
  const est = dt.novoEstado(caso);
  est.tempo = caso.prazo - dt.HORAS_PRESSA - 1; // falta pouco mais que 12 h
  const f = dt.investigar(caso, est, 0);
  const tipos = (f.extras ?? []).filter((e) => e.tipo === 'chamada');
  assert.deepEqual(tipos.map((e) => e.quando), ['pressa'], 'meio e pressa juntas: só a mais urgente');
  assert.equal(est.cenas.meio, true);
  const g = dt.investigar(caso, est, 1);
  assert.equal((g.extras ?? []).filter((e) => e.tipo === 'chamada').length, 0, 'não repete');
  // Ninguém liga quando o prazo já acabou.
  const est2 = dt.novoEstado(caso);
  est2.tempo = caso.prazo - 1;
  const h = dt.investigar(caso, est2, 0);
  assert.equal(est2.fim, 'tempo');
  assert.equal(h.extras, undefined);
});

test('cenas extras: a noite vem uma vez, na primeira meia-noite, e não muda as horas', () => {
  const caso = dt.gerarCaso('mundo', 'dificil', dt.semente(5));
  const est = dt.novoEstado(caso);
  est.tempo = 24 - dt.HORA_INICIAL - 3; // 21 h de segunda
  assert.equal(dt.investigar(caso, est, 0).extras?.some((e) => e.tipo === 'noite') ?? false, false); // 23 h
  assert.equal(est.tempo, 15);
  const f = dt.investigar(caso, est, 1); // 1 h de terça
  assert.deepEqual(f.extras?.filter((e) => e.tipo === 'noite'), [{ tipo: 'noite', dia: 'terça-feira' }]);
  assert.equal(est.tempo, 17, 'as horas continuam as mesmas');
  est.tempo = 24 * 2 - dt.HORA_INICIAL - 1;
  const g = dt.investigar(caso, est, 2);
  assert.equal((g.extras ?? []).filter((e) => e.tipo === 'noite').length, 0, 'só a primeira noite tem cena');
});

test('cenas extras: cidade errada uma vez por visita, e nunca na certa', () => {
  for (let s = 1; s <= 40; s++) {
    const caso = dt.gerarCaso(s % 2 ? 'brasil' : 'mundo', 'medio', dt.semente(s + 15000));
    const est = dt.novoEstado(caso);
    for (let k = 0; k < 3; k++) assert.ok(!(dt.investigar(caso, est, k).extras ?? []).some((e) => e.tipo === 'errada'));
    const errada = caso.paradas[0].opcoes.find((id) => id !== caso.rota[1]);
    for (let visita = 0; visita < 2; visita++) {
      dt.viajar(caso, est, errada);
      const vistas = [];
      for (const k of [0, 1, 2, 0, 1]) vistas.push((dt.investigar(caso, est, k).extras ?? []).filter((e) => e.tipo === 'errada').length);
      if (visita === 0) assert.deepEqual(vistas, [0, 1, 0, 0, 0], 'no segundo lugar visto, uma vez');
      else assert.deepEqual(vistas, [1, 0, 0, 0, 0], 'na volta à mesma cidade errada, de novo uma vez');
      dt.viajar(caso, est, caso.rota[0]);
    }
  }
});

test('cenas extras: decolagem sorteada pela semente, sempre igual, e mandado uma vez por suspeito', () => {
  const caso = dt.gerarCaso('brasil', 'dificil', dt.semente(31));
  const a = jogarCertoComExtras(caso).decolagens;
  const b = jogarCertoComExtras(caso).decolagens;
  assert.deepEqual(a, b, 'mesmo caso, mesmas decolagens');
  let algumaNao = false;
  for (let s = 1; s <= 30; s++) if (jogarCertoComExtras(dt.gerarCaso('mundo', 'dificil', dt.semente(s + 400))).decolagens.includes(false)) algumaNao = true;
  assert.ok(algumaNao, 'nem toda viagem tem decolagem');
  assert.equal(dt.decolagem(caso, { ...dt.novoEstado(caso), fim: 'tempo' }), false);
  // Mandado: um suspeito, depois outro, e o limite por caso.
  const est = dt.novoEstado(caso);
  assert.equal(dt.mandadoNovo(est), null);
  Object.assign(est.marcas, { cor: 'laranja', acessorio: 'oculos' });
  assert.equal(dt.mandadoNovo(est), 'raposa');
  assert.equal(dt.mandadoNovo(est), null, 'o mesmo mandado não repete');
  est.marcas = { cor: 'laranja', acessorio: 'boina' };
  assert.equal(dt.mandadoNovo(est), 'gato');
  est.marcas = { cor: 'cinza', acessorio: 'cartola' };
  assert.equal(dt.mandadoNovo(est), null, `no máximo ${dt.MAX_MANDADOS} por caso`);
  assert.ok(dt.PLANTOES.includes(dt.planoExtra(caso).plantao));
  const versoes = new Set(); for (let s = 1; s <= 30; s++) versoes.add(dt.planoExtra(dt.gerarCaso('brasil', 'facil', dt.semente(s))).plantao);
  assert.equal(versoes.size, dt.PLANTOES.length, 'as versões do plantão variam');
});

test('postos da detetive pelos casos resolvidos, e medalhas por nível', () => {
  const nomes = (lista) => lista.map((c) => dt.posto(c).nome);
  assert.deepEqual(nomes([0, 2, 3, 6, 7, 14, 15, 29, 30, 99]), ['Detetive Aprendiz', 'Detetive Aprendiz', 'Detetive Júnior', 'Detetive Júnior', 'Detetive', 'Detetive', 'Super Detetive', 'Super Detetive', 'Detetive Lendária', 'Detetive Lendária']);
  assert.equal(dt.posto().id, 'aprendiz');
  assert.equal(dt.proximoPosto(0).casos, 3);
  assert.equal(dt.proximoPosto(30), null);
  const promocoes = [];
  for (let n = 0; n < 40; n++) { const p = dt.promocao(n); if (p) promocoes.push([n + 1, p.id]); }
  assert.deepEqual(promocoes, [[3, 'junior'], [7, 'detetive'], [15, 'super'], [30, 'lendaria']]);
  // Pelo histórico, como a capa calcula.
  const hist = Array.from({ length: 8 }, (_, k) => ({ j: 'detetive', r: k % 4 === 3 ? 'derrota' : 'vitoria' }));
  assert.equal(dt.posto(dt.casosResolvidos(hist)).id, 'junior');
  assert.deepEqual(Object.keys(dt.MEDALHAS), ['facil', 'medio', 'dificil']);
  assert.equal(dt.medalha('dificil').id, 'ouro');
  assert.equal(dt.medalha('outro').id, 'prata');
});

test('cenas extras: salvamento antigo (v:1, sem `cenas` nem `semente`) continua funcionando', () => {
  const caso = dt.gerarCaso('mundo', 'medio', dt.semente(808));
  const antigo = JSON.parse(JSON.stringify(caso));
  delete antigo.semente;
  const est = JSON.parse(JSON.stringify(dt.novoEstado(antigo)));
  delete est.cenas; delete est.novela;
  const r = jogarCertoComExtras(antigo, est);
  assert.equal(r.est.fim, 'preso');
  assert.ok(r.est.tempo <= antigo.prazo);
  assert.equal(r.extras.filter((e) => e.tipo === 'bilhete').length, 1);
  assert.deepEqual(dt.planoExtra(antigo), dt.planoExtra(JSON.parse(JSON.stringify(antigo))), 'sem semente, o plano sai da rota');
  // Salvamento do meio do caso, com cenas já vistas guardadas, passando por JSON.
  const meio = dt.novoEstado(caso);
  for (let k = 0; k < 3; k++) dt.investigar(caso, meio, k);
  meio.cenas.noite = true;
  const volta = JSON.parse(JSON.stringify(meio));
  volta.tempo = 24 * 3;
  dt.viajar(caso, volta, caso.rota[1]);
  assert.ok(!(volta.extras ?? []).some((e) => e.tipo === 'noite'), 'o que já foi visto continua guardado');
});

test('quem investiga: a Antonella ou a Ness, com todas as figuras no lugar', async () => {
  const { existsSync } = await import('node:fs');
  const { prefs } = await import('../jogos/src/dados.js');
  assert.equal(prefs.detetive, 'antonella');
  const arte = (n) => existsSync(new URL(`../jogos/arte/${n}.webp`, import.meta.url));
  for (const quem of ['antonella', 'ness']) for (const p of ['parada', 'acenar', 'dancar', 'surpresa', 'correr']) assert.ok(arte(`${quem}-${p}`) && arte(`${quem}-${p}-parado`), `${quem} ${p}`);
  for (const h of ['feliz', 'alegre', 'rindo', 'uau', 'brava']) assert.ok(arte(`ness-rosto-${h}`), h);
});
