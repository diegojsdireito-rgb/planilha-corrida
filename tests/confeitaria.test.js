import { test } from 'node:test';
import assert from 'node:assert/strict';
import { numero, estoque, consumo, necessidade, produzir, entregar, reabrir, custoProduto, financeiro, aReceber, somaDias, agenda, concluirTarefa, producao, copiaTexto, lerCopia, ultimosMeses, etapasDe, minutosProduto, custoHora, custoPedido, itensDigitados, semReceita, insta, whats, juntarClientes, contatoDe, relatorio, perfilCliente, mesesComDados, LINHAS, financeiro as fin, partesMes, valorMes, POR_MES, limpar, aLimpar, tamanhos, saldoAte, precosMes, custoNoMes, evolucao, excluirCliente, estoqueProntos, fazerPronto, fazerPlano, venderPronto, usarPronto, cancelarVenda, desfazerPronto, acertarPronto, cortePronto } from '../confeitaria/src/motor.js';
import { escala, maiores, fatias } from '../confeitaria/src/graficos.js';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { PADRAO, popups, eventos, ics, linkGoogle } from '../confeitaria/src/avisos.js';
import { agendaDe, codigo, evento, diferenca } from '../confeitaria/src/google.js';
import { vencida, nomeArquivo } from '../confeitaria/src/copias.js';
import { intervalo } from '../confeitaria/src/impressao.js';
import { exemplo, vazio } from '../confeitaria/src/exemplo.js';

function base() {
  const db = vazio();
  db.insumos.push({ id: 'leite', nome: 'Leite', un: 'L', min: 0 }, { id: 'mor', nome: 'Morango', un: 'bdj', min: 0 });
  db.movs.push({ id: '1', data: '2026-01-01', insumo: 'leite', qtd: 2, preco: 4, tipo: 'compra' }, { id: '2', data: '2026-01-02', insumo: 'leite', qtd: 2, preco: 6, tipo: 'compra' }, { id: '3', data: '2026-01-02', insumo: 'mor', qtd: 1, preco: 10, tipo: 'compra' });
  db.produtos.push({ id: 'b', nome: 'Bolo', un: 'bolo', preco: 100, rende: 2, minutos: 120, receita: [{ insumo: 'leite', qtd: 1 }, { insumo: 'mor', qtd: 3 }] });
  const ped = (id, dia, qtd) => db.pedidos.push({ id, cliente: id, entrega: `${somaDias(dia, 1)}T10:00`, produzir: dia, itens: [{ produto: 'b', qtd, preco: 100 }], status: 'aberto', pagamentos: [] });
  ped('A', '2026-01-10', 1); ped('B', '2026-01-12', 2); ped('C', '2026-01-20', 6);
  return db;
}

test('numero: aceita vírgula, milhar e recusa texto', () => {
  assert.equal(numero('1.234,50'), 1234.5); assert.equal(numero('0,3'), 0.3); assert.equal(numero('2.5'), 2.5);
  assert.equal(numero(''), null); assert.equal(numero('abc'), null);
});
test('estoque: custo médio ponderado', () => assert.deepEqual(estoque(base()).leite, { qtd: 4, custo: 5 }));
test('consumo: proporcional ao rendimento da receita', () => assert.deepEqual(consumo(base(), [{ produto: 'b', qtd: 3 }]), { leite: 1.5, mor: 4.5 }));
test('necessidade: soma até a data, arredonda bandeja e diz quando falta', () => {
  const n = necessidade(base(), '2026-01-01', '2026-01-12').find((x) => x.id === 'mor');
  assert.equal(n.usar, 4.5); assert.equal(n.falta, 3.5); assert.equal(n.comprar, 4); assert.equal(n.faltaEm, '2026-01-10');
});
test('necessidade: pedido anterior ao período usa o estoque primeiro', () => {
  const n = necessidade(base(), '2026-01-15', '2026-01-31').find((x) => x.id === 'leite');
  assert.equal(n.antes, 1.5); assert.equal(n.usar, 3); assert.equal(n.falta, 0.5);
});
test('baixa: uma única vez, e reabrir devolve', () => {
  const db = base();
  produzir(db, 'B', '2026-01-12'); entregar(db, 'B', '2026-01-13');
  assert.equal(produzir(db, 'B', '2026-01-13'), false);
  assert.equal(estoque(db).leite.qtd, 3);
  reabrir(db, 'B'); assert.equal(estoque(db).leite.qtd, 4);
  entregar(db, 'A', '2026-01-11'); assert.equal(estoque(db).leite.qtd, 3.5);
});
test('custo e resultado do mês', () => {
  const db = base();
  db.config = { valorHora: 20, horasMes: 100, margem: 50 };
  db.custos.push({ id: 'g', nome: 'Gás', tipo: 'mensal', valor: 100, desde: '2026-01' });
  const c = custoProduto(db, db.produtos[0]);
  assert.equal(c.ingredientes, 17.5); assert.equal(c.tempo, 20); assert.equal(c.fixos, 1); assert.equal(c.sugerido, 77);
  entregar(db, 'B', '2026-01-13');
  db.movs.push({ id: 'z', data: '2026-01-25', insumo: 'leite', qtd: 1, preco: 90, tipo: 'compra' });
  const f = financeiro(db, '2026-01');
  assert.equal(f.vendas, 200); assert.equal(f.ingredientes, 35); assert.equal(f.sobra, 65); assert.equal(f.lucro, 25);
  assert.equal(financeiro(db, '2025-12').mensais, 0);
  assert.equal(aReceber(db).length, 3);
});
test('exemplo: estoque nunca negativo e há o que comprar', () => {
  const db = exemplo('2026-12-24');
  for (const [k, e] of Object.entries(estoque(db))) assert.ok(e.qtd >= 0, k);
  assert.ok(necessidade(db, '2026-12-24', '2026-12-31').some((x) => x.comprar > 0));
});
test('agenda: junta produção, entrega e tarefa, com o tempo de trabalho do dia', () => {
  const db = base();
  db.tarefas.push({ id: 't', titulo: 'Mercado', data: '2026-01-10', hora: '08:00' });
  const a = agenda(db, '2026-01-10', '2026-01-12');
  assert.deepEqual(a.map((d) => [d.data, d.produzir.length, d.entregar.length, d.tarefas.length, d.minutos]), [['2026-01-10', 1, 0, 1, 60], ['2026-01-11', 0, 1, 0, 0], ['2026-01-12', 1, 0, 0, 120]]);
});
test('tarefa repetida: marca a próxima depois de hoje e respeita o fim do mês', () => {
  const db = vazio();
  db.tarefas.push({ id: 's', data: '2026-01-01', repetir: 'semanal', cobrir: '2026-01-08' }, { id: 'm', data: '2026-01-31', repetir: 'mensal' }, { id: 'u', data: '2026-01-01', repetir: '' });
  const s = concluirTarefa(db, 's', '2026-01-10');
  assert.deepEqual([s.data, s.cobrir, s.feita], ['2026-01-15', '2026-01-22', false]);
  assert.equal(concluirTarefa(db, 's', '2026-01-10'), null);
  assert.equal(concluirTarefa(db, 'm', '2026-01-31').data, '2026-02-28');
  assert.equal(concluirTarefa(db, 'u', '2026-01-01'), null);
});
test('impressão: dia, semana de segunda a domingo, mês e datas trocadas', () => {
  assert.deepEqual(intervalo('dia', '2026-12-24'), ['2026-12-24', '2026-12-24']);
  assert.deepEqual(intervalo('semana', '2026-12-27'), ['2026-12-21', '2026-12-27']);
  assert.deepEqual(intervalo('mes', '2028-02-10'), ['2028-02-01', '2028-02-29']);
  assert.deepEqual(intervalo('livre', '2026-12-27', '2026-12-20'), ['2026-12-20', '2026-12-27']);
});
test('produção do período: soma pedidos e multiplica a receita', () => {
  const [x] = producao(base(), '2026-01-10', '2026-01-12');
  assert.equal(x.qtd, 3); assert.equal(x.receitas, 1.5);
});
test('cópia: volta igual e recusa arquivo estranho ou logotipo que não é imagem', () => {
  const db = exemplo('2026-12-24');
  db.marca.logo = 'data:image/png;base64,AAAA';
  assert.deepEqual(lerCopia(copiaTexto(db)), db);
  db.marca.logo = 'x" onerror="alert(1)';
  assert.equal(lerCopia(copiaTexto(db)).marca.logo, '');
  db.produtos[0].foto = 'data:image/svg+xml,<svg onload=1>';
  assert.equal(lerCopia(copiaTexto(db)).produtos[0].foto, '');
  db.pedidos[0].id = '"><img src=x>';
  assert.throws(() => lerCopia(copiaTexto(db)), /danificado/);
  assert.throws(() => lerCopia('{"app":"outro"}'), /não é uma cópia/);
  assert.throws(() => lerCopia('oi'), /ler este arquivo/);
});
test('sem internet: todo arquivo do app está na lista e existe', () => {
  const raiz = new URL('../confeitaria/', import.meta.url), sw = readFileSync(new URL('sw.js', raiz), 'utf8');
  const lista = [...sw.slice(sw.indexOf('ARQUIVOS'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const app = readFileSync(new URL('src/app.js', raiz), 'utf8');
  assert.equal(sw.match(/confeitaria-v([\d.]+)'/)[1], app.match(/const VERSAO = '([\d.]+)'/)[1], 'mesma versão nos dois arquivos');
  for (const a of lista) assert.ok(existsSync(new URL(a, raiz)), a);
  for (const a of readdirSync(new URL('src/', raiz))) assert.ok(lista.includes(`src/${a}`), a);
});
test('cópia automática: vence no horário marcado e compensa o que passou com o app fechado', () => {
  const h = ['20:00', '12:00'], em = (s) => new Date(s);
  assert.equal(vencida(h, '2026-12-24T12:01', em('2026-12-24T19:59')), false);
  assert.equal(vencida(h, '2026-12-24T12:01', em('2026-12-24T20:00')), true);
  assert.equal(vencida(h, '2026-12-23T20:00', em('2026-12-24T08:00')), false);
  assert.equal(vencida(h, '2026-12-23T12:00', em('2026-12-24T08:00')), true);
  assert.equal(vencida(h, '', em('2026-12-24T08:00')), true);
  assert.equal(vencida([], '', em('2026-12-24T08:00')), false);
  assert.equal(nomeArquivo('2026-12-24T20:05'), 'copia-confeitaria-2026-12-24-20h05.json');
});

const FMT = { Q: (v, u) => `${v} ${u}`, nomes: (p) => p.itens.map((i) => `${i.qtd} bolo`).join(' + ') };
test('avisos: véspera, antecedência e conferência do estoque, sem repetir fora da janela', () => {
  const db = base();
  db.tarefas.push({ id: 't', titulo: 'Mercado', data: '2026-01-10', hora: '08:00', tipo: 'outro', obs: '' });
  const ver = (a, b, c = PADRAO) => popups(db, c, new Date(a), new Date(b), FMT).map((x) => [x.hora.getHours(), x.titulo]);
  assert.deepEqual(ver('2026-01-09T12:00', '2026-01-10T07:30'), [[20, 'Amanhã: 1 produção, 1 tarefa'], [7, 'Mercado']]);
  assert.deepEqual(ver('2026-01-10T07:30', '2026-01-10T12:00'), [[8, 'Fazer 1 bolo']]);
  assert.deepEqual(ver('2026-01-11T07:59', '2026-01-11T08:00'), [[8, 'Entregar para A']]);
  assert.deepEqual(ver('2026-01-12T08:30', '2026-01-12T09:30'), [[9, 'Conferir o estoque']]);
  assert.deepEqual(ver('2026-01-09T06:00', '2026-01-09T09:00', { ...PADRAO, antesTarefa: 1440 }), [[8, 'Mercado']]);
  db.tarefas[0].feita = true;
  assert.deepEqual(ver('2026-01-10T06:00', '2026-01-10T07:30'), []);
});
test('agenda do celular: linhas curtas, texto protegido e alarme', () => {
  const c = { id: 'x', inicio: new Date('2099-01-10T08:00:00Z'), dura: 30, antes: 60, titulo: 'Bolo, açúcar; ção '.repeat(8), texto: 'a\nb\r\nEND:VCALENDAR' };
  const s = ics([c, { ...c, id: 'y', antes: null }], 'Doceria');
  for (const l of s.split('\r\n')) assert.ok(new TextEncoder().encode(l).length <= 75);
  assert.equal(s.match(/^END:VCALENDAR/gm).length, 1);
  assert.equal(s.match(/BEGIN:VALARM/g).length, 1);
  assert.match(s, /TRIGGER:-PT60M/); assert.match(s, /DTSTART:20990110T080000Z/);
  assert.match(linkGoogle(c), /dates=20990110T080000Z%2F20990110T083000Z/);
  const db = base(); db.pedidos[0].entrega = '2099-01-11T10:00'; db.pedidos[0].produzir = '2099-01-10';
  assert.deepEqual(eventos(db, { ...PADRAO, estoque: false }, '2099-01-09', 3, FMT).map((e) => e.id), ['amanha-2099-01-09', 'fazer-A', 'amanha-2099-01-10', 'entregar-A']);
});

test('google: duas agendas, código aceito e só mexe no que mudou', () => {
  assert.deepEqual(['fazer-1', 'entregar-1', 'tarefa-1', 'amanha-x', 'estoque-x'].map(agendaDe), ['pedidos', 'pedidos', 'tarefas', 'tarefas', 'tarefas']);
  assert.match(codigo('tarefa-mj3zç'), /^[a-v0-9]{5,1024}$/);
  const c = (id, titulo, dia = '10') => evento({ id, titulo, texto: '', inicio: new Date(`2099-01-${dia}T10:00Z`), dura: 30, antes: 60 });
  const velho = { ...c('d', 'D'), start: { dateTime: '2020-01-01T10:00:00Z' } };
  const d = diferenca([c('a', 'A'), c('b', 'B2'), c('n', 'N')], [c('a', 'A'), c('b', 'B'), c('z', 'Z'), velho], new Date('2026-01-01'));
  assert.deepEqual([d.criar, d.trocar, d.apagar].map((l) => l.map((e) => e.summary)), [['N'], ['B2'], ['Z']]);
  assert.deepEqual(c('a', 'A').reminders.overrides, [{ method: 'popup', minutes: 60 }]);
});

test('painel: últimos meses batem com o financeiro e começam na primeira venda', () => {
  const db = exemplo('2026-12-24'), l = ultimosMeses(db, '2026-12');
  assert.deepEqual(l.map((x) => x.mes), ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12']);
  assert.equal(l.at(-1).vendas, financeiro(db, '2026-12').vendas);
  assert.deepEqual(ultimosMeses(vazio(), '2026-01').map((x) => x.mes), ['2026-01']);
});

test('etapas: custo separado fecha com o total, embalagem entra e produto antigo continua valendo', () => {
  const db = exemplo('2026-12-24'), p = db.produtos.find((x) => x.id === 'bolo'), c = custoProduto(db, p);
  assert.deepEqual(etapasDe(p).map((e) => e.nome), ['Massa', 'Recheio', 'Cobertura', 'Montagem e decoração', 'Embalagem e entrega']);
  assert.ok(Math.abs(c.etapas.reduce((s, e) => s + e.valor, 0) - c.ingredientes) < 1e-9);
  assert.equal(c.embalagem, 4.5);
  assert.equal(consumo(db, [{ produto: 'bolo', qtd: 2 }]).morango, 4); // recheio e cobertura somados
  const v = base(), [e] = etapasDe(v.produtos[0]);
  assert.deepEqual([e.nome, e.minutos, e.linhas.length], ['', 120, 2]);
  assert.equal(lerCopia(copiaTexto(db)).produtos[0].etapas[1].preparo, p.etapas[1].preparo);
});

test('lote: a leva conta uma vez, a montagem conta por bolo, e pedidos do mesmo dia dividem', () => {
  const p = { id: 'x', nome: 'X', un: 'bolo', preco: 100, rende: 1, receita: [], etapas: [{ nome: 'Massa', minutos: 60, lote: 4 }, { nome: 'Montagem', minutos: 30 }] };
  assert.deepEqual([1, 4, 5].map((q) => minutosProduto(p, q)), [90, 180, 270]);
  const db = { ...vazio(), produtos: [p] }, ped = (id, qtd) => ({ id, cliente: id, entrega: '2026-01-11T10:00', produzir: '2026-01-10', itens: [{ produto: 'x', qtd, preco: 100 }], status: 'aberto', pagamentos: [] });
  db.pedidos.push(ped('a', 1), ped('b', 3));
  assert.equal(agenda(db, '2026-01-10', '2026-01-10')[0].minutos, 180);
  produzir(db, 'a', '2026-01-10'); produzir(db, 'b', '2026-01-10');
  const [a, b] = db.pedidos.map((x) => x.itens[0]);
  assert.equal(a.custo.tempo, 15); // 180 min de R$ 20 a hora, divididos por 4 bolos
  assert.equal(a.custo.tempo * a.qtd + b.custo.tempo * b.qtd, 60);
});

test('forno: custo por hora ligado, dividido pela leva, sem contar o gás do mês duas vezes', () => {
  const p = { id: 'x', nome: 'X', un: 'bolo', preco: 100, rende: 1, receita: [], etapas: [{ nome: 'Massa', minutos: 0, lote: 4, equip: 'gas', forno: 60 }, { nome: 'Assar', minutos: 0, equip: 'eletrico', forno: 30 }] };
  const db = { ...vazio(), produtos: [p], forno: { botijao: 130, quilos: 13, gasForno: 0.3, gasFogao: 0.15, potencia: 2000, tarifa: 1 }, custos: [{ id: 'g', nome: 'Gás', tipo: 'mensal', valor: 160, desde: '2020-01' }] };
  assert.deepEqual(custoHora(db), { gas: 3, fogao: 1.5, eletrico: 2 });
  assert.equal(custoProduto(db, p, 1).forno, 4); assert.equal(custoProduto(db, p, 4).forno, 1.75);
  p.etapas[0].minutos = 60;
  assert.equal(custoProduto(db, p, 1).fixos, 2); db.custos[0].forno = true; assert.equal(custoProduto(db, p, 1).fixos, 0);
  assert.deepEqual(custoProduto({ ...db, forno: {} }, p, 1).semForno, ['gas', 'eletrico']);
});
test('embalagem do pedido: reserva, baixa uma vez, entra no custo e volta ao reabrir', () => {
  const db = exemplo('2026-12-24'), p = db.pedidos.find((x) => x.cliente === 'Aline');
  assert.equal(necessidade(db, '0', p.produzir).find((x) => x.id === 'cesta').usar, 1);
  produzir(db, p.id, p.produzir);
  assert.equal(estoque(db).cesta.qtd, 0);
  assert.ok(Math.abs(custoPedido(p) - custoPedido({ ...p, extras: [] }) - 14) < 1e-9);
  entregar(db, p.id, p.produzir); assert.equal(estoque(db).cesta.qtd, 0);
  reabrir(db, p.id); assert.equal(estoque(db).cesta.qtd, 1); assert.equal(p.extras[0].custo, undefined);
});

test('receita antes do estoque: ingrediente digitado vira item, e o pedido diz o que comprar', () => {
  const db = vazio(), l = (nome, qtd, med, etapa = 0) => ({ nome, qtd, med, etapa });
  const r = itensDigitados(db, [l('Farinha de trigo', 500, 'g'), l('Ovos', 4, 'un'), l(' farinha de trigo ', 0.1, 'kg', 1), l('ovo', 1, 'un', 1), l('', 3, 'g')]);
  assert.equal(r.erro, ''); assert.equal(db.insumos.length, 0);
  assert.deepEqual(r.db.insumos.map((i) => [i.nome, i.un, i.tipo]), [['Farinha de trigo', 'kg', 'ing'], ['Ovos', 'un', 'ing']]);
  assert.deepEqual(r.linhas.map((x) => x.qtd), [0.5, 4, 0.1, 1]);
  db.insumos = r.db.insumos;
  db.produtos.push({ id: 'b', nome: 'Bolo', un: 'bolo', preco: 0, rende: 1, minutos: 0, receita: r.linhas, etapas: [] }, { id: 's', nome: 'Bobó', un: 'litro', preco: 0, rende: 1, minutos: 0, receita: [] });
  const ped = (id, produzir) => db.pedidos.push({ id, cliente: '', entrega: `${produzir}T10:00`, produzir, status: 'aberto', itens: [{ produto: 'b', qtd: 2, preco: 0 }, { produto: 's', qtd: 1, preco: 0 }], pagamentos: [], obs: '' });
  ped('p1', '2027-01-05'); ped('p2', '2027-01-06');
  const [f] = db.insumos, comprar = () => necessidade(db, '0', '2027-01-06').find((x) => x.id === f.id).comprar;
  assert.equal(comprar(), 2.4); assert.deepEqual(semReceita(db, db.pedidos[0].itens).map((p) => p.id), ['s']);
  // Sem controlar o estoque, produzir não deixa dívida para o pedido seguinte.
  produzir(db, 'p1', '2027-01-05'); assert.equal(estoque(db)[f.id].qtd, 0); assert.equal(comprar(), 1.2);
  // Contar depois de produzir vale como ponto de partida; o que vem depois desconta.
  db.movs.push({ id: 'c', data: '2027-01-05', insumo: f.id, qtd: 2, tipo: 'contagem' }); assert.equal(estoque(db)[f.id].qtd, 2);
  produzir(db, 'p2', '2027-01-06'); assert.equal(estoque(db)[f.id].qtd, 0.8);
  // Compra registrada com data anterior à produção desconta normalmente.
  db.movs.push({ id: 'd', data: '2027-01-04', insumo: db.insumos[1].id, qtd: 30, preco: 1, tipo: 'compra' }); assert.equal(estoque(db)[db.insumos[1].id].qtd, 10);
});
test('receita: medida diferente é barrada quando o item já está em uso, e preço informado vale até a compra', () => {
  const db = vazio(); db.insumos.push({ id: 'm', nome: 'Manteiga', un: 'un', min: 0, tipo: 'ing', preco: 5 });
  const l = [{ nome: 'manteiga', qtd: 200, med: 'g' }];
  assert.equal(itensDigitados(db, l).db.insumos[0].un, 'kg'); assert.equal(estoque(db).m.custo, 5);
  db.movs.push({ id: 'x', data: '2027-01-01', insumo: 'm', qtd: 1, preco: 8, tipo: 'compra' });
  assert.match(itensDigitados(db, l).erro, /Manteiga já está em unidade/); assert.equal(estoque(db).m.custo, 8);
  assert.match(itensDigitados(vazio(), [{ nome: 'Leite', qtd: 1, med: 'L' }, { nome: 'leite', qtd: 1, med: 'lata' }]).erro, /Leite/);
});

test('clientes: instagram e whatsapp viram endereço certo, e pedidos antigos ganham cadastro', () => {
  assert.deepEqual(['@Maria.Doces', 'https://www.instagram.com/maria_1/?hl=pt', ' ', 'maria silva', 'javascript:alert(1)'].map(insta), ['maria.doces', 'maria_1', '', null, null]);
  assert.deepEqual(['(75) 98888-7777', '075 98888-7777', '+55 75 98888-7777', '(75) 3622-1111', '', '+351 912 345 678'].map(whats), ['5575988887777', '5575988887777', '5575988887777', '', '', '351912345678']);
  const db = vazio(), ped = (id, cliente, fone = '') => db.pedidos.push({ id, cliente, fone, itens: [] });
  ped('1', 'Maria'); ped('2', 'maria ', '75 98888-7777'); ped('3', 'Maria', '75 97777-6666'); ped('4', ''); juntarClientes(db); juntarClientes(db);
  assert.equal(db.clientes.length, 2); assert.equal(db.pedidos[0].clienteId, db.pedidos[1].clienteId); assert.notEqual(db.pedidos[2].clienteId, db.pedidos[0].clienteId); assert.equal(db.pedidos[3].clienteId, undefined);
  db.clientes[0].insta = 'maria'; assert.equal(contatoDe(db, db.pedidos[0]), '75 98888-7777, @maria');
});

test('relatório: mês contra mês, com os mesmos números do financeiro, e aviso de custo incompleto', () => {
  const db = juntarClientes(exemplo('2026-12-24')), a = relatorio(db, '2026-12'), b = relatorio(db, '2026-09');
  assert.equal(a.vendas, fin(db, '2026-12').vendas); assert.equal(a.pagou, a.compras + a.contas); assert.ok(Math.abs(a.entrou - a.pagou - a.caixa) < 1e-6);
  assert.equal(b.pedidos, 1); assert.equal(b.produzidos, 1); assert.equal(b.novos, 1); assert.equal(a.incompletos, 0);
  assert.equal(a.entregues.length, a.pedidos); assert.ok(LINHAS.flatMap((x) => x[1]).every((l) => Number.isFinite(a[l[1]])));
  const m = mesesComDados(db, '2026-12-24'); assert.equal(m[0], '2026-12'); assert.ok(m.includes('2026-09')); assert.deepEqual(mesesComDados(vazio(), '2027-01-02'), ['2027-01']);
  db.produtos[0].receita = []; const p = db.pedidos.find((x) => x.status === 'aberto' && x.itens.some((i) => i.produto === db.produtos[0].id));
  entregar(db, p.id, '2026-12-24'); assert.equal(relatorio(db, '2026-12').incompletos, 1);
});
test('clientes: recorrente, esporádico e um pedido só', () => {
  const db = vazio(); db.clientes.push({ id: 'c', nome: 'Ana', fone: '', insta: '' });
  const ped = (d) => db.pedidos.push({ id: d, clienteId: 'c', status: 'entregue', entregueEm: d, entrega: `${d}T10:00`, itens: [{ produto: 'b', qtd: 1, preco: 50 }], pagamentos: [] }), f = () => perfilCliente(db, 'c', '2026-12-24');
  assert.equal(f().tipo, 'nenhum'); ped('2026-01-10'); assert.equal(f().tipo, 'um'); ped('2026-10-01'); ped('2026-11-01'); assert.equal(f().tipo, 'esporadico');
  ped('2026-12-01'); assert.equal(f().tipo, 'recorrente'); assert.equal(f().total, 200); assert.equal(f().ultimo, '2026-12-01'); assert.equal(f().cada, 108);
  assert.equal(perfilCliente(db, 'c', '2027-12-24').tipo, 'esporadico');
});

test('gráficos: as partes somam o total do mês, e faturamento menos custos dá o lucro', () => {
  const db = juntarClientes(exemplo('2026-12-24'));
  for (const m of ['2026-12', '2026-11']) {
    const soma = (k) => partesMes(db, m, k).reduce((s, x) => s + x.v, 0), v = (k) => valorMes(db, m, k), igual = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ${b}`);
    for (const k of ['vendas', 'custos', 'contas', 'compras']) igual(soma(k), v(k));
    igual(soma('clientes'), v('vendas')); igual(v('vendas') - v('custos'), v('lucro')); for (const k of Object.keys(POR_MES)) if (k !== 'resumo') assert.ok(Number.isFinite(v(k)));
  }
  const gas = partesMes(db, '2026-12', 'contas').find((x) => x.nome === 'Gás'); assert.equal(valorMes(db, '2026-11', 'contas', gas.id), 115); assert.equal(valorMes(db, '2020-01', 'contas', gas.id), 0);
});
test('gráficos: eixo redondo com zero, sobra em Outros e fatias que fecham a volta', () => {
  assert.deepEqual(escala([920, -101]).marcas, [-500, 0, 500, 1000]); assert.deepEqual(escala([0, 0]).marcas, [0, 1]); assert.equal(escala([1500]).ate, 1500);
  const p = Array.from({ length: 9 }, (_, i) => ({ id: `${i}`, nome: `n${i}`, v: 9 - i })), l = maiores(p); assert.equal(l.length, 6); assert.equal(l[5].v, 10); assert.equal(maiores(p.slice(0, 6)).length, 6);
  const f = fatias(l); assert.ok(Math.abs(f.at(-1).ate - 2 * Math.PI) < 1e-9); assert.equal(Math.round(f.reduce((s, x) => s + x.pct, 0)), 100);
});

test('limpeza: apaga o período sem mudar o estoque, o preço médio nem o que ainda está em aberto', () => {
  const db = juntarClientes(exemplo('2026-12-24')), antes = estoque(db), tam = tamanhos(db).total, tudo = { pedidos: true, estoque: true, tarefas: true, gastos: true };
  const abertos = db.pedidos.filter((p) => p.status !== 'entregue').length, falta = aLimpar(db, '0000-01-01', '2026-12-23', tudo).devendo, l = limpar(db, '0000-01-01', '2026-12-23', tudo);
  assert.ok(l.pedidos.length >= 6 && l.movs.length && tamanhos(db).total < tam); assert.equal(db.pedidos.length, abertos + falta);
  const depois = estoque(db); for (const k in antes) { assert.ok(Math.abs(antes[k].qtd - depois[k].qtd) < 1e-6, k); assert.ok(Math.abs((antes[k].custo ?? 0) - (depois[k].custo ?? 0)) < 1e-6, k); }
  assert.equal(saldoAte(db, 'farinha'), '2026-12-23'); assert.deepEqual(lerCopia(copiaTexto(db)), db);
  limpar(db, '0000-01-01', '2026-12-23', tudo); assert.ok(Math.abs(estoque(db).farinha.qtd - antes.farinha.qtd) < 1e-6);
});
test('limpeza: reabrir um pedido produzido antes do saldo devolve os ingredientes', () => {
  const db = vazio(); db.insumos.push({ id: 'f', nome: 'Farinha', un: 'kg', min: 0, tipo: 'ing' }); db.produtos.push({ id: 'b', nome: 'Bolo', un: 'bolo', preco: 50, rende: 1, minutos: 0, receita: [{ insumo: 'f', qtd: 1, etapa: 0 }], etapas: [{ nome: '', minutos: 0 }] });
  db.movs.push({ id: 'c', data: '2026-01-01', insumo: 'f', qtd: 10, preco: 4, tipo: 'compra' }); db.pedidos.push({ id: 'p', cliente: 'Ana', entrega: '2026-03-01T10:00', produzir: '2026-01-10', itens: [{ produto: 'b', qtd: 2, preco: 50 }], pagamentos: [], status: 'aberto' });
  produzir(db, 'p', '2026-01-10'); limpar(db, '2026-01-01', '2026-01-31', { pedidos: true, estoque: true }); assert.equal(estoque(db).f.qtd, 8); assert.equal(db.pedidos.length, 1);
  reabrir(db, 'p'); assert.equal(estoque(db).f.qtd, 10); assert.equal(estoque(db).f.custo, 4);
});
test('preços: média do mês, último preço quando não comprou e custo da receita acompanhando', () => {
  const db = vazio(); db.config.valorHora = 0; db.insumos.push({ id: 'f', nome: 'Farinha', un: 'kg', min: 0, tipo: 'ing' }); db.produtos.push({ id: 'b', nome: 'Bolo', un: 'bolo', preco: 50, rende: 1, minutos: 0, receita: [{ insumo: 'f', qtd: 2, etapa: 0 }], etapas: [{ nome: '', minutos: 0 }] });
  const c = (data, qtd, preco) => db.movs.push({ id: data + preco, data, insumo: 'f', qtd, preco, tipo: 'compra' }); c('2026-01-05', 1, 4); c('2026-01-20', 3, 8); c('2026-03-02', 1, 10.5);
  assert.equal(precosMes(db, '2026-01').f.v, 7); assert.deepEqual(precosMes(db, '2026-02').f, { v: 8, comprou: false, custo: 8 }); assert.equal(precosMes(db, '2025-12').f.v, null);
  assert.equal(custoNoMes(db, db.produtos[0], '2026-01'), 14); assert.equal(custoNoMes(db, db.produtos[0], '2025-12'), 8);
  const e = evolucao(db, ['2026-01', '2026-02', '2026-03']); assert.equal(e.itens[0].dif, 50); assert.deepEqual(e.produtos[0].custo, [14, 16, 21]); assert.deepEqual(e.produtos[0].vendido, [null, null, null]);
});

test('excluir cliente: some o cadastro, as contas ficam e ele não volta ao abrir o app', () => {
  const novo = () => juntarClientes(exemplo('2026-12-24')), db = novo(), c = db.clientes.find((x) => x.nome === 'Bia'), antes = relatorio(db, '2026-12'), est = estoque(db);
  const formas = partesMes(db, '2026-12', 'formas'); assert.ok(Math.abs(formas.reduce((s, x) => s + x.v, 0) - antes.entrou) < 0.01);
  excluirCliente(db, c.id, false); juntarClientes(db);
  assert.ok(!db.clientes.some((x) => x.nome === 'Bia')); assert.equal(db.pedidos.filter((p) => p.cliente === 'Bia').length, 2);
  const d = relatorio(db, '2026-12'); for (const k of ['vendas', 'lucro', 'entrou', 'clientes', 'novos']) assert.equal(d[k], antes[k], k);
  assert.deepEqual(lerCopia(copiaTexto(db)), db);
  const e = novo(); excluirCliente(e, e.clientes.find((x) => x.nome === 'Bia').id, true); assert.equal(e.pedidos.filter((p) => p.cliente === 'Bia').length, 0); assert.deepEqual(estoque(e), est);
  const g = novo(); excluirCliente(g, g.clientes.find((x) => x.nome === 'Lúcia').id, true); assert.equal(g.pedidos.filter((p) => p.cliente === 'Lúcia').length, 1); // ainda deve metade
});

const comPote = () => { const db = vazio(); db.insumos = [{ id: 'l', nome: 'Leite', un: 'L', min: 0 }]; db.movs = [{ id: 'c', data: '2026-03-01', insumo: 'l', qtd: 10, preco: 5, tipo: 'compra' }];
  db.produtos = [{ id: 'k', nome: 'Bolo de pote', un: 'pote', preco: 12, rende: 10, minutos: 60, receita: [{ insumo: 'l', qtd: 2 }] }]; db.config = { valorHora: 20, horasMes: 80, margem: 30 }; return db; };
test('pronta entrega: produzir gasta ingredientes, vender vira faturamento e nada conta duas vezes', () => {
  const db = comPote(); fazerPronto(db, { itens: [{ produto: 'k', qtd: 20 }], dia: '2026-03-02', vale: 3 });
  assert.equal(estoque(db).l.qtd, 6); let e = estoqueProntos(db).k; assert.equal(e.qtd, 20); assert.equal(e.lotes[0].vence, '2026-03-05'); assert.ok(Math.abs(e.custo.ingredientes - 1) < 1e-9);
  assert.equal(financeiro(db, '2026-03').ingredientes, 0);
  const id = venderPronto(db, { itens: [{ produto: 'k', qtd: 5, preco: 12 }], dia: '2026-03-03', hora: '10:00', forma: 'pix' }), f = financeiro(db, '2026-03');
  assert.deepEqual([f.vendas, f.ingredientes, f.entrou, f.balcao, f.vendasBalcao], [60, 5, 60, 1, 60]); assert.equal(estoque(db).l.qtd, 6); assert.equal(estoqueProntos(db).k.qtd, 15);
  const r = relatorio(db, '2026-03'); assert.deepEqual(r.producao, [{ produto: 'k', qtd: 20 }]); assert.equal(r.produzidos, 0);
  assert.equal(venderPronto(db, { itens: [{ produto: 'k', qtd: 16, preco: 12 }], dia: '2026-03-03', hora: '10:00', forma: 'pix' }), null);
  assert.deepEqual(agenda(db, '2026-03-01', '2026-03-09'), []);
  acertarPronto(db, 'k', 'perda', 2, '2026-03-04'); assert.equal(financeiro(db, '2026-03').perdas, 2); assert.equal(acertarPronto(db, 'k', 'perda', 99, '2026-03-04'), false);
  acertarPronto(db, 'k', 'contagem', 10, '2026-03-04'); assert.equal(estoqueProntos(db).k.qtd, 10);
  assert.equal(desfazerPronto(db, db.prontos[0].fornada), false); assert.deepEqual(lerCopia(copiaTexto(db)), db);
  cancelarVenda(db, id); assert.equal(estoqueProntos(db).k.qtd, 15); assert.equal(financeiro(db, '2026-03').vendas, 0);
});
test('pronta entrega: vence primeiro sai primeiro, e desfazer devolve os ingredientes', () => {
  const db = comPote(); fazerPronto(db, { itens: [{ produto: 'k', qtd: 4 }], dia: '2026-03-02', vale: 9 }); const f2 = fazerPronto(db, { itens: [{ produto: 'k', qtd: 4 }], dia: '2026-03-03', vale: 2 });
  venderPronto(db, { itens: [{ produto: 'k', qtd: 3, preco: 12 }], dia: '2026-03-03', hora: '10:00' });
  assert.deepEqual(estoqueProntos(db).k.lotes.map((x) => [x.qtd, x.vence]), [[1, '2026-03-05'], [4, '2026-03-11']]); assert.equal(aReceber(db).length, 1);
  assert.equal(desfazerPronto(db, f2), true); assert.equal(estoqueProntos(db).k.qtd, 1); assert.ok(Math.abs(estoque(db).l.qtd - 9.2) < 1e-9);
});
test('produção programada: entra na agenda e nas compras, e feita vira pronto uma vez só', () => {
  const db = comPote(); db.planos.push({ id: 'n', plano: true, status: 'aberto', cliente: '', produzir: '2026-03-10', horaProduzir: '', entrega: '2026-03-10T23:59', itens: [{ produto: 'k', qtd: 60 }], vale: 3, obs: '' });
  const n = necessidade(db, '0', '2026-03-10')[0]; assert.deepEqual([n.usar, n.comprar], [12, 2]); const a = agenda(db, '2026-03-10', '2026-03-10')[0]; assert.deepEqual([a.produzir.length, a.entregar.length, a.minutos], [1, 0, 360]);
  assert.equal(producao(db, '2026-03-10', '2026-03-10')[0].qtd, 60); fazerPlano(db, 'n', '2026-03-09'); assert.equal(fazerPlano(db, 'n', '2026-03-09'), false);
  assert.equal(db.planos.length, 0); assert.equal(estoqueProntos(db).k.qtd, 60); assert.equal(estoqueProntos(db).k.lotes[0].vence, '2026-03-12'); assert.deepEqual(necessidade(db, '0', '2026-03-10'), []);
});
test('encomenda atendida com o que está pronto não gasta ingrediente, e reabrir devolve', () => {
  const db = comPote(); fazerPronto(db, { itens: [{ produto: 'k', qtd: 10 }], dia: '2026-03-02' }); const l = estoque(db).l.qtd;
  db.pedidos.push({ id: 'p', cliente: 'Ana', fone: '', feitoEm: '2026-03-02', entrega: '2026-03-04T10:00', produzir: '2026-03-03', itens: [{ produto: 'k', qtd: 6, preco: 12 }], obs: '', status: 'aberto', pagamentos: [] });
  assert.equal(usarPronto(db, 'p', '2026-03-03'), true); assert.equal(estoque(db).l.qtd, l); assert.equal(estoqueProntos(db).k.qtd, 4); entregar(db, 'p', '2026-03-04'); assert.equal(financeiro(db, '2026-03').ingredientes, 6);
  reabrir(db, 'p'); assert.equal(estoqueProntos(db).k.qtd, 10); assert.equal(db.pedidos[0].pronto, undefined);
});
test('limpeza: os prontos continuam iguais, com a validade de cada sobra', () => {
  const db = comPote(); fazerPronto(db, { itens: [{ produto: 'k', qtd: 4 }], dia: '2026-03-02', vale: 9 }); fazerPronto(db, { itens: [{ produto: 'k', qtd: 4 }], dia: '2026-03-03', vale: 2 });
  venderPronto(db, { itens: [{ produto: 'k', qtd: 3, preco: 12 }], dia: '2026-03-03', hora: '10:00', forma: 'pix' }); const fiado = venderPronto(db, { itens: [{ produto: 'k', qtd: 2, preco: 12 }], dia: '2026-03-04', hora: '10:00' });
  const antes = estoqueProntos(db); limpar(db, '2026-01-01', '2026-03-05', { pedidos: true, estoque: true, tarefas: true, gastos: true });
  assert.deepEqual(estoqueProntos(db), antes); assert.equal(db.pedidos.length, 1); assert.equal(cortePronto(db, [{ produto: 'k', qtd: 1 }]), '2026-03-05'); cancelarVenda(db, fiado); assert.equal(estoqueProntos(db).k.qtd, 5);
});
