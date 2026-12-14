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
  assert.equal(dt.CIDADES.brasil.length, 27, 'as 26 capitais e Brasília');
  assert.ok(dt.CIDADES.mundo.length >= 25);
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
    assert.equal(new Set(dt.CIDADES.brasil.map((c) => c.uf)).size, 27, 'um estado por capital');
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
