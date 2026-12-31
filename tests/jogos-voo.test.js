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
  // o PAPI que vale é o da pista à frente do avião; indo embora, nenhum
  const { av } = V.comecarVoo('ar');
  assert.equal(V.papiMaisPerto(av).papi.pista, '09');
  av.v.x = -av.v.x;
  assert.equal(V.papiMaisPerto(av), null);
  assert.equal(V.papiParaAviao(av), null);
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
});

test('voo: Arquipélago Azul — Pico do Condor, ilhas, mar, rio e lagoa', () => {
  const { CONDOR } = M;
  const pico = M.altura(CONDOR.x, CONDOR.z);
  assert.ok(pico > 1100, `o Pico do Condor tem ${pico.toFixed(0)} m`);
  // é o ponto mais alto do mapa (amostrando de 250 em 250 m)
  let max = 0;
  for (let x = M.MAPA.x0; x <= M.MAPA.x1; x += 250) for (let z = M.MAPA.z0; z <= M.MAPA.z1; z += 250) max = Math.max(max, M.altura(x, z));
  assert.ok(max <= pico + 30, `${max} > ${pico}`);
  // a borda do mapa é mar fundo, e cada ilha tem terra
  for (const [x, z] of [[M.MAPA.x0, M.MAPA.z0], [M.MAPA.x1, M.MAPA.z1], [M.MAPA.x0, M.MAPA.z1], [M.MAPA.x1, M.MAPA.z0]]) assert.ok(M.altura(x, z) < -10);
  for (const I of M.ILHAS) assert.ok(M.altura(I.cx, I.cz) > 0, `ilha ${I.nome ?? I.id}`);
  // a altura é uma função pura: mesma resposta sempre
  assert.equal(M.altura(1234.5, -4321.25), M.altura(1234.5, -4321.25));
  // rio e lagoa têm água acima do fundo, e o rio desce até o mar
  for (const l of M.LAGOS) { assert.ok(l.nivel > 1); assert.ok(M.altura(l.x, l.z) < l.nivel - 0.5); assert.equal(M.superficie(l.x, l.z), 'agua'); }
  for (const r of M.RIOS) {
    for (let k = 1; k < r.niveis.length; k++) assert.ok(r.niveis[k] <= r.niveis[k - 1] + 1e-9, 'o rio só desce');
    assert.equal(r.niveis.at(-1), 0);
  }
});

test('voo: os 4 aeroportos — pistas planas, alinhadas, numeradas, com torre certa', () => {
  assert.equal(M.AEROPORTOS.length, 4);
  const nomes = { 'ilha-azul': ['09', '27'], serra: ['11', '29'], fazenda: ['08', '26'], hidro: ['06', '24'] };
  for (const ap of M.AEROPORTOS) {
    const p = ap.pista;
    // plana e na elevação certa ao longo do eixo e nas bordas
    for (let f = -0.49; f <= 0.49; f += 0.049) for (const lado of [-p.largura / 2 + 0.5, 0, p.largura / 2 - 0.5]) {
      const q = M.paraMundo(ap, f * p.comprimento, lado);
      assert.ok(Math.abs(M.altura(q.x, q.z) - ap.elevacao) < 0.05, `${ap.id} plana em ${f.toFixed(2)}/${lado}`);
      assert.equal(M.superficie(q.x, q.z), p.piso === 'terra' ? 'terra' : 'pista');
    }
    // cabeceiras opostas, rumos de 180° de diferença e o número é o rumo/10
    const [c0, c1] = M.cabeceiras(ap);
    assert.deepEqual([c0.nome, c1.nome], nomes[ap.id]);
    assert.equal((c0.rumo + 180) % 360, c1.rumo);
    assert.equal(Number(c0.nome), Math.round(c0.rumo / 10));
    assert.ok(Math.abs(M.rumoAte(c0, c1) - c0.rumo) < 0.01, `${ap.id}: pista alinhada com o rumo`);
    assert.ok(Math.abs(Math.hypot(c1.x - c0.x, c1.z - c0.z) - p.comprimento) < 0.01);
    assert.ok(ap.radio && ap.nome && ap.chegada, ap.id);
    // aproximação: nos últimos 3 km até a cabeceira, nada de terreno acima da rampa de 3° menos 20 m
    for (const c of [c0, c1]) {
      const d = M.direcao(c.rumo);
      for (let k = 300; k <= 3000; k += 100) {
        const x = c.x - d.x * k; const z = c.z - d.z * k;
        const rampa = ap.elevacao + Math.tan(3 * Math.PI / 180) * (k + M.distanciaPapi(ap));
        assert.ok(M.altura(x, z) < rampa - 15, `${ap.id} ${c.nome}: morro na rampa a ${k} m`);
      }
    }
    // nada de casa ou árvore em cima da pista
    for (let f = -0.5; f <= 0.5; f += 0.02) { const q = M.paraMundo(ap, f * p.comprimento, 0); assert.equal(M.bateu(q.x, ap.elevacao + 2, q.z), null); }
  }
  assert.equal(M.aeroporto('serra').radio, 'Torre da Serra');
  assert.equal(M.aeroporto('fazenda').radio, 'Rádio Fazenda');
  assert.ok(M.aeroporto('serra').pista.comprimento <= 650, 'a pista da Serra é curta');
  assert.equal(M.aeroporto('fazenda').pista.piso, 'terra');
  // a base de hidroavião tem a raia na água calma da baía
  const h = M.aeroporto('hidro');
  for (let f = -0.5; f <= 0.5; f += 0.1) { const q = M.paraMundo({ pista: { ...h.agua, x: h.agua.x, z: h.agua.z, rumo: h.agua.rumo } }, f * h.agua.comprimento, 0); assert.equal(M.superficie(q.x, q.z), 'agua'); }
  // PAPI só onde faz sentido
  assert.ok(M.papis(M.ILHA_AZUL).length === 2);
});

// Piloto automático no modelo puro: decola da cabeceira 0, sobe, faz a volta e pousa na outra.
// Também pode começar no ar (só a final). Acompanha a torre como o jogo faz.
function pilotar(apId, inicio = 'pista', limite = 900) {
  const RAD = Math.PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dAng = (a, b) => ((a - b + 540) % 360) - 180;
  const ap = M.aeroporto(apId); const cab = M.cabeceiras(ap); const E = ap.elevacao;
  const { av, cmd } = V.comecarVoo(inicio, apId);
  const voo = V.novoVoo({ inicio, ap: apId });
  let fase = inicio === 'ar' ? 'final' : 'rolagem';
  const ci = inicio === 'ar' ? 0 : 1;
  const fases = [fase]; const msgs = [];
  let pot = cmd.potencia; let flaps = cmd.flaps; let zInt = 0; let evs = [];
  const geo = (k) => { const c = cab[k]; const l = M.paraLocal(ap, av.p.x, av.p.z); return { c, antes: -c.sentido * l.ao - ap.pista.comprimento / 2, lat: c.sentido * l.lado }; };
  for (let k = 0; k < limite / V.DT; k++) {
    const i = V.leitura(av);
    let bank = 0; let pitch = null; let freio = 0;
    if (fase === 'rolagem') { pot = 1; flaps = 1; if (i.velocidade > 54) fase = 'subida'; } else if (fase === 'subida') {
      const g = geo(0); pot = 1; pitch = clamp(8 + (i.velocidade - 65) * 0.5, 3, 11);
      bank = clamp(dAng(g.c.rumo - clamp(g.lat * 0.05, -20, 20), i.rumo) * 1.2, -15, 15);
      if (av.p.y - E > 100) flaps = 0;
      if (av.p.y - E > 230) fase = 'vento-de-cauda';
    } else if (fase === 'vento-de-cauda') {
      const g = geo(1);
      pot = 0.6; pitch = clamp(2 + (E + 300 - av.p.y) * 0.08 - i.vs * 0.004, -4, 9);
      bank = clamp(dAng((cab[1].rumo + 180) % 360 + clamp((g.lat - 1500) * 0.05, -30, 30), i.rumo) * 1.2, -25, 25);
      if (g.antes > 3500 && Math.abs(g.lat - 1500) < 300) fase = 'curva';
    } else if (fase === 'curva') {
      pot = 0.6; pitch = clamp(4 + (E + 300 - av.p.y) * 0.08 - i.vs * 0.004, -4, 10); bank = 25;
      if (Math.abs(dAng(cab[1].rumo, i.rumo)) < 25) fase = 'final';
    } else if (fase === 'final') {
      const g = geo(ci);
      zInt = clamp(zInt + g.lat * 0.00002, -8, 8);
      bank = clamp(dAng(g.c.rumo - clamp(g.lat * 0.1 + zInt, -30, 30), i.rumo) * 1.5, -20, 20);
      const dist = g.antes + M.distanciaPapi(ap);
      const erro = E + Math.tan(3 * RAD) * Math.max(0, dist) - av.p.y;
      const vsAlvo = clamp(-(62 * 101.27 * Math.tan(3 * RAD)) + erro * 3.28 * 6, -900, 300);
      pot = clamp(0.3 + (vsAlvo - i.vs) * 0.0006 + (62 - i.velocidade) * 0.02, 0, 0.9);
      pitch = clamp(1 + (i.velocidade - 62) * 0.45, -8, 8);
      flaps = dist < 2500 ? 3 : 2;
      if (i.alturaSolo < 15) fase = 'arredondar';
    } else if (fase === 'arredondar') {
      pot = 0; const g = geo(ci);
      bank = clamp(dAng(g.c.rumo - clamp(g.lat * 0.2, -8, 8), i.rumo), -5, 5);
      pitch = clamp(2 + (15 - i.alturaSolo) * 0.3, 2, 7);
      if (i.noChao) fase = 'corrida';
    } else { pot = 0; freio = i.velocidadeSolo < 45 ? 1 : 0; }
    if (fases.at(-1) !== fase) fases.push(fase);
    const mx = clamp(0.045 * (bank - i.inclinacao) - 0.004 * i.taxaRolagem, -0.75, 0.75);
    const my = pitch == null ? 0 : clamp(0.07 * (pitch - i.arfagem) - 0.025 * i.taxaArfagem, -0.8, 0.9);
    evs = evs.concat(V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), potencia: pot, flaps, freio, manche: { x: mx, y: my } }, 'medio'), {}));
    if (av.pane) break;
    if (k % 12 === 0) { msgs.push(...V.acompanharVoo(voo, av, V.leitura(av), evs, 0.1)); evs = []; }
    if (voo.pousos > 0) break;
  }
  return { av, voo, fases, msgs };
}

for (const id of ['ilha-azul', 'serra', 'fazenda', 'hidro']) {
  test(`voo: decola e pousa no aeroporto ${id} (modelo puro)`, () => {
    const r = pilotar(id);
    assert.equal(r.av.pane, null, `pane: ${JSON.stringify(r.av.pane)} em ${r.fases.join('>')}`);
    assert.equal(r.voo.pousos, 1, r.fases.join('>'));
    const ap = M.aeroporto(id);
    assert.ok(r.msgs[0].torre.includes(`livre decolagem pista ${M.cabeceiras(ap)[0].nome}`), r.msgs[0].torre);
    assert.equal(r.msgs[0].quem, ap.radio);
    assert.ok(r.msgs.some((m) => m.torre?.includes(`livre pouso pista ${M.cabeceiras(ap)[1].nome}`)));
    const nota = r.msgs.find((m) => m.pousou)?.pousou;
    assert.ok(nota.naPista && nota.estrelas >= 2, JSON.stringify(nota));
    assert.equal(nota.ap, id);
    assert.ok(r.msgs.some((m) => m.torre?.includes(`bem-vindo ${ap.chegada}`)));
  });
  test(`voo: começa no ar alinhado com ${id} e pousa`, () => {
    const ap = M.aeroporto(id); const c = M.cabeceiras(ap)[0];
    const i = M.inicioDoVoo('ar', id);
    assert.equal(i.rumo, c.rumo);
    assert.ok(Math.abs((i.altitude - ap.elevacao) * V.PES - 1000) < 20, 'uns 1.000 pés acima da pista');
    assert.ok(Math.abs(Math.hypot(i.x - c.x, i.z - c.z) - 3200) < 1, 'a uns 3 km da cabeceira');
    const r = pilotar(id, 'ar', 200);
    assert.equal(r.av.pane, null);
    assert.equal(r.voo.pousos, 1);
    assert.ok(r.msgs[0].torre.includes(`livre pouso pista ${c.nome}`), r.msgs[0].torre);
  });
}

test('voo: pista de terra freia mais que asfalto', () => {
  const corre = (id) => {
    const { av } = V.comecarVoo('pista', id);
    av.v = { ...av.v, ...(() => { const d = M.direcao(av.rumo ?? M.cabeceiras(M.aeroporto(id))[0].rumo); return { x: d.x * 20, z: d.z * 20 }; })() };
    const x0 = { ...av.p };
    rodar(av, () => comando(0), 20);
    return Math.hypot(av.p.x - x0.x, av.p.z - x0.z);
  };
  assert.ok(corre('fazenda') < corre('ilha-azul') * 0.9, `${corre('fazenda')} vs ${corre('ilha-azul')}`);
});

test('voo: casas e árvores perto da pista são obstáculos', () => {
  const c = M.casas()[0];
  assert.ok(M.casas().length > 30);
  assert.ok(M.bateu(c.x, M.altura(c.x, c.z) + 2, c.z), 'bater na casa');
  assert.equal(M.bateu(c.x, M.altura(c.x, c.z) + 80, c.z), null, 'passar por cima');
  // a física dá pane ao bater
  const { av } = V.aviaoEmVoo({ x: c.x - 25, z: c.z, altitude: M.altura(c.x, c.z) + 3, rumo: 90, velocidade: 50 / V.KT });
  av.p.y = M.altura(c.x, c.z) + 3;
  rodar(av, () => comando(0.6), 2);
  assert.equal(av.pane?.motivo, 'predio', JSON.stringify(av.pane));
});

test('voo: tempo, nuvens, turbulência e vento são sempre iguais para a mesma semente', () => {
  for (const t of ['sol', 'nuvens', 'mar', 'chuva', 'neblina']) assert.ok(M.TEMPOS[t].nome);
  assert.ok(M.TEMPOS.nuvens.base < M.TEMPOS.sol.base, 'nuvens mais baixas');
  assert.ok(M.TEMPOS.neblina.visibilidade < M.TEMPOS.chuva.visibilidade && M.TEMPOS.chuva.visibilidade < M.TEMPOS.sol.visibilidade);
  assert.equal(M.coberturaEm('nuvens', 1000, -2000, 7), M.coberturaEm('nuvens', 1000, -2000, 7));
  // no tempo de chuva quase tudo está coberto; no sol, pouco
  let chuva = 0; let sol = 0; let n = 0;
  for (let x = -8000; x < 28000; x += 900) for (let z = -16000; z < 6000; z += 900) { chuva += M.coberturaEm('chuva', x, z, 3) > 0; sol += M.coberturaEm('sol', x, z, 3) > 0; n++; }
  assert.ok(chuva / n > 0.6 && sol / n < 0.3, `${chuva / n} ${sol / n}`);
  // dentro da nuvem: no meio da camada onde há cobertura; fora: bem abaixo
  const T = M.TEMPOS.chuva;
  let dentro = null;
  for (let x = 0; x < 20000 && !dentro; x += 100) if (M.coberturaEm('chuva', x, 0, 3) >= 1) dentro = x;
  assert.ok(M.nuvemEm('chuva', dentro, T.base + T.espessura / 2, 0, 3) > 0.5);
  assert.equal(M.nuvemEm('chuva', dentro, 50, 0, 3), 0);
  // turbulência: forte perto das montanhas, nada no mar calmo; determinística
  const a = M.turbulenciaEm(M.CONDOR.x + 800, 900, M.CONDOR.z, 12.3, { semente: 5 });
  const b = M.turbulenciaEm(M.CONDOR.x + 800, 900, M.CONDOR.z, 12.3, { semente: 5 });
  assert.deepEqual(a, b);
  let forte = 0;
  for (let t = 0; t < 30; t += 0.25) { const q = M.turbulenciaEm(M.CONDOR.x + 800, 900, M.CONDOR.z, t, { semente: 5 }); forte = Math.max(forte, Math.hypot(q.x, q.y, q.z)); }
  assert.ok(forte > 0.3, `turbulência na montanha ${forte}`);
  assert.deepEqual(M.turbulenciaEm(-9000, 300, 5000, 4, { semente: 5 }), { x: 0, y: 0, z: 0 });
  // vento: mesma semente, mesmas rajadas; vento forte tem rajadas mais fortes
  const vf = V.sortearVento('fraco', () => 0.3); const vF = V.sortearVento('forte', () => 0.3);
  const amp = (v) => { let mn = Infinity; let mx = 0; for (let t = 0; t < 120; t += 0.5) { const w = V.ventoEm({ vento: v }, t); const m = Math.hypot(w.x, w.z); mn = Math.min(mn, m); mx = Math.max(mx, m); } return mx - mn; };
  assert.ok(amp(vF) > amp(vf) * 2);
  assert.deepEqual(V.ventoEm({ vento: vF }, 33.3), V.ventoEm({ vento: vF }, 33.3));
  assert.ok(V.ambienteDoVoo(vF).turbulencia.forca > V.ambienteDoVoo(vf).turbulencia.forca);
});

test('voo: a fugoide (sobe e desce sozinho) amortece logo', () => {
  const { av, potencia } = V.aviaoEmVoo({ altitude: 600, velocidade: 50 });
  av.v.y += 4; // um empurrão para cima, e mãos fora do manche
  const { leituras } = rodar(av, () => comando(potencia), 150);
  const alts = leituras.map((i) => i.altitude);
  const media = alts.slice(-30).reduce((a, b) => a + b, 0) / 30;
  const pico = (de, ate) => Math.max(...alts.slice(de, ate).map((h) => Math.abs(h - media)));
  assert.ok(pico(60, 120) < pico(0, 60) * 0.4, `${pico(0, 60).toFixed(1)} → ${pico(60, 120).toFixed(1)} pés`);
});

test('voo: torre libera a decolagem, avisa o pouso e dá a nota', () => {
  const voo = V.novoVoo({ inicio: 'pista', vento: V.sortearVento('fraco', () => 0.5) });
  const { av } = V.comecarVoo('pista');
  const msgs = V.acompanharVoo(voo, av, V.leitura(av), [], 0.1);
  assert.ok(msgs.some((m) => /livre decolagem pista 09/.test(m.torre)), JSON.stringify(msgs));
  assert.equal(msgs[0].quem, M.ILHA_AZUL.radio);
});

test('voo: opções e inclinação do celular', () => {
  assert.deepEqual(V.normalizarOpcoes(null), V.OPCOES_PADRAO);
  const o = V.normalizarOpcoes({ inicio: 'ar', hora: 'madrugada', ajuda: 'realista', aeroporto: 'serra', tempo: 'neblina', camera: 'livre', minimapa: 'norte', x: 1 });
  assert.deepEqual(o, { ...V.OPCOES_PADRAO, inicio: 'ar', ajuda: 'realista', aeroporto: 'serra', tempo: 'neblina', camera: 'livre', minimapa: 'norte' });
  assert.equal(V.normalizarOpcoes({ hora: 'noite' }).hora, 'noite', 'a noite também vale no voo livre');
  assert.equal(V.normalizarOpcoes({ aeroporto: 'lua', tempo: 'neve', camera: 'drone', minimapa: 1 }).aeroporto, 'ilha-azul');
  for (const id of M.AEROPORTOS.map((a) => a.id)) assert.ok(V.OPCOES.aeroporto.includes(id));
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

test('voo: bússola, distâncias e minimapa', async () => {
  const mapa = await import('../jogos/src/voo-mapa.js');
  assert.deepEqual([0, 44, 90, 135, 180, 225, 270, 315, 359].map(mapa.pontoCardeal), ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste', 'norte']);
  const { av } = V.comecarVoo('pista');
  const serra = M.aeroporto('serra');
  const r = V.rumoEDistancia(av, serra);
  assert.ok(Math.abs(r.d - Math.hypot(serra.pista.x - av.p.x, serra.pista.z - av.p.z)) < 1e-6);
  assert.ok(r.rumo > 45 && r.rumo < 90, `a Serra fica a lés-nordeste: ${r.rumo}`);
  assert.equal(V.textoDistancia(4230), '4,2 km');
  assert.equal(V.textoDistancia(780), '800 m');
  assert.equal(V.textoDistancia(20400), '20 km');
  // minimapa: perto no chão, mais longe alto e rápido, sempre entre os limites
  assert.ok(V.escalaMinimapa(0, 0) < V.escalaMinimapa(3000, 110));
  assert.equal(V.escalaMinimapa(-50, 0), 14);
  assert.equal(V.escalaMinimapa(30000, 300), 80);
  assert.equal(M.aeroportoMaisPerto(serra.pista.x + 10, serra.pista.z).ap.id, 'serra');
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
  // as opções novas (aeroporto, tempo, câmera, minimapa) também vão e voltam
  d.prefs.voo = { ...d.prefs.voo, aeroporto: 'hidro', tempo: 'chuva', camera: 'torre', minimapa: 'norte' };
  const copia2 = d.montarCopia([]);
  d.prefs.voo = null;
  d.restaurarCopia(JSON.stringify(copia2), []);
  const o = V.normalizarOpcoes(d.prefs.voo);
  assert.deepEqual([o.aeroporto, o.tempo, o.camera, o.minimapa, o.ajuda], ['hidro', 'chuva', 'torre', 'norte', 'medio']);
});
