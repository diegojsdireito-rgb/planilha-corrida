import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../jogos/src/voo.js';
import * as M from '../jogos/src/voo-mundo.js';

const comando = (potencia, extra = {}) => ({ ...V.comandoNeutro(), potencia, ...extra });

// Roda a física por alguns segundos; devolve as leituras de cada segundo e os eventos.
function rodar(av, cmdDe, segundos, nivel = 'realista', amb = {}) {
  const leituras = []; const eventos = [];
  const n = Math.round(segundos / V.DT);
  for (let k = 0; k < n; k++) {
    const i = V.leitura(av);
    const cmd = V.aplicarAjuda(av, cmdDe(i, k * V.DT), nivel);
    for (const e of V.passo(av, cmd, amb)) eventos.push({ ...e, t: k * V.DT });
    if (av.pane) break;
    if (k % 120 === 0) leituras.push(i);
  }
  return { leituras, eventos, final: V.leitura(av) };
}

test('voo: números do Sabiá (estol, cruzeiro)', () => {
  const limpo = V.velocidadeDeEstol(0) * V.KT;
  const comFlaps = V.velocidadeDeEstol(3) * V.KT;
  assert.ok(limpo > 42 && limpo < 48, `estol limpo ${limpo.toFixed(1)} kt`);
  assert.ok(comFlaps > 37 && comFlaps < 43, `estol com flaps ${comFlaps.toFixed(1)} kt`);
  const e = V.equilibrio(100 / V.KT, 914, 0);
  assert.ok(e.potencia > 0.6 && e.potencia < 0.92, `potência para 100 nós: ${e.potencia}`);
});

test('voo: nivelado e compensado a 100 nós fica estável por um minuto', () => {
  const { av, potencia } = V.aviaoEmVoo({ x: -20000, altitude: 914, velocidade: 100 / V.KT });
  const r = rodar(av, () => comando(potencia), 60);
  const ias0 = r.leituras[1].velocidade; // a 3.000 pés, 100 nós verdadeiros são uns 96 no velocímetro
  assert.equal(av.pane, null);
  assert.ok(Math.abs(r.final.velocidade - ias0) < 2, `velocidade ${r.final.velocidade}`);
  assert.ok(Math.abs(r.final.altitude - 914 * V.PES) < 100, `altitude ${r.final.altitude}`);
  assert.ok(Math.abs(r.final.inclinacao) < 3);
  assert.ok(Math.abs(r.final.rumo - 90) < 3);
});

test('voo: puxando o manche sem motor o avião estola abaixo da velocidade de estol, e baixando o nariz ele volta', () => {
  const { av } = V.aviaoEmVoo({ x: -20000, altitude: 914, velocidade: 70 / V.KT });
  let estolou = null;
  rodar(av, (i, t) => {
    if (i.estol && !estolou) estolou = { ...i };
    return comando(0, { manche: { x: 0, y: t > 2 ? Math.min(1, (t - 2) * 0.2) : 0 } });
  }, 25);
  assert.ok(estolou, 'avisou o estol');
  assert.ok(estolou.velocidade < 60, `aviso a ${estolou.velocidade} kt`);
  assert.ok(av.alfa / (Math.PI / 180) > 12, 'chegou ao ângulo de estol');
  // recupera: manche à frente e motor
  const r = rodar(av, () => comando(1, { manche: { x: 0, y: -0.3 } }), 8);
  assert.equal(av.pane, null);
  assert.equal(r.final.estol, false);
  assert.ok(r.final.velocidade > 55);
});

test('voo: no fácil o avião não deixa estolar nem inclinar demais', () => {
  const { av } = V.aviaoEmVoo({ x: -20000, altitude: 914, velocidade: 70 / V.KT });
  let maxAlfa = 0; let maxBank = 0;
  rodar(av, (i) => {
    maxAlfa = Math.max(maxAlfa, i.alfa); maxBank = Math.max(maxBank, Math.abs(i.inclinacao));
    return comando(0, { manche: { x: 1, y: 1 } });
  }, 25, 'facil');
  assert.ok(maxAlfa < V.alfaDeEstol() / (Math.PI / 180) - 2, `alfa máximo ${maxAlfa}`);
  assert.ok(maxBank < 42, `inclinação máxima ${maxBank}`);
});

test('voo: decola da pista com motor cheio, perto de 55 nós, e sobe uns 700 pés/min', () => {
  const { av } = V.comecarVoo('pista');
  let decolou = null;
  const r = rodar(av, (i, t) => {
    const y = i.velocidade > 54 ? Math.max(-0.6, Math.min(0.6, (8 - i.arfagem) * 0.08)) : 0;
    return comando(1, { flaps: 1, manche: { x: 0, y } });
  }, 70, 'medio');
  for (const e of r.eventos) if (e.tipo === 'decolou' && !decolou) decolou = e;
  assert.equal(av.pane, null);
  assert.ok(decolou, 'decolou');
  const kt = decolou.velocidade * V.KT;
  assert.ok(kt > 50 && kt < 68, `decolou a ${kt.toFixed(0)} kt`);
  const c09 = M.cabeceiras()[0];
  assert.ok(decolou.x - c09.x < 600, `usou ${(decolou.x - c09.x).toFixed(0)} m de pista`);
  // razão de subida média depois de sair do chão
  const subida = r.leituras.slice(-30);
  const vs = (subida.at(-1).altitude - subida[0].altitude) / (subida.length - 1) * 60;
  assert.ok(vs > 450 && vs < 1000, `subida ${vs.toFixed(0)} pés/min`);
});

test('voo: sem motor o Sabiá plana, descendo devagar', () => {
  const { av } = V.aviaoEmVoo({ x: -20000, altitude: 914, velocidade: 65 / V.KT });
  const x0 = av.p.x; const y0 = av.p.y;
  const r = rodar(av, () => comando(0), 60);
  assert.equal(av.pane, null);
  const razao = (av.p.x - x0) / (y0 - av.p.y);
  assert.ok(razao > 6 && razao < 11, `planeio ${razao.toFixed(1)}:1`);
  assert.ok(r.final.vs < -300 && r.final.vs > -1100, `desce ${r.final.vs} pés/min`);
});

test('voo: o freio para o avião na pista', () => {
  const { av } = V.comecarVoo('pista');
  av.v.x = 40 / V.KT;
  const x0 = av.p.x;
  const r = rodar(av, () => comando(0, { freio: 1, flaps: 1 }), 15);
  assert.equal(av.pane, null);
  assert.ok(r.final.velocidadeSolo < 1, `ainda a ${r.final.velocidadeSolo} kt`);
  assert.ok(av.p.x - x0 < 150, `parou em ${(av.p.x - x0).toFixed(0)} m`);
});

test('voo: mergulhar no mar ou bater no morro dá pane (sem violência)', () => {
  const mar = V.aviaoEmVoo({ x: -8000, altitude: 120, velocidade: 80 / V.KT });
  const r1 = rodar(mar.av, () => comando(0.5, { manche: { x: 0, y: -0.8 } }), 30);
  assert.equal(mar.av.pane?.motivo, 'agua');
  assert.ok(r1.eventos.some((e) => e.tipo === 'pane'));
  // nivelado a 400 pés em direção ao morro alto
  const morro = V.aviaoEmVoo({ x: 1200, z: 0, altitude: 122, velocidade: 80 / V.KT, rumo: 34 });
  rodar(morro.av, (i) => comando(morro.potencia, { manche: { x: 0, y: Math.max(-0.5, Math.min(0.5, (2 - i.arfagem) * 0.05)) } }), 120, 'medio');
  assert.equal(morro.av.pane?.motivo, 'terreno');
});

test('voo: pouso firme na pista ganha nota; descer rápido demais quebra o trem', () => {
  assert.deepEqual(
    [V.notaDoPouso({ vs: 1 }).toque, V.notaDoPouso({ vs: 2 }).toque, V.notaDoPouso({ vs: 4 }).toque],
    ['suave', 'firme', 'duro'],
  );
  assert.equal(V.notaDoPouso({ vs: 1, desvio: 1 }).estrelas, 3);
  assert.equal(V.notaDoPouso({ vs: 1, desvio: 8 }).estrelas, 2);
  assert.equal(V.notaDoPouso({ vs: 1, naPista: false }).estrelas, 1);
  // na grama, de leve, pode
  const grama = V.aviaoEmVoo({ x: -300, z: 60, altitude: 15, velocidade: 50 / V.KT, flaps: 3 });
  grama.av.p.y = M.altura(-300, 60) + 1.25 + 3; // 3 m acima da grama
  grama.av.tempoNoAr = 5;
  grama.av.v.y = -0.8;
  const rg = rodar(grama.av, () => comando(0, { flaps: 3, manche: { x: 0, y: 0.15 } }), 6, 'medio');
  assert.equal(grama.av.pane, null);
  assert.ok(rg.eventos.some((e) => e.tipo === 'toque' && e.superficie === 'grama'));
  // duro demais
  const duro = V.aviaoEmVoo({ x: 0, z: 0, altitude: 14, velocidade: 60 / V.KT, flaps: 2 });
  duro.av.p.y = M.ILHA_AZUL.elevacao + 1.25 + 0.4;
  duro.av.tempoNoAr = 5;
  duro.av.v.y = -7;
  rodar(duro.av, () => comando(0), 4);
  assert.equal(duro.av.pane?.motivo, 'pouso-duro');
});

test('voo: moedas por pouso, com limite por dia', () => {
  const nota3 = V.notaDoPouso({ vs: 1 });
  assert.equal(V.moedasDoPouso(nota3, 0), 15);
  assert.equal(V.moedasDoPouso(nota3, 40), 5);
  assert.equal(V.moedasDoPouso(nota3, V.LIMITE_MOEDAS_DIA), 0);
  assert.equal(V.moedasDoPouso(V.notaDoPouso({ vs: 1, naPista: false }), 0), 0);
  const agora = new Date(2026, 5, 10, 15).getTime();
  const hist = [
    { j: 'voo', r: 'vitoria', moedas: 10, t: agora - 3600e3 },
    { j: 'voo', r: 'vitoria', moedas: 15, t: agora - 30 * 3600e3 },
    { j: 'velha', r: 'vitoria', moedas: 15, t: agora },
  ];
  assert.equal(V.moedasHoje(hist, agora), 10);
});

test('voo: PAPI mostra duas brancas e duas vermelhas na rampa de 3°', () => {
  const [p09] = M.papis();
  const olho = (graus, d = 2000) => ({ x: p09.x - d, z: 0, y: M.ILHA_AZUL.elevacao + 0.6 + Math.tan(graus * Math.PI / 180) * d });
  const brancas = (g) => M.luzesPapi(p09, olho(g)).filter(Boolean).length;
  assert.equal(brancas(3), 2);
  assert.equal(brancas(4.5), 4);
  assert.equal(brancas(1.5), 0);
  assert.equal(brancas(2.7), 1);
  // as luzes ficam à esquerda de quem pousa
  assert.ok(p09.luzes.every((l) => l.z < 0));
  assert.ok(M.papis()[1].luzes.every((l) => l.z > 0));
});

test('voo: mundo — pista plana, mar em volta, superfícies', () => {
  const E = M.ILHA_AZUL.elevacao;
  for (const x of [-440, -200, 0, 300, 440]) {
    assert.ok(Math.abs(M.altura(x, 0) - E) < 0.01, `pista plana em ${x}`);
    assert.equal(M.superficie(x, 0), 'pista');
  }
  assert.equal(M.superficie(0, 120), 'asfalto');
  assert.equal(M.superficie(200, 60), 'grama');
  assert.equal(M.superficie(-15000, 0), 'agua');
  assert.ok(M.altura(-15000, 0) < 0);
  assert.ok(M.altura(2700, -2350) > 350, 'o morro alto existe');
  // começo no ar: 1.500 pés na aproximação, alinhado com a 09
  const ar = M.inicioDoVoo('ar');
  assert.ok(Math.abs(ar.altitude * V.PES - 1500) < 30);
  assert.equal(ar.rumo, 90);
  assert.equal(ar.z, 0);
});

test('voo: torre libera a decolagem, avisa o pouso e dá a nota', () => {
  const voo = V.novoVoo({ inicio: 'pista', vento: V.sortearVento('fraco', () => 0.5) });
  const { av } = V.comecarVoo('pista');
  const msgs = V.acompanharVoo(voo, av, V.leitura(av), [], 0.1);
  assert.ok(msgs.some((m) => /livre decolagem pista 09/.test(m.torre)), JSON.stringify(msgs));
});

test('voo: opções e inclinação do celular', () => {
  assert.deepEqual(V.normalizarOpcoes(null), { inicio: 'pista', hora: 'manha', vento: 'fraco', ajuda: 'facil', manche: 'tela' });
  assert.deepEqual(V.normalizarOpcoes({ inicio: 'ar', hora: 'noite', ajuda: 'realista', x: 1 }), { inicio: 'ar', hora: 'manha', vento: 'fraco', ajuda: 'realista', manche: 'tela' });
  // celular deitado em cima da mesa: nada inclinado
  const mesa = V.inclinacaoDaTela(0, 0, 90);
  assert.ok(Math.abs(mesa.rolagem) < 1e-9);
  assert.ok(Math.abs(mesa.arfagem - 90) < 1e-9);
  // em pé, girando como volante para a direita
  const a = V.inclinacaoDaTela(90, 0, 0);
  const b = V.inclinacaoDaTela(70, 30, 0);
  assert.ok(Math.abs(a.rolagem) < 1e-6);
  assert.ok(Math.abs(b.rolagem) > 5);
  for (const ang of [0, 90, -90, 180, 270]) {
    const r = V.inclinacaoDaTela(30, 10, ang);
    assert.ok(Number.isFinite(r.rolagem) && Number.isFinite(r.arfagem));
  }
});

test('dados.js: as opções do voo ficam guardadas e vão na cópia de segurança', async () => {
  const m = new Map();
  globalThis.localStorage = {
    get length() { return m.size; }, key: (k) => [...m.keys()][k] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
  };
  m.set('mesa-de-jogos', JSON.stringify({ voo: { inicio: 'ar', hora: 'por', ajuda: 'medio' } }));
  const d = await import('../jogos/src/dados.js?voo=1');
  assert.equal(d.prefs.voo.inicio, 'ar');
  const copia = d.montarCopia([]);
  assert.equal(copia.voo.hora, 'por');
  d.prefs.voo = null;
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.equal(d.prefs.voo.ajuda, 'medio');
  assert.equal(V.normalizarOpcoes(d.prefs.voo).inicio, 'ar');
});
