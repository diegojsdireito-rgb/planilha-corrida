// Dados inventados, montados em volta da data de hoje, para o app abrir em uso.
import { iso, somaDias, produzir, entregar, fazerPronto } from './motor.js';

export const vazio = () => ({ versao: 1, exemplo: false, insumos: [], produtos: [], clientes: [], pedidos: [], tarefas: [], movs: [], prontos: [], planos: [], custos: [], config: { valorHora: 20, horasMes: 80, margem: 30 }, forno: { botijao: null, quilos: 13, gasForno: 0.3, gasFogao: 0.15, potencia: null, tarifa: null }, marca: { nome: '', pessoa: '', contato: '', cor: 'rosa', logo: '', moldura: 'renda' } });

export function exemplo(hoje) {
  const db = { ...vazio(), exemplo: true };
  // id, nome, unidade, mínimo, comprado, preço
  const I = [
    ['farinha', 'Farinha de trigo', 'kg', 2, 9, 5.9], ['acucar', 'Açúcar', 'kg', 2, 7, 4.8], ['ovo', 'Ovos', 'un', 12, 60, 0.75],
    ['leite', 'Leite', 'L', 2, 7, 5.5], ['manteiga', 'Manteiga', 'kg', 0.5, 2.5, 46], ['condensado', 'Leite condensado', 'lata', 4, 22, 6.9],
    ['creme', 'Creme de leite', 'lata', 3, 12, 3.8], ['morango', 'Morango', 'bdj', 0, 7, 9.5], ['chocolate', 'Chocolate em pó', 'kg', 0.3, 1.6, 42],
    ['granulado', 'Granulado', 'kg', 0.2, 0.9, 32], ['quiabo', 'Quiabo', 'kg', 0, 3, 9], ['camarao', 'Camarão seco', 'kg', 0.2, 0.7, 78],
    ['dende', 'Azeite de dendê', 'L', 0.3, 0.9, 24], ['castanha', 'Castanha de caju', 'kg', 0, 0.5, 68], ['cebola', 'Cebola', 'kg', 1, 2, 5.2],
    ['caixa', 'Caixa para bolo', 'un', 5, 12, 4.5], ['forminha', 'Forminha para doce', 'un', 100, 1000, 0.08], ['bandeja', 'Bandeja para doces', 'un', 3, 15, 2.2], ['pote', 'Pote de 1 litro', 'un', 4, 16, 1.9], ['potinho', 'Pote de 250 ml', 'un', 4, 16, 0.9], ['cesta', 'Cesta de presente', 'un', 0, 1, 14],
  ];
  I.forEach(([id, nome, un, min, qtd, preco], n) => {
    db.insumos.push({ id, nome, un, min, tipo: ['caixa', 'forminha', 'bandeja', 'pote', 'cesta'].includes(id) ? 'emb' : 'ing' });
    db.movs.push({ id: `c${n}`, data: somaDias(hoje, -16), insumo: id, qtd, preco, tipo: 'compra' });
  });
  // Compras de meses anteriores, só para mostrar os preços mudando. O saldo zera o estoque delas.
  [[0.86, -4], [0.91, -3], [0.93, -2], [0.97, -1]].forEach(([k, n]) => { const [a, m] = hoje.split('-').map(Number), data = iso(new Date(a, m - 1 + n, 5)); for (const [id, , , , , preco] of I) if (['condensado', 'chocolate', 'manteiga', 'morango', 'ovo', 'creme'].includes(id)) db.movs.push({ id: `a${n}${id}`, data, insumo: id, qtd: id === 'ovo' ? 30 : id === 'chocolate' || id === 'manteiga' ? 1 : 6, preco: Math.round(preco * (id === 'chocolate' ? 2 * k - 1 : id === 'ovo' ? 2 - k : k) * 100) / 100, tipo: 'compra' }); });
  for (const id of ['condensado', 'chocolate', 'manteiga', 'morango', 'ovo', 'creme']) db.movs.push({ id: `z${id}`, data: somaDias(hoje, -17), insumo: id, qtd: 0, preco: null, tipo: 'saldo' });
  // id, nome, unidade, preço, rende, etapas: [nome, minutos, ingredientes, preparo, quantos por leva, equipamento, minutos ligado]
  const P = [
    ['bolo', 'Bolo de morango', 'bolo', 130, 1, [
      ['Massa', 30, { farinha: 0.5, acucar: 0.4, ovo: 5, leite: 0.3, manteiga: 0.15 }, 'Bater os ovos com o açúcar, juntar o resto e assar por 40 minutos.', 4, 'gas', 50],
      ['Recheio', 25, { condensado: 2, creme: 1, morango: 1 }, 'Cozinhar até desgrudar da panela. Pôr o morango só depois de frio.', 4, 'fogao', 20],
      ['Cobertura', 15, { creme: 1, morango: 1 }, '', 4], ['Montagem e decoração', 40, {}, 'Montar com o bolo já frio.'], ['Embalagem e entrega', 10, { caixa: 1 }, '']]],
    ['choco', 'Bolo de chocolate', 'bolo', 110, 1, [
      ['Massa', 25, { farinha: 0.45, acucar: 0.4, ovo: 4, leite: 0.3, manteiga: 0.12, chocolate: 0.15 }, '', 4, 'eletrico', 50],
      ['Recheio', 20, { condensado: 2, chocolate: 0.05 }, '', 4, 'fogao', 15], ['Cobertura', 15, { creme: 1, chocolate: 0.05 }, '', 4], ['Montagem e decoração', 25, {}, ''], ['Embalagem e entrega', 10, { caixa: 1 }, '']]],
    ['brig', 'Brigadeiro', 'cento', 120, 1, [
      ['Massa do doce', 50, { condensado: 4, chocolate: 0.12, manteiga: 0.06 }, '', 0, 'fogao', 40], ['Enrolar e confeitar', 50, { granulado: 0.3 }, ''],
      ['Embalagem e entrega', 10, { forminha: 100, bandeja: 1 }, '']]],
    ['caruru', 'Caruru', 'litro', 55, 4, [
      ['Cortar e preparar', 80, { quiabo: 2, camarao: 0.3, castanha: 0.25, cebola: 0.5 }, ''], ['Cozinhar', 90, { dende: 0.4 }, '', 0, 'fogao', 80],
      ['Embalagem e entrega', 10, { pote: 4 }, '']]],
    ['bpote', 'Bolo de pote', 'pote', 14, 10, [
      ['Massa', 25, { farinha: 0.4, acucar: 0.3, ovo: 4, leite: 0.25, chocolate: 0.1 }, '', 20, 'eletrico', 35],
      ['Recheio', 20, { condensado: 2, creme: 1 }, '', 20, 'fogao', 15], ['Montagem', 30, {}, ''], ['Embalagem e entrega', 10, { potinho: 10 }, '']]],
  ];
  for (const [id, nome, un, preco, rende, ets] of P) {
    db.produtos.push({ id, nome, un, preco, rende, minutos: ets.reduce((t, e) => t + e[1], 0), etapas: ets.map(([n, minutos, , preparo, lote = 0, equip = '', forno = 0]) => ({ nome: n, minutos, preparo, lote, equip, forno })), receita: ets.flatMap((e, etapa) => Object.entries(e[2]).map(([insumo, qtd]) => ({ insumo, qtd, etapa }))) });
  }
  const mes = somaDias(hoje, -125).slice(0, 7);
  db.custos.push(
    { id: 'k1', nome: 'Energia elétrica (parte da cozinha)', tipo: 'mensal', valor: 140, desde: mes },
    { id: 'k2', nome: 'Gás', tipo: 'mensal', valor: 115, forno: true, desde: mes },
    { id: 'k3', nome: 'Internet e telefone', tipo: 'mensal', valor: 45, desde: mes },
    { id: 'k4', nome: 'Conserto da batedeira', tipo: 'avulso', valor: 80, data: somaDias(hoje, -9) },
  );
  db.forno = { botijao: 115, quilos: 13, gasForno: 0.3, gasFogao: 0.15, potencia: 1750, tarifa: 0.95 };
  // cliente, dias até a entrega, hora, itens, pago, situação
  const D = [
    ['Marta', -12, '15:00', [['bolo', 1], ['brig', 1]], 1, 'entregue'], ['Seu Jorge', -8, '11:00', [['caruru', 4]], 1, 'entregue'],
    ['Bia', -5, '17:00', [['choco', 2]], 1, 'entregue'], ['Lúcia', -2, '10:00', [['choco', 1], ['brig', 1]], 0.5, 'entregue'],
    ['Renata', 0, '16:00', [['bolo', 1]], 0.5, 'produzido'],
    ['Carla', 1, '10:30', [['choco', 1], ['brig', 1]], 0.5, 'aberto'], ['Paulo', 3, '12:00', [['bolo', 3]], 0.5, 'aberto'],
    ['Dona Zefa', 3, '11:00', [['caruru', 4]], 0, 'aberto'], ['Escola Girassol', 6, '14:00', [['brig', 3]], 0.5, 'aberto'],
    ['Aline', 12, '18:00', [['bolo', 1], ['choco', 1]], 0, 'aberto'], ['Tiago', 23, '19:00', [['choco', 1], ['brig', 2]], 0.3, 'aberto'],
  ];
  D.forEach(([cliente, d, hora, its, pago, st], n) => {
    const id = `p${n}`, dia = somaDias(hoje, d), feito = somaDias(dia, -1);
    const itens = its.map(([produto, qtd]) => ({ produto, qtd, preco: db.produtos.find((p) => p.id === produto).preco }));
    const total = itens.reduce((s, i) => s + i.qtd * i.preco, 0);
    db.pedidos.push({ id, cliente, fone: '', feitoEm: somaDias(hoje, Math.min(-1, d - 6)), entrega: `${dia}T${hora}`, produzir: feito, itens, obs: n === 6 ? 'Um deles sem castanha por cima. Escrever “Parabéns, Clara”.' : '', status: 'aberto', ...(cliente === 'Aline' && { extras: [{ insumo: 'cesta', qtd: 1 }] }), pagamentos: pago ? [{ data: d < 0 ? dia : somaDias(hoje, -1), valor: total * pago, forma: ['pix', 'dinheiro', 'credito', 'pix'][n % 4] }] : [] });
    if (st !== 'aberto') produzir(db, id, feito);
    if (st === 'entregue') entregar(db, id, dia);
  });
  // Vendas dos meses anteriores, só para o painel ter história. Não mexem no estoque.
  const custo = (id) => ({ ...db.pedidos.flatMap((p) => p.itens).find((i) => i.produto === id && i.custo).custo });
  [['Marta', [['bolo', 3], ['brig', 2]]], ['Escola Girassol', [['brig', 4], ['choco', 3]]], ['Seu Jorge', [['caruru', 8], ['bolo', 2]]], ['Bia', [['choco', 5], ['bolo', 4]]]].forEach(([cliente, its], n) => {
    const [a, m] = hoje.split('-').map(Number), d = iso(new Date(a, m - 5 + n, 12));
    const itens = its.map(([produto, qtd]) => ({ produto, qtd, preco: db.produtos.find((p) => p.id === produto).preco, custo: custo(produto) }));
    db.pedidos.push({ id: `h${n}`, cliente, fone: '', feitoEm: d, entrega: `${d}T15:00`, produzir: d, produzidoEm: d, entregueEm: d, itens, obs: '', status: 'entregue', pagamentos: [{ data: d, valor: itens.reduce((s, i) => s + i.qtd * i.preco, 0), forma: ['pix', 'credito', 'dinheiro', 'pix'][n] }] });
  });
  // Pronta entrega: o que já estava feito e a próxima produção, marcada na agenda.
  fazerPronto(db, { itens: [{ produto: 'bpote', qtd: 12 }], dia: somaDias(hoje, -1), vale: 4, tirar: false });
  db.planos.push({ id: 'n1', plano: true, status: 'aberto', cliente: '', produzir: somaDias(hoje, 4), horaProduzir: '09:00', entrega: `${somaDias(hoje, 4)}T23:59`, itens: [{ produto: 'bpote', qtd: 20 }], vale: 5, obs: '' });
  const T = (id, titulo, tipo, d, hora, mais = {}) => db.tarefas.push({ id, titulo, tipo, data: somaDias(hoje, d), hora, obs: '', repetir: '', feita: false, ...mais });
  T('t1', 'Ir ao mercado', 'mercado', 1, '08:00', { cobrir: somaDias(hoje, 8), repetir: 'semanal' });
  T('t2', 'Lavar e secar as formas', 'producao', 0, '09:00');
  T('t3', 'Buscar morango na feira', 'mercado', 2, '06:30', { cobrir: somaDias(hoje, 3), obs: 'Escolher os mais firmes.' });
  T('t4', 'Confirmar tema do bolo com Paulo', 'outro', 1, '14:00');
  T('t5', 'Limpeza geral da cozinha', 'producao', 5, '08:00', { repetir: 'semanal' });
  return db;
}
