import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as V from '../jogos/src/voo.js';
import * as M from '../jogos/src/voo-mundo.js';
import * as X from '../jogos/src/voo-escola.js';

const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
const difAng = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;
const RAD = Math.PI / 180;
const E = 10 * V.PES;

// ---------- Um piloto automático simples, como uma pessoa olhando os instrumentos ----------
// plano: { inicio, fases: { nome(i, ctx) → { pitch | y, bank | x, pot, flaps, freio, leme, proxima } } }
function pilotar(n, plano, { nivel = 'facil', limite = 600, antes = null } = {}) {
  const prep = X.preparoDaLicao(n);
  const av = prep.av;
  const amb = { ...V.ambienteDoVoo(prep.vento) };
  const bruto = { ...V.comandoNeutro(), ...prep.cmd, manche: { x: 0, y: 0 } };
  const L = X.novaLicao(n);
  const saidas = [];
  let fase = plano.inicio; let eventos = []; let tCtl = 0; let tLic = 0; let arfAnt = 0;
  const reg = { fases: [fase], toques: [] };
  const passos = Math.round(limite / V.DT);
  saidas.push(...X.acompanharLicao(L, { av, info: V.leitura(av), eventos: [], dt: 0, cmd: bruto }));
  for (let k = 0; k < passos && !L.fim; k++) {
    tCtl += V.DT; tLic += V.DT;
    if (tCtl >= 0.05) {
      const i = V.leitura(av);
      const taxaArf = (i.arfagem - arfAnt) / tCtl; arfAnt = i.arfagem;
      let r = plano.fases[fase](i, { av, L, reg, t: k * V.DT });
      while (r.proxima) { fase = r.proxima; reg.fases.push(fase); r = plano.fases[fase](i, { av, L, reg, t: k * V.DT }); }
      bruto.manche.x = r.x ?? (r.bank !== undefined ? limitar(0.045 * (r.bank - i.inclinacao) - 0.004 * i.taxaRolagem, -0.75, 0.75) : 0);
      bruto.manche.y = r.y ?? (r.pitch !== undefined ? limitar(0.07 * (r.pitch - i.arfagem) - 0.025 * taxaArf, -0.8, 0.9) : 0);
      if (r.pot !== undefined) bruto.potencia = limitar(r.pot, 0, 1);
      if (r.flaps !== undefined) bruto.flaps = r.flaps;
      bruto.freio = r.freio ? 1 : 0;
      bruto.leme = r.leme ?? 0;
      tCtl = 0;
    }
    const cmd = V.aplicarAjuda(av, bruto, nivel, { protecaoEstol: prep.protecaoEstol });
    const ev = V.passo(av, cmd, amb, V.DT);
    for (const e of ev) { eventos.push(e); if (e.tipo === 'toque') reg.toques.push(e); }
    if (antes) antes(av, k * V.DT);
    if (tLic >= 0.1 || av.pane) {
      saidas.push(...X.acompanharLicao(L, { av, info: V.leitura(av), eventos, dt: tLic, cmd: bruto }));
      eventos = []; tLic = 0;
    }
    if (av.pane && L.fim) break;
  }
  return { L, av, reg, saidas, prep };
}

// voo nivelado / subindo com uma velocidade alvo
const segurarAlt = (i, alt, kt = 75) => ({ pitch: limitar(2 + (alt - i.altitude) * 0.02 - i.vs * 0.004 + (i.velocidade - kt) * 0.15, -6, 12) });
const curvaPara = (i, rumo, max = 25) => limitar(difAng(rumo, i.rumo) * 1.5, -max, max);

// aproximação final para a 09 (rampa de 3°) até parar
function planoPouso({ flapsFinal = 3, decrab = false } = {}) {
  let zInt = 0; let integ = 0;
  return {
    inicio: 'final',
    fases: {
      final: (i, { av }) => {
        zInt = limitar(zInt - av.p.z * 0.002, -12, 12);
        // a trilha (e não o nariz) segue a linha da pista: no vento cruzado, isso faz o caranguejo
        const trilha = Math.atan2(av.v.x, -av.v.z) / RAD;
        const corr = limitar(-av.p.z * 0.25 + zInt, -30, 30);
        const bank = limitar(difAng(90 + corr, trilha) * 1.6, -18, 18);
        const dist = X.DADOS.MIRA09 - av.p.x;
        const rampa = E + Math.tan(3 * RAD) * Math.max(0, dist) * V.PES;
        const erro = rampa - i.altitude;
        if (i.alturaSolo < 18) return { proxima: 'arredondar' };
        // o nariz segura a rampa (razão de descida) e a potência, a velocidade
        const vsAlvo = limitar(-(63 * 101.27 * Math.tan(3 * RAD)) + erro * 5, -1100, 0);
        const pot = erro < -40 ? 0 : limitar(0.3 + (63 - i.velocidade) * 0.05 + erro * 0.002, 0, 0.9);
        integ = limitar(integ + (vsAlvo - i.vs) * 0.05 * 0.004, -4, 4);
        return { pot, bank, pitch: limitar(-1 + (vsAlvo - i.vs) * 0.01 + integ, -9, 8), flaps: dist < 2500 ? flapsFinal : 2 };
      },
      arredondar: (i, { av }) => {
        if (i.noChao) return { proxima: 'corrida' };
        const leme = decrab ? limitar(difAng(90, i.rumo) * 0.12, -1, 1) : 0;
        // no vento cruzado: o leme alinha o nariz e a asa baixa para o vento segura a deriva
        const bank = decrab ? limitar(-4 - (av.p.z + av.v.z * 2) * 1.2, -10, 4) : limitar(difAng(90 - limitar(av.p.z * 0.25, -10, 10), i.rumo) * 1.2, -6, 6);
        return { pot: 0, leme, bank, pitch: limitar(2 + (18 - i.alturaSolo) * 0.25, 2, 6), flaps: flapsFinal };
      },
      corrida: (i) => ({ pot: 0, bank: 0, y: 0, freio: i.velocidadeSolo < 45, flaps: flapsFinal }),
    },
  };
}

// ---------- Progresso, moedas e lições abertas ----------
test('escola: 12 lições, liberadas em ordem, e 10 moedas por estrela nova', () => {
  assert.equal(X.LICOES.length, 12);
  assert.deepEqual(X.LICOES.map((l) => l.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  for (const l of X.LICOES) {
    assert.ok(l.titulo && l.objetivo && l.icone && l.aprende.length && l.estrelas.length && l.metas.length, `lição ${l.n} completa`);
  }
  assert.equal(X.liberada({}, 1), true);
  assert.equal(X.liberada({}, 2), false);
  assert.equal(X.liberada({ 1: 1 }, 2), true);
  assert.equal(X.liberada({ 1: 3 }, 3), false);
  let r = X.registrarLicao({}, 1, 2);
  assert.deepEqual(r.licoes, { 1: 2 }); assert.equal(r.moedas, 20);
  r = X.registrarLicao(r.licoes, 1, 1);
  assert.deepEqual(r.licoes, { 1: 2 }, 'refazer pior não tira estrelas'); assert.equal(r.moedas, 0);
  r = X.registrarLicao(r.licoes, 1, 3);
  assert.equal(r.licoes[1], 3); assert.equal(r.moedas, 10, 'só paga a estrela nova');
  const tudo = Object.fromEntries(X.LICOES.map((l) => [l.n, 2]));
  assert.deepEqual(X.resumoEscola(tudo), { feitas: 12, estrelas: 24, total: 12, maximo: 36, completa: true });
  assert.equal(X.resumoEscola({ 1: 3, 2: 1 }).completa, false);
  // dados estranhos viram um objeto limpo
  assert.deepEqual(V.normalizarLicoes({ 1: 3, 2: 9, 3: 0, 13: 2, x: 1, 4: '2' }), { 1: 3, 2: 3, 4: 2 });
  assert.deepEqual(V.normalizarLicoes(null), {});
});

test('escola: o caminho do táxi segue a linha amarela da Ilha Azul até o ponto de espera', () => {
  // a rota fica toda sobre asfalto (pátio, táxi e ligação), e o ponto de espera antes da pista
  const R = X.ROTA_TAXI;
  for (let k = 0; k < R.length - 1; k++) {
    for (let t = 0; t <= 1; t += 0.05) {
      const x = R[k][0] + (R[k + 1][0] - R[k][0]) * t; const z = R[k][1] + (R[k + 1][1] - R[k][1]) * t;
      assert.equal(M.superficie(x, z), 'asfalto', `(${x}, ${z})`);
    }
  }
  assert.equal(M.naPista(M.ILHA_AZUL, X.ESPERA.x, X.ESPERA.z).naPista, false);
  const r = X.naRota(-200, 123);
  assert.ok(Math.abs(r.d - 3) < 1e-6 && Math.abs(r.s - (X.CURVAS_TAXI[1].fim + 172)) < 1e-6);
  // nada de canto vivo: de um pedaço da linha para o outro o rumo muda pouco
  for (let k = 1; k < R.length - 1; k++) {
    const a = Math.atan2(R[k][1] - R[k - 1][1], R[k][0] - R[k - 1][0]); const b = Math.atan2(R[k + 1][1] - R[k][1], R[k + 1][0] - R[k][0]);
    assert.ok(Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) < 0.15, `dobra em ${R[k]}`);
  }
});

test('escola: alcance de planeio e os aros do circuito ficam no ar, longe do chão', () => {
  assert.equal(X.alcanceDePlaneio(500), 4500);
  assert.equal(X.alcanceDePlaneio(-3), 0);
  for (const a of X.AROS) assert.ok(a.y - M.altura(a.x, a.z) > 70, `aro em (${a.x}, ${a.z}) alto o bastante`);
  const r = X.relativoAoAro(X.AROS[0], { x: 710, y: X.AROS[0].y + 5, z: 20 });
  assert.ok(Math.abs(r.ao - 10) < 1e-6 && Math.abs(r.lado - 20) < 1e-6 && Math.abs(r.alto - 5) < 1e-6);
});

// ---------- Lição 1: a cabine (toques) ----------
test('lição 1: toca em cada instrumento e faz o teste; errar tira estrela', () => {
  const fazer = (erros) => {
    const L = X.novaLicao(1);
    X.acompanharLicao(L, { av: X.preparoDaLicao(1).av, info: {}, eventos: [], dt: 0.1, cmd: {} });
    assert.equal(L.alvo, 'velocimetro'); assert.equal(L.destaque, true);
    // tocar no errado durante a apresentação não conta como erro
    X.tocarNaCabine(L, 'bussola');
    for (const c of X.CABINE) { assert.equal(L.alvo, c.id); X.tocarNaCabine(L, c.id); }
    assert.equal(L.fase, 'teste'); assert.equal(L.destaque, false);
    let e = erros;
    while (!L.fim) {
      if (e > 0) { X.tocarNaCabine(L, L.alvo === 'variometro' ? 'altimetro' : 'variometro'); e--; } else X.tocarNaCabine(L, L.alvo);
    }
    return L.fim;
  };
  assert.equal(fazer(0).estrelas, 3);
  assert.equal(fazer(2).estrelas, 2);
  const f = fazer(4);
  assert.equal(f.estrelas, 1); assert.equal(f.ok, true);
  assert.equal(f.criterios[2].ok, false); assert.match(f.criterios[2].detalhe, /4 erros/);
});

// ---------- Lição 2: táxi ----------
function planoTaxi({ kt = 12, pararEm = 47, curva: ktCurva = 7 } = {}) {
  return {
    inicio: 'taxi',
    fases: {
      taxi: (i, { av }) => {
        const r = X.naRota(av.p.x, av.p.z);
        // persegue um ponto uns 10 m à frente na linha
        let s = r.s + 10; let alvo = null; let acum = 0;
        const R = X.ROTA_TAXI;
        for (let k = 0; k < R.length - 1 && !alvo; k++) {
          const L = Math.hypot(R[k + 1][0] - R[k][0], R[k + 1][1] - R[k][1]);
          if (s <= acum + L || k === R.length - 2) { const t = Math.min(1, (s - acum) / L); alvo = [R[k][0] + (R[k + 1][0] - R[k][0]) * t, R[k][1] + (R[k + 1][1] - R[k][1]) * t]; }
          acum += L;
        }
        const rumo = M.rumoAte(av.p, { x: alvo[0], z: alvo[1] });
        const leme = limitar(difAng(rumo, i.rumo) * 0.06, -1, 1);
        const curva = Math.abs(difAng(rumo, i.rumo)) > 20;
        let alvoKt = curva ? ktCurva : kt;
        if (r.s > X.CURVAS_TAXI[2].fim) alvoKt = Math.min(alvoKt, Math.max(0, (av.p.z - pararEm) * 0.35));
        const v = i.velocidadeSolo;
        return { x: leme, pot: v < alvoKt - 1 ? 0.14 : 0, freio: v > alvoKt + 1.5 || (r.s > X.CURVAS_TAXI[2].fim && av.p.z < pararEm + 1) };
      },
    },
  };
}
test('lição 2: o piloto automático taxia pela linha e para no ponto de espera (3 estrelas)', () => {
  const { L, av } = pilotar(2, planoTaxi(), { limite: 360 });
  assert.ok(L.fim, 'terminou');
  assert.equal(L.fim.ok, true, JSON.stringify(L.fim));
  assert.equal(L.fim.estrelas, 3, JSON.stringify(L.fim.criterios));
  assert.ok(av.p.z > 39 && av.p.z < 58 && Math.abs(av.p.x + 430) < 6, `parou em ${av.p.x.toFixed(1)}, ${av.p.z.toFixed(1)}`);
  assert.ok(L.metas.every((m) => m.feito));
});
test('lição 2: dá para seguir a linha só com o botão do leme (tudo ou nada), em várias velocidades', () => {
  for (const kt of [7, 10, 14, 17]) {
    const base = planoTaxi({ kt, curva: kt });
    let dedo = 0; let espera = 0;
    const plano = { inicio: 'taxi', fases: { taxi: (i, ctx) => {
      const r = base.fases.taxi(i, ctx);
      // o dedo reage só quatro vezes por segundo e aperta o botão inteiro
      if (--espera <= 0) { espera = 30; dedo = Math.abs(r.x) > 0.25 ? Math.sign(r.x) : 0; }
      return { ...r, x: 0, leme: dedo };
    } } };
    const { L } = pilotar(2, plano, { limite: 420 });
    assert.equal(L.fim?.ok, true, `${kt} nós: ${JSON.stringify(L.fim)}`);
    assert.equal(L.fim.criterios[0].ok, true, `${kt} nós: ${JSON.stringify(L.fim.criterios)}`);
  }
});
test('lição 2: correr demais e passar das faixas custa estrelas', () => {
  // rápido nas retas (22 nós) mas devagar nas curvas: chega, porém perde as estrelas
  const { L } = pilotar(2, planoTaxi({ kt: 22, pararEm: 31 }), { limite: 360 });
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim));
  assert.ok(L.fim.estrelas < 3);
  assert.equal(L.fim.criterios[1].ok, false, 'devagar ✗');
  assert.equal(L.fim.criterios[2].ok, false, 'parou depois das faixas');
  // mesmo virando sem frear a 24 nós, a roda do nariz não deixa o Sabiá tombar (só sai da linha)
  const r = pilotar(2, planoTaxi({ kt: 24, curva: 24 }), { limite: 360 });
  assert.ok(r.L.fim && r.av.pane === null, JSON.stringify(r.L.fim));
});

// ---------- Lição 3: decolagem ----------
const planoDecolagem = (pitchSubida = 8) => ({
  inicio: 'rolagem',
  fases: {
    rolagem: (i) => (i.velocidade > 54 ? { proxima: 'rotacao' } : { pot: 1, bank: 0, y: 0, flaps: 1 }),
    rotacao: (i) => (!i.noChao && i.alturaSolo > 20 ? { proxima: 'subida' } : { pot: 1, bank: 0, pitch: 9, flaps: 1 }),
    subida: (i) => ({ pot: 1, bank: 0, pitch: pitchSubida, flaps: i.altitude > 300 ? 0 : 1 }),
  },
});
test('lição 3: decola reto a ~55 nós e chega a 500 pés (3 estrelas)', () => {
  const { L } = pilotar(3, planoDecolagem(), { limite: 200 });
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim));
  assert.equal(L.fim.estrelas, 3, JSON.stringify(L.fim.criterios));
});
test('lição 3: puxar demais no Médio estola, e a lição falha', () => {
  const plano = planoDecolagem();
  plano.fases.subida = () => ({ pot: 1, bank: 0, y: 0.9, flaps: 1 });
  const { L } = pilotar(3, plano, { nivel: 'medio', limite: 200 });
  assert.equal(L.fim?.ok, false, JSON.stringify(L.fim));
  assert.match(L.fim.titulo, /stol/);
  assert.equal(L.fim.criterios.find((c) => /estolar/.test(c.texto)).ok, false);
});

// ---------- Lição 4: subir e nivelar ----------
test('lição 4: sobe até 3.000 pés e segura por 20 s', () => {
  const { L } = pilotar(4, {
    inicio: 'subir',
    fases: {
      subir: (i) => (i.altitude > 2850 ? { proxima: 'nivel' } : { pot: 1, bank: 0, pitch: limitar(8 + (i.velocidade - 72) * 0.5, 3, 12) }),
      nivel: (i) => ({ pot: limitar(0.62 + (78 - i.velocidade) * 0.03, 0.3, 1), bank: 0, ...segurarAlt(i, 3000, 78) }),
    },
  }, { limite: 300 });
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim));
  assert.ok(L.fim.estrelas >= 2, JSON.stringify(L.fim.criterios));
});

// ---------- Lição 5: curvas ----------
for (const nivel of ['facil', 'realista']) {
  test(`lição 5: meia-volta para a esquerda e para a direita (${nivel})`, () => {
    const { L } = pilotar(5, {
      inicio: 'esq',
      fases: {
        esq: (i, { L: l }) => (l.fase !== 'esquerda' ? { proxima: 'niv' } : { pot: 0.75, bank: -25, ...segurarAlt(i, 2500, 85) }),
        niv: (i, { L: l }) => (l.fase === 'direita' ? { proxima: 'dir' } : { pot: 0.7, bank: 0, ...segurarAlt(i, 2500, 85) }),
        dir: (i, { L: l }) => (l.fase !== 'direita' ? { proxima: 'niv2' } : { pot: 0.75, bank: 25, ...segurarAlt(i, 2500, 85) }),
        niv2: (i) => ({ pot: 0.7, bank: 0, ...segurarAlt(i, 2500, 85) }),
      },
    }, { nivel, limite: 300 });
    assert.equal(L.fim?.ok, true, JSON.stringify(L.fim));
    assert.ok(L.fim.estrelas >= 2, JSON.stringify(L.fim.criterios));
    assert.equal(L.fim.criterios[0].ok, true, 'inclinação 20–30°');
    assert.equal(L.fim.criterios[1].ok, true, 'altitude');
  });
}

// ---------- Lição 6: estol ----------
test('lição 6: no Fácil a proteção fica desligada, o alarme toca e o piloto recupera', () => {
  const { L, reg } = pilotar(6, {
    inicio: 'reduzir',
    fases: {
      reduzir: (i, { L: l }) => (l.fase === 'puxar' ? { proxima: 'puxar' } : { pot: 0, bank: 0, ...segurarAlt(i, 3000, 75) }),
      puxar: (i, { L: l }) => (l.fase === 'recuperar' ? { proxima: 'baixar' } : { pot: 0, bank: 0, pitch: 14 }),
      baixar: (i, { L: l }) => (l.fase === 'nivelar' ? { proxima: 'nivelar' } : { pot: 1, bank: 0, pitch: -6 }),
      nivelar: (i) => ({ pot: 1, bank: 0, pitch: limitar(-2 + (i.velocidade - 60) * 0.5, -6, 10) }),
    },
  }, { nivel: 'facil', limite: 240 });
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim) + reg.fases);
  assert.ok(L.fim.estrelas >= 2, JSON.stringify(L.fim.criterios));
  // e, de fato, com a proteção ligada (voo livre no Fácil) o alarme não tocaria
  const { av } = V.aviaoEmVoo({ x: -4000, z: 3000, altitude: 914, velocidade: 70 / V.KT });
  let alarme = false;
  for (let k = 0; k < 120 * 20; k++) { V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), manche: { x: 0, y: 1 } }, 'facil'), {}); if (av.estol) alarme = true; }
  assert.equal(alarme, false);
});

// ---------- Lição 7: circuito ----------
test('lição 7: decola e passa pelos 6 aros do circuito, chegando alinhado na final', () => {
  let alvo = 0;
  const { L, reg } = pilotar(7, {
    inicio: 'rolagem',
    fases: {
      rolagem: (i) => (i.velocidade > 54 ? { proxima: 'rotacao' } : { pot: 1, bank: 0, y: 0, flaps: 1 }),
      rotacao: (i) => (!i.noChao && i.alturaSolo > 20 ? { proxima: 'aros' } : { pot: 1, bank: 0, pitch: 9, flaps: 1 }),
      aros: (i, { av, L: l }) => {
        alvo = l.m.k ?? 0;
        const a = X.AROS[Math.min(alvo, X.AROS.length - 1)];
        // mira um ponto antes do aro, na direção de passagem, para chegar alinhado
        const d = M.direcao(a.dir);
        const dist = Math.hypot(a.x - av.p.x, a.z - av.p.z);
        const recuo = limitar(dist * 0.5, 0, 450);
        const mira = { x: a.x - d.x * recuo, z: a.z - d.z * recuo };
        const rumo = M.rumoAte(av.p, mira);
        const altAlvo = a.y * V.PES;
        const subir = altAlvo - i.altitude;
        return { pot: subir > 100 ? 1 : limitar(0.6 + subir * 0.002, 0.35, 1), bank: curvaPara(i, rumo, 28), ...segurarAlt(i, altAlvo, 75), flaps: i.altitude > 300 ? 0 : 1 };
      },
    },
  }, { limite: 480 });
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim) + ' ' + reg.fases);
  assert.ok(L.fim.estrelas >= 2, JSON.stringify(L.fim.criterios));
  assert.ok(L.m.passou.filter(Boolean).length >= 5, JSON.stringify(L.m.passou));
});

// ---------- Lições 8, 10 e 11: pousos ----------
test('lição 8: pousa na 09 seguindo a rampa (pelo menos 2 estrelas)', () => {
  const { L } = pilotar(8, planoPouso(), { limite: 300 });
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim));
  assert.ok(L.fim.estrelas >= 2, JSON.stringify(L.fim.criterios));
  assert.ok(L.metas.find((m) => m.id === 'papi').feito, 'viu o PAPI 2/2');
});
test('lição 10: vento cruzado: caranguejo na final e leme no toque', () => {
  const { L } = pilotar(10, planoPouso({ decrab: true }), { limite: 300 });
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim));
  assert.equal(L.fim.criterios[3].ok, true, 'nariz alinhado no toque');
  assert.ok(L.metas.find((m) => m.id === 'caranguejo').feito, 'fez o caranguejo');
  assert.equal(L.fim.criterios.length, 4);
});
test('lição 11: o pouso noturno começa à noite e é o mesmo pouso', () => {
  assert.equal(X.preparoDaLicao(11).hora, 'noite');
  const { L } = pilotar(11, planoPouso(), { limite: 300 });
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim));
  assert.ok(L.fim.estrelas >= 2);
});

// ---------- Lição 9: arremeter ----------
const planoArremeter = () => {
  const base = planoPouso();
  let tFlaps = 0;
  return {
    inicio: 'final',
    fases: {
      final: (i, ctx) => (ctx.L.fase === 'arremeter' ? { proxima: 'arremeter' } : base.fases.final(i, ctx)),
      arremeter: (i, { L, t }) => {
        // recolhe um passo a cada 3 s, depois de começar a subir
        let flaps = L.m.flapsAnt ?? 3;
        if (i.vs > 300 && t - tFlaps > 3 && flaps > 0) { flaps--; tFlaps = t; }
        return { pot: 1, bank: limitar(difAng(90, i.rumo) * 1.2, -15, 15), pitch: limitar(7 + (i.velocidade - 65) * 0.4, 2, 12), flaps };
      },
    },
  };
};
test('lição 9: a torre manda arremeter; o piloto sobe e recolhe os flaps aos poucos', () => {
  const { L } = pilotar(9, planoArremeter(), { limite: 300 });
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim));
  assert.ok(L.fim.estrelas >= 2, JSON.stringify(L.fim.criterios));
});
test('lição 9: pousar na pista ocupada é falha', () => {
  const { L } = pilotar(9, planoPouso(), { limite: 300 });
  assert.equal(L.fim?.ok, false);
  assert.match(L.fim.titulo, /ocupada|caminhão/);
});

// ---------- Lição 12: pane no motor ----------
test('lição 12: o motor para, a hélice para e o Sabiá plana até a pista', () => {
  let parouEm = null;
  const plano = {
    inicio: 'voar',
    fases: {
      voar: (i, { av, L: l }) => (av.motorParado ? { proxima: 'planar' } : { pot: 0.7, bank: 0, ...segurarAlt(i, 2500, 85) }),
      planar: (i, { av, t }) => {
        parouEm ??= t;
        // gasta a altura sobrando em círculos a leste da pista, depois entra na final da 27
        const dist = Math.hypot(av.p.x - 250, av.p.z);
        const sobra = (av.p.y - 10) - dist / 8;
        if (sobra < 40 && av.p.x > 900 && Math.abs(av.p.z) < 700) return { proxima: 'final' };
        const c = { x: 1900, z: 0 };
        const ang = Math.atan2(av.p.z - c.z, av.p.x - c.x) + 0.9; // um pouco à frente no círculo (sentido horário visto de cima)
        const alvo = { x: c.x + Math.cos(ang) * 600, z: c.z + Math.sin(ang) * 600 };
        return { pot: 0, bank: curvaPara(i, M.rumoAte(av.p, alvo), 28), pitch: limitar(-2 + (i.velocidade - 65) * 0.5, -10, 8), flaps: 0 };
      },
      final: (i, { av }) => {
        if (i.alturaSolo < 15) return { proxima: 'arredondar' };
        const rumo = 270 + limitar(av.p.z * 0.2, -30, 30);
        const dist = Math.hypot(av.p.x - 250, av.p.z);
        const sobra = (av.p.y - 10) - dist / 8;
        return { pot: 0, bank: curvaPara(i, rumo, 25), pitch: limitar(-2 + (i.velocidade - 65) * 0.5, -10, 8), flaps: sobra > 20 && i.alturaSolo < 300 ? 3 : sobra > 0 ? 1 : 0 };
      },
      arredondar: (i) => (i.noChao ? { proxima: 'corrida' } : { pot: 0, bank: limitar(difAng(270, i.rumo), -5, 5), pitch: limitar(2 + (15 - i.alturaSolo) * 0.3, 1, 7), flaps: 2 }),
      corrida: (i) => ({ pot: 0, freio: i.velocidadeSolo < 45, bank: 0, y: 0, flaps: 2 }),
    },
  };
  let rpmMin = Infinity;
  const { L, av, saidas } = pilotar(12, plano, { limite: 420, antes: (a) => { if (a.motorParado) rpmMin = Math.min(rpmMin, a.rpm); } });
  assert.ok(saidas.some((x) => x.pane === 'motor'), 'avisou a pane');
  assert.ok(parouEm >= 5 && parouEm < 6);
  assert.ok(rpmMin < 5, `a hélice parou (${rpmMin.toFixed(0)} rpm)`);
  assert.equal(L.fim?.ok, true, JSON.stringify(L.fim));
  assert.ok(L.fim.estrelas >= 2, JSON.stringify(L.fim.criterios));
  assert.equal(L.m.nota.naPista, true);
  assert.equal(av.motorParado, true);
});

test('pane no motor: sem motor a 65 nós o Sabiá plana uns 9 metros para cada metro que desce', () => {
  const { av } = V.aviaoEmVoo({ x: -20000, altitude: 900, velocidade: 65 / V.KT });
  av.motorParado = true;
  let p0 = null;
  let arf = 0;
  for (let k = 0; k < 120 * 70; k++) {
    const i = V.leitura(av);
    if (k === 120 * 20) p0 = { ...av.p };
    const y = limitar(0.07 * (limitar(-2 + (i.velocidade - 65) * 0.5, -10, 8) - i.arfagem) - 0.025 * (i.arfagem - arf) * 120, -0.8, 0.9);
    arf = i.arfagem;
    V.passo(av, V.aplicarAjuda(av, { ...V.comandoNeutro(), manche: { x: 0, y } }, 'facil'), {});
  }
  const razao = Math.hypot(av.p.x - p0.x, av.p.z - p0.z) / (p0.y - av.p.y);
  assert.ok(razao > 7.5 && razao < 11.5, `planeio ${razao.toFixed(1)}`);
  assert.ok(Math.abs(razao - X.PLANEIO) < 2.5);
});

// ---------- Dados guardados ----------
test('dados.js: as estrelas das lições ficam em prefs.voo, migram e se juntam na cópia de segurança', async () => {
  const m = new Map();
  globalThis.localStorage = {
    get length() { return m.size; }, key: (k) => [...m.keys()][k] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
  };
  // dados antigos (entrega 2): sem lições
  m.set('mesa-de-jogos', JSON.stringify({ voo: { inicio: 'ar', hora: 'por' } }));
  const d = await import('../jogos/src/dados.js?escola=1');
  assert.deepEqual(d.prefs.voo.licoes, {}, 'migrou: ganhou as lições vazias');
  assert.equal(d.prefs.voo.inicio, 'ar', 'e não perdeu as opções');
  d.prefs.voo = { ...d.prefs.voo, licoes: { 1: 3, 2: 1 } };
  const copia = d.montarCopia([]);
  assert.deepEqual(copia.voo.licoes, { 1: 3, 2: 1 });
  // no aparelho, outras estrelas: junta pegando o melhor de cada lição
  d.prefs.voo = { inicio: 'pista', licoes: { 2: 3, 3: 2 } };
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.deepEqual(d.prefs.voo.licoes, { 1: 3, 2: 3, 3: 2 });
  assert.equal(d.prefs.voo.inicio, 'pista', 'as opções do aparelho ficam');
  // aparelho sem nada: fica com a cópia
  d.prefs.voo = null;
  d.restaurarCopia(JSON.stringify(copia), []);
  assert.deepEqual(d.prefs.voo.licoes, { 1: 3, 2: 1 });
  assert.equal(d.prefs.voo.hora, 'por');
});
