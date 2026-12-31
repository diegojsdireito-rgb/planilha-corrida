import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../jogos/src/voo.js';
import * as M from '../jogos/src/voo-mundo.js';
import * as A from '../jogos/src/voo-avioes.js';
import * as MI from '../jogos/src/voo-missoes.js';
import * as P from './voo-pilotos.js';

const MAR = { altura: () => -100, superficie: () => 'agua' };

// decola da pista (ou da raia, o Albatroz) e sobe 800 pés
function decolar(id, nivel = 'facil') {
  const S = V.TIPOS[id];
  const { av, cmd } = V.comecarVoo('pista', S.flutuadores ? 'hidro' : 'ilha-azul', null, id);
  const bruto = { ...V.comandoNeutro(), ...cmd, manche: { x: 0, y: 0 } };
  const pil = P.criarPiloto({ inicio: 'rolagem', fases: { ...P.fasesDecolagem(S, { ate: av.p.y * V.PES + 800 }), pronto: () => ({ pot: 0.8, bank: 0, pitch: 3 }) } });
  const x0 = { ...av.p }; let corrida = null;
  const { eventos } = P.rodar({ av, bruto, piloto: pil, nivel, segundos: 120, parar: () => pil.fase() === 'pronto', depois: (a) => { if (corrida === null && !a.noChao) corrida = Math.hypot(a.p.x - x0.x, a.p.z - x0.z); } });
  return { av, corrida, eventos, pil };
}
// pousa a partir da final ('ar'), numa pista ou na raia; opcoes do fasesPouso (trem: 0 = de barriga)
function pousar(id, { tipoInicio = id, pista = null, trem = 1, nivel = 'facil', antes = null } = {}) {
  const S = V.TIPOS[id];
  const r = V.comecarVoo('ar', S.flutuadores && !pista ? 'hidro' : 'ilha-azul', null, tipoInicio);
  let av = r.av;
  if (tipoInicio !== id) av = V.aviaoEmVoo({ x: av.p.x, z: av.p.z, altitude: av.p.y, rumo: 90, velocidade: (S.nos.aprox + 8) / V.KT, flaps: 1, tipo: id }).av;
  antes?.(av);
  const P0 = pista ?? (S.flutuadores ? P.raiaDe(1) : P.pistaDe('ilha-azul', 0));
  const bruto = { ...V.comandoNeutro(), ...r.cmd, trem, manche: { x: 0, y: 0 } };
  const pil = P.criarPiloto({ inicio: 'final', fases: { ...P.fasesPouso(S, P0, { proxima: 'fim', trem }), fim: () => ({ pot: 0, freio: true, trem }) } });
  const { eventos } = P.rodar({ av, bruto, piloto: pil, nivel, segundos: 240, parar: () => pil.fase() === 'fim' });
  return { av, toque: pil.reg.toques[0], eventos, pil, P0 };
}

// ---------- Os quatro aviões no modelo de voo ----------
test('cada avião tem seus números: estol e cruzeiro perto do pedido', () => {
  const esperado = { sabia: [45, 100], gaviao: [50, 130], albatroz: [45, 95], condor: [null, 160], falcao: [74, 300] };
  for (const [id, [estol, cruzeiro]] of Object.entries(esperado)) {
    const S = V.TIPOS[id];
    const vs = V.velocidadeDeEstol(0, null, S) * V.KT;
    if (estol) assert.ok(Math.abs(vs - estol) < 3, `${id}: estol ${vs.toFixed(1)} nós`);
    // dá para voar nivelado no cruzeiro com menos de 85% de potência (o Condor com o trem recolhido)
    const eq = V.equilibrio(cruzeiro / V.KT, 900, 0, S, S.tremRetratil ? 0 : 1);
    assert.ok(eq.potencia > 0.4 && eq.potencia < 0.85, `${id}: potência de cruzeiro ${eq.potencia.toFixed(2)}`);
  }
  assert.equal(V.tipoDe({ tipo: 'nada' }), V.SABIA);
  assert.ok(V.CONDOR.motores.length === 2 && V.CONDOR.tremRetratil);
  assert.ok(V.ALBATROZ.flutuadores && V.ALBATROZ.rodas.every((r) => r.flutuador));
  assert.ok(V.GAVIAO.acrobatico && V.GAVIAO.nos.cruzeiro > V.SABIA.nos.cruzeiro);
});

test('cada avião decola e pousa no modelo puro (o Albatroz na água)', () => {
  const maxCorrida = { sabia: 500, gaviao: 450, albatroz: 600, condor: 750, falcao: 700 };
  for (const id of Object.keys(V.TIPOS)) {
    const d = decolar(id);
    assert.equal(d.av.pane, null, `${id}: sem pane na decolagem`);
    assert.equal(d.pil.fase(), 'pronto', `${id}: subiu 800 pés`);
    assert.ok(d.corrida < maxCorrida[id], `${id}: corrida ${d.corrida?.toFixed(0)} m`);
    if (id === 'condor') assert.ok(d.av.trem < 0.05, 'o Condor recolheu o trem subindo');
    const p = pousar(id);
    assert.equal(p.av.pane, null, `${id}: pousou inteiro`);
    assert.ok(p.toque, `${id}: tocou`);
    assert.ok(p.toque.vs * V.PES_MIN > -600, `${id}: toque ${(p.toque.vs * V.PES_MIN).toFixed(0)} pés/min`);
    assert.equal(!!p.toque.agua, id === 'albatroz', `${id}: ${id === 'albatroz' ? 'na água' : 'na pista'}`);
    const nota = p.toque.agua ? V.notaNaAgua(p.toque) : V.notaDoPouso({ vs: p.toque.vs, desvio: M.naPista(M.ILHA_AZUL, p.toque.x, p.toque.z).desvio });
    assert.ok(nota.estrelas >= 2, `${id}: nota ${nota.estrelas}`);
    assert.ok(V.leitura(p.av).velocidadeSolo < 3, `${id}: parou`);
  }
});

test('Albatroz: flutua e taxia na água, e não pousa na terra', () => {
  // começa boiando na raia, parado
  const { av } = V.comecarVoo('pista', 'hidro', null, 'albatroz');
  assert.ok(av.noChao);
  for (let k = 0; k < 240; k++) V.passo(av, V.aplicarAjuda(av, V.comandoNeutro(), 'facil'), {});
  assert.equal(av.pane, null);
  assert.ok(av.naAgua, 'boiando');
  assert.ok(M.naRaia(av.p.x, av.p.z).naRaia, 'na raia');
  // um pouco de potência e o leme: anda e vira na água
  const r0 = V.leitura(av).rumo;
  for (let k = 0; k < 120 * 20; k++) V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), potencia: 0.25, leme: 0.8 }, 'facil'), {});
  const i = V.leitura(av);
  assert.equal(av.pane, null);
  assert.ok(i.velocidadeSolo > 2 && i.velocidadeSolo < 15, `taxiando a ${i.velocidadeSolo.toFixed(1)} nós`);
  assert.ok(Math.abs(P.difAng(i.rumo, r0)) > 30, 'virou com o leme d\'água');
  // tirando a potência, a água freia
  for (let k = 0; k < 120 * 30; k++) V.passo(av, V.aplicarAjuda(av, V.comandoNeutro(), 'facil'), {});
  assert.ok(V.leitura(av).velocidadeSolo < 1);
  // pousar na pista da Ilha Azul quebra os flutuadores
  const p = pousar('albatroz', { tipoInicio: 'sabia', pista: P.pistaDe('ilha-azul', 0) });
  assert.equal(p.av.pane?.motivo, 'terra-hidro');
  assert.match(MI.textoDaPane('terra-hidro', 'Albatroz'), /só pousa na água/);
  // e o Sabiá continua sem poder encostar na água
  assert.equal(V.comecarVoo('pista', 'ilha-azul').av.tipo, 'sabia');
});

test('Condor: trem retrátil, aviso de trem e pouso de barriga é pane', () => {
  // de barriga: pane
  const p = pousar('condor', { trem: 0 });
  assert.equal(p.av.pane?.motivo, 'barriga');
  assert.match(MI.textoDaPane('barriga', 'Condor'), /barriga/);
  // o aviso de trem: perto do chão, descendo, potência baixa e trem recolhido
  const { av } = V.aviaoEmVoo({ x: -3000, altitude: 150, velocidade: 50, tipo: 'condor', trem: 0 });
  const info = { ...V.leitura(av), vs: -500 };
  assert.equal(A.avisoDoTrem(av, info, { potencia: 0.2 }), true);
  av.trem = 1;
  assert.equal(A.avisoDoTrem(av, info, { potencia: 0.2 }), false);
  // o trem leva uns segundos para descer e para subir
  const b = V.aviaoEmVoo({ x: -3000, altitude: 600, velocidade: 60, tipo: 'condor', trem: 0 }).av;
  const cmd = { ...V.comandoNeutro(), potencia: 0.7, trem: 1 };
  for (let k = 0; k < 120; k++) V.passo(b, V.aplicarAjuda(b, cmd, 'facil'), MAR);
  assert.ok(b.trem > 0.1 && b.trem < 0.5, `descendo: ${b.trem.toFixed(2)}`);
  for (let k = 0; k < 120 * 5; k++) V.passo(b, V.aplicarAjuda(b, cmd, 'facil'), MAR);
  assert.equal(b.trem, 1);
  // no chão, o trem não sobe (a trava do trem)
  const c = V.comecarVoo('pista', 'ilha-azul', null, 'condor').av;
  for (let k = 0; k < 240; k++) V.passo(c, V.aplicarAjuda(c, { ...V.comandoNeutro(), trem: 0 }, 'facil'), {});
  assert.equal(c.trem, 1);
  assert.equal(c.pane, null);
});

test('Condor: voa com um motor só, mas vira para o lado do motor parado sem leme', () => {
  for (const nivel of ['facil', 'medio']) {
    const { av } = V.aviaoEmVoo({ x: -20000, altitude: 600, velocidade: 100 / V.KT, tipo: 'condor' });
    av.motorFalho = 0;
    const bruto = { ...V.comandoNeutro(), potencia: 1, trem: 0 };
    const pil = P.criarPiloto({ inicio: 'a', fases: { a: (i) => ({ pot: 1, bank: P.curvaPara(i, 90, 10), pitch: P.segurarAlt(i, 2500, 100, 4), trem: 0 }) } });
    const y0 = av.p.y;
    P.rodar({ av, bruto, piloto: pil, nivel, segundos: 60, amb: MAR });
    const i = V.leitura(av);
    assert.ok(Math.abs(P.difAng(i.rumo, 90)) < 10, `${nivel}: rumo ${i.rumo.toFixed(0)}`);
    assert.ok(av.p.y > y0, `${nivel}: ainda sobe com um motor`);
    assert.ok(av.rpms[0] < 100 && av.rpms[1] > 1500, 'a hélice do motor parado para');
  }
  const { av } = V.aviaoEmVoo({ x: -20000, altitude: 600, velocidade: 100 / V.KT, tipo: 'condor' });
  av.motorFalho = 1;
  const bruto = { ...V.comandoNeutro(), potencia: 1, trem: 0 };
  P.rodar({ av, bruto, piloto: P.criarPiloto({ inicio: 'a', fases: { a: () => ({ pot: 1, x: 0, pitch: 4, trem: 0 }) } }), nivel: 'realista', segundos: 20, amb: MAR });
  assert.ok(P.difAng(V.leitura(av).rumo, 90) > 30, 'sem leme, o motor direito parado puxa para a direita');
});

test('Gavião: voa de dorso por pouco tempo e o motor engasga depois', () => {
  const { av, potencia } = V.aviaoEmVoo({ x: -20000, altitude: 1500, velocidade: 140 / V.KT, tipo: 'gaviao' });
  av.q = V.orientacao(90, 0, 180);
  const cmd = { ...V.comandoNeutro(), potencia: Math.max(potencia, 0.9) };
  const ev = [];
  for (let k = 0; k < 120 * 20; k++) {
    // de dorso, empurra o manche um pouco para segurar o nariz no horizonte (puxar leva o nariz para o mar)
    const i = V.leitura(av);
    const y = P.limitar(-0.15 + 0.04 * i.arfagem + 0.01 * i.vs / 100, -1, 1);
    const c = V.aplicarAjuda(av, { ...cmd, manche: { x: 0, y } }, 'realista');
    ev.push(...V.passo(av, c, MAR));
  }
  assert.ok(av.dorso > 10 || av.engasgou, 'contou o tempo de dorso');
  assert.ok(ev.some((e) => e.tipo === 'engasgou') || av.engasgou, 'o motor engasgou depois de ~15 s de dorso');
});

// ---------- Panes surpresa ----------
test('panes: cada uma muda o avião e a torre dá a dica', () => {
  const rnd = () => 0.2;
  const novo = (tipo) => V.aviaoEmVoo({ x: -20000, altitude: 600, velocidade: 50, tipo, trem: 0 }).av;
  let av = novo('sabia');
  assert.deepEqual(A.panesPossiveis(av), ['motor', 'combustivel', 'flaps', 'velocimetro']);
  assert.ok(A.panesPossiveis(novo('condor')).includes('trem'));
  assert.match(A.aplicarPane(av, 'motor', rnd).torre, /motor parou/);
  assert.equal(av.motorParado, true);
  av = novo('condor');
  assert.match(A.aplicarPane(av, 'motor', rnd).torre, /LEME/);
  assert.equal(av.motorFalho, 0);
  av = novo('sabia');
  A.aplicarPane(av, 'combustivel', rnd);
  const c0 = av.combustivel;
  for (let k = 0; k < 120 * 60; k++) V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), potencia: 0.6 }, 'facil'), MAR);
  assert.ok(c0 - av.combustivel > 0.25, 'o vazamento esvazia o tanque em uns minutos');
  av = novo('sabia');
  A.aplicarPane(av, 'flaps', rnd);
  for (let k = 0; k < 120 * 5; k++) V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), potencia: 0.6, flaps: 3 }, 'facil'), MAR);
  assert.equal(av.flapsGraus, 0, 'flaps travados não descem');
  av = novo('condor');
  A.aplicarPane(av, 'trem', rnd);
  for (let k = 0; k < 120 * 6; k++) V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), potencia: 0.7, trem: 1 }, 'facil'), MAR);
  assert.ok(av.trem < 0.01, 'o trem travado não baixa');
  const evs = [];
  for (let k = 0; k < 120 * (V.TEMPO_MANIVELA + 0.5); k++) evs.push(...V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), potencia: 0.7, trem: 1, manivela: true }, 'facil'), MAR));
  assert.equal(av.trem, 1, 'segurando a manivela, desce');
  assert.ok(evs.some((e) => e.tipo === 'manivela'));
  av = novo('sabia');
  A.aplicarPane(av, 'velocimetro', rnd);
  const travado = av.velocimetroTravado;
  for (let k = 0; k < 120 * 10; k++) V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), potencia: 0.1 }, 'facil'), MAR);
  const i = V.leitura(av);
  assert.equal(i.velocidade, travado, 'o velocímetro não se mexe');
  assert.notEqual(Math.round(i.velocidadeReal), travado);
});

test('panes: acontecem no ar depois da decolagem, com lembretes, e o pouso inteiro dá bônus', () => {
  const { av } = V.aviaoEmVoo({ x: -20000, altitude: 600, velocidade: 50, tipo: 'sabia' });
  const ps = A.novasPanes(() => 0);
  assert.equal(ps.quando, 35);
  const saidas = [];
  for (let t = 0; t < 120; t += 0.1) saidas.push(...A.acompanharPanes(ps, av, { ...V.leitura(av), alturaSolo: 2000 }, [], 0.1, () => 0));
  const pane = saidas.find((s) => s.pane);
  assert.equal(pane.pane, 'motor');
  assert.ok(pane.torre.length > 20);
  assert.ok(saidas.filter((s) => s.torre).length >= 2, 'a torre lembra o que fazer');
  assert.equal(A.bonusDaPane(ps, { naPista: true }), A.BONUS_PANE);
  assert.equal(A.bonusDaPane(ps, { naPista: true }), 0, 'uma vez só');
  // no chão não acontece
  const chao = V.comecarVoo('pista').av;
  const ps2 = A.novasPanes(() => 0);
  for (let t = 0; t < 200; t += 0.1) A.acompanharPanes(ps2, chao, V.leitura(chao), [], 0.1);
  assert.equal(ps2.aconteceu, false);
});

test('panes: o Condor com o trem travado baixa na manivela e pousa; com o velocímetro travado, pousa pela atitude', () => {
  const p = pousar('condor', {
    antes: (av) => { av.trem = 0; A.aplicarPane(av, 'trem'); },
    trem: 1,
  });
  // o piloto pede o trem, mas sem a manivela ele não baixa: de barriga
  assert.equal(p.av.pane?.motivo, 'barriga');
  // agora com a manivela segurada na final
  const S = V.CONDOR;
  const r = V.comecarVoo('ar', 'ilha-azul', null, 'condor');
  r.av.trem = 0; A.aplicarPane(r.av, 'trem');
  const P0 = P.pistaDe('ilha-azul', 0);
  const fases = P.fasesPouso(S, P0, { proxima: 'fim' });
  const final = fases.final;
  fases.final = (i, ctx) => ({ ...final(i, ctx), manivela: ctx.av.tremTravado });
  const pil = P.criarPiloto({ inicio: 'final', fases: { ...fases, fim: () => ({ pot: 0, freio: true }) } });
  P.rodar({ av: r.av, bruto: { ...V.comandoNeutro(), ...r.cmd, trem: 1 }, piloto: pil, segundos: 240, parar: () => pil.fase() === 'fim' });
  assert.equal(r.av.pane, null, 'pousou inteiro com a manivela');
  assert.ok(pil.reg.toques.length > 0);
  // velocímetro travado: o piloto (que lê o velocímetro) voa pela velocidade de verdade só na física
  const v = pousar('sabia', { antes: (av) => A.aplicarPane(av, 'velocimetro') });
  assert.equal(v.av.pane, null);
  assert.ok(v.toque);
});

// ---------- Os aviões novos se liberam com as lições ----------
test('aviões: Gavião na lição 6, Albatroz na 9 e Condor com as 12; o cadeado diz o que falta', () => {
  assert.equal(A.aviaoLiberado('sabia', {}), true);
  assert.equal(A.aviaoLiberado('gaviao', { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 }), false);
  assert.equal(A.aviaoLiberado('gaviao', { 6: 1 }), true);
  assert.equal(A.aviaoLiberado('albatroz', { 6: 3 }), false);
  assert.equal(A.aviaoLiberado('albatroz', { 9: 2 }), true);
  const onze = Object.fromEntries(Array.from({ length: 11 }, (_, k) => [k + 1, 1]));
  assert.equal(A.aviaoLiberado('condor', onze), false);
  assert.equal(A.aviaoLiberado('condor', { ...onze, 12: 1 }), true);
  assert.equal(A.textoCadeado('gaviao'), 'Complete a lição 6');
  assert.equal(A.textoCadeado('albatroz'), 'Complete a lição 9');
  assert.equal(A.textoCadeado('condor'), 'Complete as 12 lições');
  assert.deepEqual(A.avioesNovos({ 5: 3 }, { 5: 3, 6: 1 }), ['gaviao']);
  // o avião guardado só vale se estiver liberado
  assert.equal(A.aviaoDoVoo({ aviao: 'condor', licoes: { 6: 1 } }), 'sabia');
  assert.equal(A.aviaoDoVoo({ aviao: 'gaviao', licoes: { 6: 1 } }), 'gaviao');
  // o Albatroz começa o voo livre na água, na Base de Hidroavião
  const voo = V.novoVoo({ inicio: 'pista', ap: 'ilha-azul', aviao: 'albatroz' });
  assert.equal(voo.ap, 'hidro');
  const r = V.comecarVoo('pista', 'hidro', null, 'albatroz');
  assert.ok(M.naRaia(r.av.p.x, r.av.p.z).naRaia);
  const r2 = V.comecarVoo('ar', 'hidro', null, 'albatroz');
  assert.ok(!r2.av.noChao && r2.av.p.y > 200);
});

test('missões: três por avião, liberadas com o avião, estrelas e moedas como as lições', () => {
  assert.equal(MI.MISSOES.length, 9);
  assert.deepEqual(MI.MISSOES.map((m) => m.id), V.IDS_MISSOES);
  for (const a of ['gaviao', 'albatroz', 'condor']) assert.equal(MI.missoesDoAviao(a).length, 3);
  for (const m of MI.MISSOES) {
    assert.equal(m.estrelas.length, 3);
    assert.ok(m.metas.length >= 3);
    assert.ok(m.titulo && m.objetivo && m.icone);
  }
  assert.equal(MI.missaoLiberada({ 6: 1 }, 'looping'), true);
  assert.equal(MI.missaoLiberada({ 6: 1 }, 'pier'), false);
  assert.equal(MI.cadeadoDaMissao('trem'), 'Complete as 12 lições');
  let r = MI.registrarMissao({}, 'looping', 2);
  assert.deepEqual(r.missoes, { looping: 2 });
  assert.equal(r.moedas, 20);
  r = MI.registrarMissao(r.missoes, 'looping', 1);
  assert.equal(r.moedas, 0);
  assert.equal(r.missoes.looping, 2, 'fica a melhor');
  r = MI.registrarMissao(r.missoes, 'looping', 3);
  assert.equal(r.moedas, 10);
  assert.deepEqual(MI.resumoMissoes(r.missoes), { feitas: 1, estrelas: 3, total: 9, max: 27 });
  // os aros 3D: passar de frente pelo centro de um aro subindo na vertical
  const a = { x: 0, y: 100, z: 0, dir: 90, incl: 90 };
  assert.ok(Math.abs(MI.relativoAoAro3d(a, { x: 0, y: 90, z: 0 }).ao + 10) < 1e-9);
  assert.ok(MI.relativoAoAro3d(a, { x: 5, y: 110, z: 0 }).fora - 5 < 1e-9);
});

// cada missão é passável por um piloto automático simples
function missaoComPiloto(id, nivel = 'facil') {
  const prep = MI.preparoDaMissao(id);
  const L = MI.novaMissao(id);
  const bruto = { ...V.comandoNeutro(), ...prep.cmd, manche: { x: 0, y: 0 } };
  const piloto = P.criarPiloto(P.PLANOS_MISSOES[id]());
  const pil = (c) => piloto({ ...c, L });
  pil.reg = piloto.reg;
  const saidas = [];
  P.rodar({
    av: prep.av, bruto, amb: V.ambienteDoVoo(prep.vento), piloto: pil, nivel, segundos: 1200, protecaoEstol: prep.protecaoEstol,
    acompanhar: (av, info, eventos, dt) => saidas.push(...MI.acompanharMissao(L, { av, info, eventos, dt, cmd: { potencia: bruto.potencia, flaps: bruto.flaps, trem: bruto.trem, fumaca: !!bruto.fumaca } })),
    parar: () => !!L.fim,
  });
  return { L, saidas, av: prep.av };
}
for (const m of MI.MISSOES) {
  test(`missão "${m.titulo}" (${m.aviao}) passa com um piloto automático simples`, () => {
    const { L, saidas, av } = missaoComPiloto(m.id);
    assert.ok(L.fim, 'terminou');
    assert.equal(L.fim.ok, true, `${L.fim.titulo ?? ''} ${L.fim.texto ?? ''}`);
    assert.ok(L.fim.estrelas >= 2, `${L.fim.estrelas} estrelas: ${L.fim.criterios.map((c) => `${c.texto}=${c.ok}`).join(', ')}`);
    assert.equal(av.pane, null);
    assert.ok(L.metas.every((x) => x.feito), 'todas as metas');
    assert.ok(saidas.some((s) => s.fala), 'o instrutor falou');
    if (m.id === 'looping' || m.id === 'show') assert.ok(saidas.filter((s) => s.aro !== undefined).length >= 4);
  });
}

test('missões: falhas (Looping sem puxar, Show sem fumaça, Albatroz no mar, Condor de barriga)', () => {
  // voando reto pelo looping: passa pelo aro de saída sem ter dado a volta
  {
    const prep = MI.preparoDaMissao('looping');
    const L = MI.novaMissao('looping');
    const bruto = { ...V.comandoNeutro(), ...prep.cmd };
    const pil = P.criarPiloto({ inicio: 'a', fases: { a: (i, { av }) => ({ pot: 0.9, bank: P.limitar((av.p.z - 3000) * 0.05, -10, 10), pitch: P.segurarAlt(i, 2880, 135, 1) }) } });
    P.rodar({ av: prep.av, bruto, piloto: pil, segundos: 120, acompanhar: (av, info, eventos, dt) => MI.acompanharMissao(L, { av, info, eventos, dt, cmd: {} }), parar: () => !!L.fim });
    assert.equal(L.fim?.ok, false);
  }
  // show sem fumaça: passa, mas sem a estrela da fumaça (e o instrutor lembra)
  {
    const prep = MI.preparoDaMissao('show');
    const L = MI.novaMissao('show');
    const bruto = { ...V.comandoNeutro(), ...prep.cmd };
    const plano = P.PLANOS_MISSOES.show();
    for (const k of Object.keys(plano.fases)) { const f = plano.fases[k]; plano.fases[k] = (i, c) => ({ ...f(i, c), fumaca: false }); }
    const piloto = P.criarPiloto(plano);
    const pil = (c) => piloto({ ...c, L });
    const saidas = [];
    P.rodar({ av: prep.av, bruto, piloto: pil, segundos: 300, acompanhar: (av, info, eventos, dt) => saidas.push(...MI.acompanharMissao(L, { av, info, eventos, dt, cmd: { fumaca: false } })), parar: () => !!L.fim });
    assert.equal(L.fim?.ok, true);
    assert.equal(L.fim.criterios[1].ok, false);
    assert.ok(saidas.some((s) => /FUMAÇA/.test(s.fala ?? '')));
  }
  // o Condor de barriga na missão do trem: falha com o texto certo
  {
    const L = MI.novaMissao('trem');
    const { av } = V.comecarVoo('ar', 'ilha-azul', null, 'condor');
    av.pane = { motivo: 'barriga' };
    const s = MI.acompanharMissao(L, { av, info: V.leitura(av), eventos: [{ tipo: 'pane', motivo: 'barriga' }], dt: 0.1 });
    assert.equal(L.fim.ok, false);
    assert.equal(L.fim.titulo, 'Pouso de barriga!');
    assert.ok(s.some((x) => x.fim));
  }
});

// ---------- Dados guardados ----------
test('dados.js: o avião, as panes e as estrelas das missões ficam em prefs.voo, migram e se juntam na cópia', async () => {
  const m = new Map();
  globalThis.localStorage = {
    get length() { return m.size; }, key: (k) => [...m.keys()][k] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
  };
  // dados da entrega 3: sem avião, sem panes e sem missões
  m.set('mesa-de-jogos', JSON.stringify({ voo: { inicio: 'ar', licoes: { 1: 3 } } }));
  const d = await import('../jogos/src/dados.js?avioes=1');
  assert.equal(d.prefs.voo.aviao, 'sabia');
  assert.equal(d.prefs.voo.panes, 'nao');
  assert.deepEqual(d.prefs.voo.missoes, {});
  assert.deepEqual(d.prefs.voo.licoes, { 1: 3 });
  d.prefs.voo = { ...d.prefs.voo, aviao: 'gaviao', panes: 'sim', missoes: { looping: 2, show: 1 } };
  const copia = d.montarCopia([]);
  assert.equal(copia.voo.aviao, 'gaviao');
  assert.deepEqual(copia.voo.missoes, { looping: 2, show: 1 });
  // no aparelho, outras estrelas: junta pegando o melhor de cada missão
  d.prefs.voo = { aviao: 'sabia', missoes: { looping: 1, pier: 3, lixo: 9 } };
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.deepEqual(d.prefs.voo.missoes, { looping: 2, pier: 3, show: 1 });
  assert.equal(d.prefs.voo.aviao, 'sabia', 'as opções do aparelho ficam');
  // valores estranhos viram o padrão
  d.prefs.voo = null;
  d.restaurarCopia(JSON.stringify({ ...copia, voo: { aviao: 'jato', panes: 'talvez', missoes: { tonneau: 7, 'x y': 2 } } }), []);
  assert.equal(d.prefs.voo.aviao, 'sabia');
  assert.equal(d.prefs.voo.panes, 'nao');
  assert.deepEqual(d.prefs.voo.missoes, { tonneau: 3 });
  // as opções do jogo também normalizam
  const o = V.normalizarOpcoes({ aviao: 'albatroz', panes: 'sim', missoes: { pier: 2, nada: 1 } });
  assert.equal(o.aviao, 'albatroz');
  assert.equal(o.panes, 'sim');
  assert.deepEqual(o.missoes, { pier: 2 });
});

test('Falcão: jato liberado para todos, bem mais rápido, e uma puxada correndo não vira solavanco', () => {
  assert.equal(A.aviaoLiberado('falcao', {}), true);
  for (const id of ['sabia', 'gaviao', 'albatroz', 'condor']) assert.ok(V.FALCAO.nos.cruzeiro > V.TIPOS[id].nos.cruzeiro * 1.5, id);
  // potência toda, nivelado: passa de 380 nós sem pane
  const { av } = V.aviaoEmVoo({ x: 0, z: 0, altitude: 900, velocidade: 150, tipo: 'falcao', trem: 0 });
  for (let k = 0; k < 120 * 60; k++) { const i = V.leitura(av); V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), potencia: 1, trem: 0, manche: { x: 0, y: Math.max(-0.4, Math.min(0.4, -i.arfagem * 0.05 - i.vs * 0.0002)) } }, 'medio'), MAR); }
  assert.ok(V.leitura(av).velocidade > 380 && !av.pane, `${V.leitura(av).velocidade.toFixed(0)} nós`);
  // manche todo puxado a essa velocidade: menos de 8 vezes o peso, e o nariz sobe
  let gMax = 0; let sobe = 0;
  for (let k = 0; k < 120 * 3; k++) { const v0 = { ...av.v }; V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), potencia: 1, trem: 0, manche: { x: 0, y: 1 } }, 'facil'), MAR); gMax = Math.max(gMax, Math.hypot(av.v.x - v0.x, av.v.y - v0.y + 9.81 / 120, av.v.z - v0.z) * 120 / 9.81); sobe = Math.max(sobe, V.leitura(av).arfagem); }
  assert.ok(gMax < 8 && sobe > 15, `${gMax.toFixed(1)} g, ${sobe.toFixed(0)}°`);
});

test('mar de nuvens: camada fechada, com o Aeroporto da Serra e os picos por cima e a Ilha Azul embaixo', () => {
  const T = M.TEMPOS.mar; const topo = T.base + T.espessura;
  assert.ok(M.aeroporto('serra').elevacao > topo + 20);
  assert.ok(M.ILHA_AZUL.elevacao < T.base - 150);
  for (const [x, z] of [[0, 0], [9000, -4000], [25000, 5000]]) { assert.ok(M.nuvemEm('mar', x, (T.base + topo) / 2, z, 3) > 0.9); assert.equal(M.nuvemEm('mar', x, topo + 5, z, 3), 0); assert.equal(M.nuvemEm('mar', x, T.base - 5, z, 3), 0); }
  assert.ok(V.OPCOES.tempo.includes('mar') && V.normalizarOpcoes({ tempo: 'mar', aviao: 'falcao' }).aviao === 'falcao');
});
