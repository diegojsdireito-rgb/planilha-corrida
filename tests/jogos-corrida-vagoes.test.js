// Corrida dos Cachinhos: veículos compridos com rampa (subir, correr em cima, pular de um para o
// outro, cair no fim), veículos vindo de frente, trilhas de moedas, túneis, multiplicador de pontos,
// continuar depois da batida (moedas que dobram de preço ou chave) e a época de Natal.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as corrida from '../jogos/src/corrida.js';
import * as vagoes from '../jogos/src/corrida-vagoes.js';
import * as loja from '../jogos/src/loja.js';
import { robo, semente } from './robo-corrida.js';

const DT = 1 / 60;
const { ALTURA_VAGAO: H, RAMPA, criarVagao } = vagoes;
// pista vazia, sem linhas novas nem perseguidor por perto
function pista(nivel = 'medio', cfg = {}) {
  const s = corrida.nova(nivel, { cenario: 'cidade', ...cfg });
  s.ultimaLinha = 1e9;
  s.proximoTrecho = 1e9;
  return s;
}
const andar = (s, seg, cada = () => {}) => { for (let k = 0; k < Math.round(seg / DT) && s.vivo; k++) { cada(s, k); corrida.avancar(s, DT); } return s; };

test('vagões: sobe pela rampa, corre em cima e cai no chão depois do fim', () => {
  const s = pista();
  const v = criarVagao(1, 4, 2, true);
  s.objetos = [v];
  let maior = 0; let pousos = 0;
  andar(s, 0.45);
  assert.ok(s.y > 0.2 && s.y < H, 'subindo a rampa');
  andar(s, (v.comp + 4) / s.vel, (x) => { maior = Math.max(maior, x.chao); if (x.eventos.includes('pouso')) pousos++; });
  assert.equal(s.vivo, true);
  assert.equal(maior, H, 'correu lá em cima');
  assert.ok(s.contagem.metrosEmCima > 8, `metros em cima: ${s.contagem.metrosEmCima}`);
  andar(s, 1);
  assert.equal(s.y, 0, 'caiu de volta no chão');
  assert.equal(s.chao, 0);
  assert.ok(pousos >= 1);
});

test('vagões: bater de frente num veículo sem rampa, ou de lado no corpo dele, derruba', () => {
  const frente = pista();
  frente.objetos = [criarVagao(1, 3, 2, false)];
  andar(frente, 1);
  assert.equal(frente.vivo, false);
  // ao lado: trocar para a faixa onde o corpo do veículo está passando
  const lado = pista();
  lado.objetos = [criarVagao(0, -3, 2, false)];
  corrida.comando(lado, 'esquerda');
  andar(lado, 0.5);
  assert.equal(lado.vivo, false);
  // um pulo atrasado não chega lá em cima: bate também
  const pulo = pista();
  pulo.objetos = [criarVagao(1, 1, 2, false)];
  corrida.comando(pulo, 'pular');
  andar(pulo, 1);
  assert.equal(pulo.vivo, false);
  // (com um pulo bem na hora, lá no alto, ela alcança o teto mesmo sem rampa)
  const certo = pista();
  certo.objetos = [criarVagao(1, 4, 2, false)];
  corrida.comando(certo, 'pular');
  andar(certo, 1);
  assert.equal(certo.vivo, true);
  assert.equal(certo.chao, H);
});

test('vagões: lá de cima passa para o veículo vizinho, ou cai se do lado não tem nada', () => {
  const s = pista();
  s.objetos = [criarVagao(1, 1, 3, true), criarVagao(0, 8, 2, false)];
  andar(s, (RAMPA + 9) / s.vel);
  assert.equal(s.chao, H);
  corrida.comando(s, 'esquerda');
  andar(s, 0.4);
  assert.equal(s.vivo, true);
  assert.equal(s.faixa, 0);
  assert.equal(s.chao, H, 'no teto do vizinho');
  // agora para a direita de novo (o primeiro ainda está lá) e então para fora
  const t = pista();
  t.objetos = [criarVagao(1, 1, 2, true)];
  andar(t, (RAMPA + 4) / t.vel);
  corrida.comando(t, 'direita');
  andar(t, 0.8);
  assert.equal(t.vivo, true);
  assert.equal(t.y, 0, 'caiu no chão da faixa sem veículo');
});

test('vagões: pular entre dois veículos em fila na mesma faixa', () => {
  const s = pista();
  const a = criarVagao(1, 1, 1, true);
  const b = criarVagao(1, 1 + a.comp + 3, 2, false); // um vão de 3 m entre eles
  s.objetos = [a, b];
  andar(s, (a.comp - 0.5) / s.vel);
  assert.equal(s.chao, H);
  corrida.comando(s, 'pular');
  andar(s, 1.2);
  assert.equal(s.vivo, true);
  assert.equal(s.chao, H, 'pousou no teto do segundo');
});

test('vagões: pulando, ela pousa na rampa e continua subindo', () => {
  const s = pista();
  s.objetos = [criarVagao(1, 5, 2, true)];
  corrida.comando(s, 'pular');
  andar(s, 1.5);
  assert.equal(s.vivo, true);
  assert.equal(s.chao, H);
});

test('vagões: o que vem de frente anda contra ela e só se passa desviando', () => {
  const s = pista();
  const v = criarVagao(1, 40, 2, false, 8);
  s.objetos = [v];
  const z0 = v.z;
  andar(s, 0.5);
  assert.ok(z0 - v.z > s.vel * 0.5 + 3, 'chega mais rápido que a corrida');
  andar(s, 2);
  assert.equal(s.vivo, false);
  const d = pista();
  d.objetos = [criarVagao(1, 40, 2, false, 8)];
  corrida.comando(d, 'direita');
  andar(d, 3);
  assert.equal(d.vivo, true);
});

test('vagões: todos os trechos sorteados têm passagem e moedas mostrando o caminho', () => {
  const r = semente(5);
  let comContramao = 0; let arcos = 0;
  for (let k = 0; k < 1500; k++) {
    const contramao = k % 3 === 0;
    const { objetos, comp } = vagoes.gerarTrecho(70, r, { contramao, vz: 6 });
    assert.ok(vagoes.trechoJusto(objetos), `trecho ${k} sem passagem`);
    assert.ok(comp > 0);
    const vs = objetos.filter((o) => o.tipo === 'vagao');
    assert.ok(vs.length >= 1);
    // o que vem de frente nunca tem rampa
    for (const v of vs) if (v.vz) { assert.equal(v.rampa, 0); comContramao++; }
    const moedas = objetos.filter((o) => o.tipo === 'moeda');
    assert.ok(moedas.length >= 3, 'trilha de moedas');
    if (moedas.some((m) => m.h > 1 && m.h < H - 0.1)) arcos++;
  }
  assert.ok(comContramao > 300);
  assert.ok(arcos > 50, `arcos de moedas: ${arcos}`);
});

test('vagões: aparecem nos oito cenários depois dos 150 m, e o robô corre 3 km por cima deles sem bater', () => {
  let vindoTotal = 0;
  for (const c of corrida.CENARIOS_IDS) {
    for (const nivel of ['facil', 'medio', 'dificil']) {
      const s = corrida.nova(nivel, { cenario: c });
      const r = semente(c.length * 31 + nivel.length);
      let primeiro = null; let emCima = 0; let vindo = 0;
      const vistos = new Set();
      while (s.vivo && s.dist < 3000) {
        robo(s);
        corrida.avancar(s, DT, r);
        if (s.chao >= H - 0.01) emCima += DT;
        for (const o of s.objetos) if (o.tipo === 'vagao' && !vistos.has(o)) {
          vistos.add(o); primeiro ??= s.dist;
          assert.ok(o.z > corrida.LONGE - 1, 'veículo surgiu perto demais');
          if (o.vz) { vindo++; assert.ok(s.dist >= 300); }
        }
      }
      assert.equal(s.vivo, true, `${c}/${nivel}: robô bateu aos ${Math.round(s.dist)} m`);
      assert.ok(primeiro >= vagoes.INICIO_VAGOES - corrida.LONGE, `${c}: veículo cedo demais (${primeiro})`);
      assert.ok(vistos.size > 15, `${c}/${nivel}: só ${vistos.size} veículos`);
      assert.ok(emCima > 2, `${c}/${nivel}: só ${emCima.toFixed(1)} s em cima`);
      vindoTotal += vindo;
    }
  }
  assert.ok(vindoTotal > 10, `só ${vindoTotal} veículos vindo de frente`);
});

test('vagões: patinete, skate e cambalhota continuam funcionando em cima deles', () => {
  const s = pista('medio', { cargas: 1 });
  s.objetos = [criarVagao(1, 1, 4, true)];
  andar(s, (RAMPA + 3) / s.vel);
  assert.equal(s.chao, H);
  corrida.comando(s, 'skate');
  corrida.comando(s, 'deslizar');
  andar(s, 0.3);
  assert.equal(s.vivo, true);
  corrida.comando(s, 'pular');
  andar(s, 0.2);
  assert.ok(s.y > H + 0.3, 'pula de lá de cima');
  andar(s, 0.8);
  assert.equal(s.vivo, true);
});

test('túneis: aparecem a cada 500 m, com 80 m, e a luz diminui só lá dentro', () => {
  const { TUNEL, tunelPerto, dentroDoTunel } = corrida;
  assert.equal(tunelPerto(0), null);
  assert.equal(dentroDoTunel(100), 0);
  const t = tunelPerto(TUNEL.ini - 30);
  assert.ok(t && t.z === 30 && t.comp === TUNEL.comp);
  assert.ok(dentroDoTunel(TUNEL.ini + 40) > 0.9);
  assert.ok(dentroDoTunel(TUNEL.ini + TUNEL.periodo + 40) > 0.9);
  assert.equal(dentroDoTunel(TUNEL.ini + TUNEL.comp + 30), 0);
});

test('multiplicador: os pontos da corrida são multiplicados e ele sobe com as missões', () => {
  const a = corrida.nova('medio');
  const b = corrida.nova('medio', { multiplicador: 3 });
  for (const s of [a, b]) { s.dist = 500; s.moedas = 10; }
  assert.equal(corrida.pontos(b), corrida.pontos(a) * 3);
  assert.equal(corrida.nova('medio', { multiplicador: 0 }).multiplicador, 1);
  assert.equal(loja.multiplicador({ feitas: 0 }), 1);
  assert.equal(loja.multiplicador({ feitas: 2 }), 1);
  assert.equal(loja.multiplicador({ feitas: 3 }), 2);
  assert.equal(loja.multiplicador({ feitas: 7 }), 3);
  assert.equal(loja.multiplicador({ feitas: 999 }), loja.MULTIPLICADOR_MAXIMO);
  assert.equal(loja.faltamParaSubir({ feitas: 4 }), 2);
  // missão cumprida que faz o multiplicador subir dá uma chave de presente
  const c = { ...loja.carteiraNova(), feitas: 2, chaves: 0, missoes: [{ tipo: 'metros', alvo: 100, texto: 'Corra 100 m', premio: 50 }] };
  const r = loja.fecharCorrida(c, { moedas: 3, metros: 150 }, () => 0.5);
  assert.deepEqual(r.multiplicador, { antes: 1, depois: 2 });
  assert.equal(r.carteira.chaves, 1);
  assert.equal(r.chavesGanhas, 1);
});

test('continuar: preço dobra a cada vez, limpa os obstáculos de perto e dá uns segundos de proteção', () => {
  assert.deepEqual([0, 1, 2, 3].map(corrida.precoContinuar), [100, 200, 400, 800]);
  const s = pista();
  s.objetos = [criarVagao(1, 3, 2, false), { tipo: 'cerca', faixa: 0, z: 20, comp: 0.4 }, { tipo: 'moeda', faixa: 2, z: 10, h: 0.5 }, { tipo: 'cerca', faixa: 1, z: 60, comp: 0.4, longe: true }];
  andar(s, 1);
  assert.equal(s.vivo, false);
  corrida.continuar(s);
  assert.equal(s.vivo, true);
  assert.equal(s.continuacoes, 1);
  assert.equal(s.invencivel, corrida.INVENCIVEL_CONTINUAR);
  assert.ok(!s.objetos.some((o) => corrida.ehObstaculo(o) && o.z < 40), 'obstáculos de perto somem');
  assert.ok(s.objetos.some((o) => o.tipo === 'moeda'), 'as moedas ficam');
  assert.ok(s.objetos.some((o) => o.longe), 'o que está longe fica');
  assert.equal(corrida.precoContinuar(s.continuacoes), 200);
  andar(s, 1);
  assert.equal(s.vivo, true);
});

test('continuar: paga com as moedas da carteira e, se faltar, com as da corrida; ou com uma chave', () => {
  const c = { ...loja.carteiraNova(), moedas: 150, chaves: 1 };
  const p = loja.pagarContinuacao(c, 200, 80);
  assert.equal(p.carteira.moedas, 0);
  assert.equal(p.daCorrida, 50);
  assert.ok(loja.pagarContinuacao(c, 400, 80).erro);
  const k = loja.usarChave(c);
  assert.equal(k.carteira.chaves, 0);
  assert.ok(loja.usarChave(k.carteira).erro);
  // as moedas gastas da corrida não entram na carteira no fim
  const s = corrida.nova('medio');
  s.moedas = 80; s.moedasGastas = 50;
  assert.equal(corrida.resumo(s).moedasCarteira, 30);
  const f = loja.fecharCorrida({ ...loja.carteiraNova(), moedas: 0 }, corrida.resumo(s), () => 0.5);
  assert.equal(f.carteira.moedas, 30 + f.premio);
  // comprar chaves na loja
  assert.equal(loja.comprarChaves({ ...c, moedas: loja.PRECO_CHAVE }).carteira.chaves, 2);
  assert.ok(loja.comprarChaves({ ...c, moedas: loja.PRECO_CHAVE - 1 }).erro);
});

test('chaves: carteira antiga ganha uma, e a cópia de segurança junta pelo maior', () => {
  const antiga = loja.normalizar({ moedas: 10 });
  assert.equal(antiga.chaves, 1);
  assert.equal(loja.normalizar({ moedas: 10, chaves: 4 }).chaves, 4);
  assert.equal(loja.normalizar({ chaves: -2 }).chaves, 1);
  const m = loja.mesclarCarteiras({ ...loja.carteiraNova(), chaves: 3 }, { ...loja.carteiraNova(), chaves: 5 });
  assert.equal(m.chaves, 5);
});

test('Natal: de 1º de dezembro a 6 de janeiro', () => {
  const d = (s) => new Date(`${s}T12:00:00`);
  assert.equal(corrida.natalAtivo(d('2026-11-30')), false);
  assert.equal(corrida.natalAtivo(d('2026-12-01')), true);
  assert.equal(corrida.natalAtivo(d('2026-12-25')), true);
  assert.equal(corrida.natalAtivo(d('2027-01-06')), true);
  assert.equal(corrida.natalAtivo(d('2027-01-07')), false);
  assert.equal(corrida.natalAtivo(d('2027-07-15')), false);
});
